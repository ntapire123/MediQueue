import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../routes';

export default function SignInPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [role, setRole] = useState('patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keepActive, setKeepActive] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const user = await login({ email, password, role, keepActive });
      const from = location.state?.from?.pathname;
      if (from) {
        navigate(from, { replace: true });
      } else if (user.role === 'provider') {
        navigate(ROUTES.provider);
      } else {
        navigate(ROUTES.patientQueue);
      }
    } catch (err) {
      setError(err.message || 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="text-center mb-4">
          <BrandLogo size="lg" />
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${role === 'patient' ? 'active' : ''}`}
            onClick={() => setRole('patient')}
          >
            Patient
          </button>
          <button
            type="button"
            className={`auth-tab ${role === 'provider' ? 'active' : ''}`}
            onClick={() => setRole('provider')}
          >
            Provider
          </button>
        </div>

        {error && (
          <div className="alert alert-danger py-2 small" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="signin-email" className="form-label fw-semibold">
              Email
            </label>
            <input
              id="signin-email"
              type="email"
              className="form-control"
              placeholder="e.g. name@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <div className="mb-3">
            <label htmlFor="signin-password" className="form-label fw-semibold">
              Password
            </label>
            <input
              id="signin-password"
              type="password"
              className="form-control"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>
          <div className="d-flex justify-content-between align-items-center mb-4">
            <div className="form-check">
              <input
                id="keep-active"
                type="checkbox"
                className="form-check-input"
                checked={keepActive}
                onChange={(e) => setKeepActive(e.target.checked)}
              />
              <label htmlFor="keep-active" className="form-check-label small">
                Keep me active
              </label>
            </div>
            <a href="#forgot" className="small text-decoration-none">
              Forgot access?
            </a>
          </div>
          <button
            type="submit"
            className="btn btn-teal w-100 py-2"
            disabled={submitting}
          >
            {submitting ? 'Signing in…' : 'Secure Sign In 🔒'}
          </button>
        </form>

        {role === 'provider' && (
          <p className="text-center mt-3 mb-0 small text-muted">
            Demo provider: provider@mediqueue.com / Provider123!
          </p>
        )}

        <p className="text-center mt-4 mb-0 small">
          <button
            type="button"
            className="btn btn-link p-0 text-decoration-none"
            onClick={() => navigate(ROUTES.signup)}
          >
            Create Patient Account
          </button>
        </p>
      </div>
    </div>
  );
}
