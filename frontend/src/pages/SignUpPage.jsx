import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../routes';

export default function SignUpPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    dob: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await register({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        dateOfBirth: form.dob,
      });
      navigate(ROUTES.patientQueue);
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="text-center mb-4">
          <BrandLogo size="icon-only" />
          <h4 className="fw-bold mt-3 mb-1">Create account</h4>
          <p className="text-secondary small mb-0">Register as a new patient</p>
        </div>

        {error && (
          <div className="alert alert-danger py-2 small" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="fullname" className="form-label fw-semibold">
              Full Name
            </label>
            <input
              id="fullname"
              type="text"
              className="form-control"
              value={form.fullName}
              onChange={update('fullName')}
              required
            />
          </div>
          <div className="mb-3">
            <label htmlFor="signup-email" className="form-label fw-semibold">
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              className="form-control"
              value={form.email}
              onChange={update('email')}
              required
              autoComplete="email"
            />
          </div>
          <div className="mb-3">
            <label htmlFor="signup-password" className="form-label fw-semibold">
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              className="form-control"
              value={form.password}
              onChange={update('password')}
              minLength={8}
              required
              autoComplete="new-password"
            />
            <div className="form-text">At least 8 characters</div>
          </div>
          <div className="mb-4">
            <label htmlFor="dob" className="form-label fw-semibold">
              Date of Birth
            </label>
            <input
              id="dob"
              type="date"
              className="form-control"
              value={form.dob}
              onChange={update('dob')}
              required
            />
          </div>
          <button
            type="submit"
            className="btn btn-teal w-100 py-2"
            disabled={submitting}
          >
            {submitting ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p className="text-center mt-4 mb-3 small">
          Already have an account?{' '}
          <button
            type="button"
            className="btn btn-link p-0 align-baseline"
            onClick={() => navigate(ROUTES.signin)}
          >
            Sign in
          </button>
        </p>
        <div className="d-flex justify-content-between border-top pt-3">
          <span className="small text-muted">
            <i className="bi bi-shield-check me-1" />
            HIPAA Compliant
          </span>
          <span className="small text-muted">
            <i className="bi bi-exclamation-triangle me-1" />
            Emergency Protocols
          </span>
        </div>
      </div>
    </div>
  );
}
