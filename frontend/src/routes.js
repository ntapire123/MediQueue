export const ROUTES = {
  landing: '/',
  signin: '/signin',
  signup: '/signup',
  patientQueue: '/patient/queue',
  patientSuccess: '/patient/success',
  patientTracking: '/patient/tracking',
  patientHistory: '/patient/history',
  provider: '/provider',
};

export const PREVIEW_PAGES = [
  { path: ROUTES.landing, label: 'Landing' },
  { path: ROUTES.signin, label: 'Sign In' },
  { path: ROUTES.signup, label: 'Sign Up' },
  { path: ROUTES.patientQueue, label: 'Patient Queue' },
  { path: ROUTES.patientSuccess, label: 'Patient Success' },
  { path: ROUTES.patientTracking, label: 'Patient Tracking' },
  { path: ROUTES.patientHistory, label: 'Patient History' },
  { path: ROUTES.provider, label: 'Provider Portal' },
];
