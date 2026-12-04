const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Job = require('../models/Job');
const Bid = require('../models/Bid');
const User = require('../models/User');
const mongoose = require('mongoose');

router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'client') {
      const jobs = await Job.find({ client: userId });
      const totalJobs = jobs.length;
      const openJobs = jobs.filter(j => j.status === 'open').length;
      const assignedJobs = jobs.filter(j => j.status === 'assigned').length;
      const completedJobs = jobs.filter(j => j.status === 'completed').length;
      
      const completedJobIds = jobs.filter(j => j.status === 'completed').map(j => j._id);
      
      const bids = await Bid.find({ job: { $in: completedJobIds }, status: 'accepted' });
      const totalSpent = bids.reduce((acc, bid) => acc + bid.amount, 0);

      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
      
      const monthlyData = await Job.aggregate([
        { $match: { client: new mongoose.Types.ObjectId(userId), createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { month: { $month: '$createdAt' }, year: { $year: '$createdAt' } },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]);
      
      const monthlyJobs = monthlyData.map(d => ({
        month: d._id.month,
        year: d._id.year,
        count: d.count
      }));

      return res.json({
        totalJobs, openJobs, assignedJobs, completedJobs, totalSpent, monthlyJobs
      });
    } else if (user.role === 'driver') {
      const bids = await Bid.find({ driver: userId });
      const totalBids = bids.length;
      const acceptedBids = bids.filter(b => b.status === 'accepted').length;
      const rejectedBids = bids.filter(b => b.status === 'rejected').length;
      
      const acceptanceRate = totalBids > 0 ? (acceptedBids / totalBids) * 100 : 0;
      
      const acceptedBidJobIds = bids.filter(b => b.status === 'accepted').map(b => b.job);
      const jobs = await Job.find({ _id: { $in: acceptedBidJobIds }, status: 'completed' });
      const completedJobs = jobs.length;
      const completedJobIds = jobs.map(j => j._id.toString());
      
      const completedAcceptedBids = bids.filter(b => b.status === 'accepted' && completedJobIds.includes(b.job.toString()));
      const totalEarnings = completedAcceptedBids.reduce((acc, bid) => acc + bid.amount, 0);

      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const monthlyData = await Job.aggregate([
        { $match: { _id: { $in: jobs.map(j => j._id) }, status: 'completed', completedAt: { $gte: sixMonthsAgo } } },
        {
          $lookup: {
            from: 'bids',
            localField: '_id',
            foreignField: 'job',
            as: 'bidData'
          }
        },
        { $unwind: '$bidData' },
        { $match: { 'bidData.driver': new mongoose.Types.ObjectId(userId), 'bidData.status': 'accepted' } },
        {
          $group: {
            _id: { month: { $month: '$completedAt' }, year: { $year: '$completedAt' } },
            earnings: { $sum: '$bidData.amount' }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]);

      const monthlyEarnings = monthlyData.map(d => ({
        month: d._id.month,
        year: d._id.year,
        earnings: d.earnings
      }));

      return res.json({
        totalBids, acceptedBids, rejectedBids, acceptanceRate, totalEarnings, completedJobs, monthlyEarnings
      });
    } else {
      return res.status(403).json({ message: 'Role not supported' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
