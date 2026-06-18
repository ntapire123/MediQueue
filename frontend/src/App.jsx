import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import PreviewNav from './components/PreviewNav';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import SignInPage from './pages/SignInPage';
import SignUpPage from './pages/SignUpPage';
import PatientPortal from './pages/PatientPortal';
import ProviderPortal from './pages/ProviderPortal';
import { ROUTES } from './routes';

export default function App() {
  useEffect(() => {
    document.body.classList.add('has-preview-nav');
    return () => document.body.classList.remove('has-preview-nav');
  }, []);

  return (
    <>
      <Routes>
        <Route path={ROUTES.landing} element={<LandingPage />} />
        <Route path={ROUTES.signin} element={<SignInPage />} />
        <Route path={ROUTES.signup} element={<SignUpPage />} />
        <Route
          path="/patient"
          element={<Navigate to={ROUTES.patientQueue} replace />}
        />
        <Route
          path="/patient/:view"
          element={
            <ProtectedRoute role="patient">
              <PatientPortal />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.provider}
          element={
            <ProtectedRoute role="provider">
              <ProviderPortal />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to={ROUTES.landing} replace />} />
      </Routes>
      <PreviewNav />
    </>
  );
}
