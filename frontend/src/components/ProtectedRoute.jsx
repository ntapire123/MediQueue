import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../routes';

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="auth-page">
        <div className="auth-card text-center py-5">
          <div className="spinner-border text-teal" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={ROUTES.signin} state={{ from: location }} replace />;
  }

  if (role && user.role !== role) {
    const redirect =
      user.role === 'provider' ? ROUTES.provider : ROUTES.patientQueue;
    return <Navigate to={redirect} replace />;
  }

  return children;
}
