import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function MiniBarChart({ data, label, color = '#ff6b00' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data || data.length === 0) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padding = { top: 20, right: 10, bottom: 36, left: 46 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    // Clear
    ctx.clearRect(0, 0, w, h);

    const values = data.map((d) => d.value);
    const maxVal = Math.max(...values, 1);

    const barCount = data.length;
    const gap = 8;
    const barW = Math.min((chartW - gap * (barCount - 1)) / barCount, 40);
    const totalBarsW = barW * barCount + gap * (barCount - 1);
    const offsetX = padding.left + (chartW - totalBarsW) / 2;

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    const gridLines = 4;
    for (let i = 0; i <= gridLines; i++) {
      const y = padding.top + (chartH / gridLines) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(w - padding.right, y);
      ctx.stroke();

      // Y-axis labels
      const val = Math.round(maxVal - (maxVal / gridLines) * i);
      ctx.fillStyle = 'rgba(136,136,160,0.7)';
      ctx.font = '11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(val.toLocaleString(), padding.left - 8, y + 4);
    }

    // Bars
    data.forEach((d, i) => {
      const x = offsetX + i * (barW + gap);
      const barH = (d.value / maxVal) * chartH;
      const y = padding.top + chartH - barH;

      // Bar gradient
      const grad = ctx.createLinearGradient(x, y, x, y + barH);
      grad.addColorStop(0, color);
      grad.addColorStop(1, color + '66');
      ctx.fillStyle = grad;

      // Rounded top corners
      const r = Math.min(4, barW / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + barW - r, y);
      ctx.quadraticCurveTo(x + barW, y, x + barW, y + r);
      ctx.lineTo(x + barW, y + barH);
      ctx.lineTo(x, y + barH);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.fill();

      // X-axis label
      ctx.fillStyle = 'rgba(136,136,160,0.7)';
      ctx.font = '11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.label, x + barW / 2, h - padding.bottom + 16);
    });
  }, [data, color]);

  return (
    <div className="chart-container">
      <h3 className="chart-title">{label}</h3>
      <canvas ref={canvasRef} style={{ width: '100%', height: '200px' }} />
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    api
      .get('/stats')
      .then(({ data }) => setStats(data))
      .catch(() => {})
      .finally(() => setStatsLoading(false));
  }, []);

  // Format monthly data for chart
  const chartData = stats
    ? user.role === 'client'
      ? (stats.monthlyJobs || []).map((m) => ({
          label: MONTHS[m.month - 1] || m.month,
          value: m.count,
        }))
      : (stats.monthlyEarnings || []).map((m) => ({
          label: MONTHS[m.month - 1] || m.month,
          value: m.amount,
        }))
    : [];

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Welcome, {user.name}</h1>
            <p className="text-muted">
              {user.role === 'driver'
                ? 'Browse available cargo jobs and submit bids.'
                : 'Post cargo jobs and manage driver bids.'}
            </p>
          </div>
          <span className={`role-badge role-${user.role}`}>
            {user.role === 'driver' ? 'Driver' : 'Cargo Owner'}
          </span>
        </div>

        {/* === Analytics Stats === */}
        {statsLoading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="spinner" />
          </div>
        ) : stats ? (
          <>
            <div className="stats-grid">
              {user.role === 'client' ? (
                <>
                  <div className="stat-card">
                    <span className="stat-icon">📋</span>
                    <div className="stat-value">{stats.totalJobs ?? 0}</div>
                    <div className="stat-label">Total Jobs</div>
                  </div>
                  <div className="stat-card">
                    <span className="stat-icon">🟢</span>
                    <div className="stat-value">{stats.openJobs ?? 0}</div>
                    <div className="stat-label">Open</div>
                  </div>
                  <div className="stat-card">
                    <span className="stat-icon">🚛</span>
                    <div className="stat-value">{stats.assignedJobs ?? 0}</div>
                    <div className="stat-label">In Transit</div>
                  </div>
                  <div className="stat-card">
                    <span className="stat-icon">✅</span>
                    <div className="stat-value">{stats.completedJobs ?? 0}</div>
                    <div className="stat-label">Completed</div>
                  </div>
                  <div className="stat-card stat-card-accent">
                    <span className="stat-icon">💰</span>
                    <div className="stat-value">
                      KES {(stats.totalSpent ?? 0).toLocaleString()}
                    </div>
                    <div className="stat-label">Total Spent</div>
                  </div>
                </>
              ) : (
                <>
                  <div className="stat-card">
                    <span className="stat-icon">🎯</span>
                    <div className="stat-value">{stats.totalBids ?? 0}</div>
                    <div className="stat-label">Total Bids</div>
                  </div>
                  <div className="stat-card">
                    <span className="stat-icon">📊</span>
                    <div className="stat-value">{stats.acceptanceRate ?? 0}%</div>
                    <div className="stat-label">Acceptance Rate</div>
                  </div>
                  <div className="stat-card">
                    <span className="stat-icon">✅</span>
                    <div className="stat-value">{stats.completedJobs ?? 0}</div>
                    <div className="stat-label">Completed</div>
                  </div>
                  <div className="stat-card stat-card-accent">
                    <span className="stat-icon">💰</span>
                    <div className="stat-value">
                      KES {(stats.totalEarnings ?? 0).toLocaleString()}
                    </div>
                    <div className="stat-label">Total Earnings</div>
                  </div>
                </>
              )}
            </div>

            {chartData.length > 0 && (
              <div className="card" style={{ marginTop: '1.5rem' }}>
                <MiniBarChart
                  data={chartData}
                  label={
                    user.role === 'client'
                      ? 'Jobs Posted (Last 6 Months)'
                      : 'Earnings (Last 6 Months)'
                  }
                />
              </div>
            )}
          </>
        ) : null}

        {/* === Quick Actions === */}
        <h2 style={{ margin: '2rem 0 1rem', fontSize: '1.2rem' }}>Quick Actions</h2>
        <div className="dashboard-grid">
          {user.role === 'driver' ? (
            <>
              <Link to="/jobs" className="dash-card">
                <span className="dash-icon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2" /><rect x="8" y="2" width="8" height="4" rx="1" /><line x1="8" y1="10" x2="16" y2="10" /><line x1="8" y1="14" x2="16" y2="14" /></svg></span>
                <h3>Job Feed</h3>
                <p>Browse open cargo jobs in real time</p>
              </Link>
              <Link to="/profile" className="dash-card">
                <span className="dash-icon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 3h15v13H1z" /><path d="M16 8h4l3 3v5h-7V8z" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" /></svg></span>
                <h3>My Profile</h3>
                <p>Update vehicle details and contact info</p>
              </Link>
            </>
          ) : (
            <>
              <Link to="/post-job" className="dash-card">
                <span className="dash-icon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="16" /><line x1="8" y1="12" x2="16" y2="12" /></svg></span>
                <h3>Post a Job</h3>
                <p>List new cargo for drivers to bid on</p>
              </Link>
              <Link to="/my-jobs" className="dash-card">
                <span className="dash-icon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" /><polyline points="3.27,6.96 12,12.01 20.73,6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></svg></span>
                <h3>My Jobs</h3>
                <p>Track posted jobs and manage bids</p>
              </Link>
            </>
          )}
          <Link to="/notifications" className="dash-card">
            <span className="dash-icon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 01-3.46 0" /></svg></span>
            <h3>Notifications</h3>
            <p>View job alerts and bid updates</p>
          </Link>
        </div>

        {user.averageRating > 0 && (
          <div className="rating-banner">
            ⭐ Your rating: <strong>{user.averageRating.toFixed(1)}</strong> / 5
          </div>
        )}
      </div>
    </div>
  );
}
