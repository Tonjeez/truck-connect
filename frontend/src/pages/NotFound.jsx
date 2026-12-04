import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page-center">
      <h1 style={{ fontSize: '4rem', color: 'var(--color-primary)', marginBottom: '0.5rem' }}>
        404
      </h1>
      <p style={{ fontSize: '1.2rem', marginBottom: '0.25rem' }}>Page not found</p>
      <p className="text-muted" style={{ marginBottom: '1.5rem' }}>
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Link to="/" className="btn btn-primary">
        ← Back to Home
      </Link>
    </div>
  );
}
