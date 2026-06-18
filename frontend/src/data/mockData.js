export const PRIMARY_SYMPTOMS = [
  'Chest Pain',
  'Shortness of Breath',
  'Severe Headache',
  'High Fever',
  'Abdominal Pain',
  'Dizziness',
  'Nausea / Vomiting',
  'Injury / Trauma',
];

export const FEATURES = [
  {
    icon: 'bi-cpu',
    title: 'AI Symptom Analysis',
    description: 'Neural models assess symptoms in seconds for accurate triage scoring.',
  },
  {
    icon: 'bi-layers',
    title: 'Smart Prioritization',
    description: 'Severity-based queue ordering ensures critical cases are seen first.',
  },
  {
    icon: 'bi-clock-history',
    title: 'Real-Time Status',
    description: 'Live wait times and position updates keep patients informed.',
  },
  {
    icon: 'bi-display',
    title: 'Doctor Dashboard',
    description: 'Unified hospital control center for clinicians and staff.',
  },
];

export const DETECTED_SYMPTOMS = [
  'Chest Pain',
  'Shortness of Breath',
  'Elevated Heart Rate',
];

export const VISIT_HISTORY = [
  {
    token: 'T-20260315-7',
    visitDate: 'Mar 15, 2026',
    symptoms: 'Mild headache, fatigue...',
    status: 'Completed',
  },
  {
    token: 'T-20260228-3',
    visitDate: 'Feb 28, 2026',
    symptoms: 'Seasonal allergies, cough...',
    status: 'Completed',
  },
  {
    token: 'T-20260110-1',
    visitDate: 'Jan 10, 2026',
    symptoms: 'Sprained ankle, swelling...',
    status: 'Completed',
  },
];

export const QUEUE_LEDGER = [
  {
    token: 'T-20260412-2',
    name: 'Maria Santos',
    score: 78,
    priority: 'High',
    wait: '18m',
  },
  {
    token: 'T-20260412-3',
    name: 'Robert Chen',
    score: 55,
    priority: 'Medium',
    wait: '24m',
  },
  {
    token: 'T-20260412-4',
    name: 'Emily Davis',
    score: 42,
    priority: 'Medium',
    wait: '31m',
  },
  {
    token: 'T-20260412-5',
    name: 'Ahmed Hassan',
    score: 28,
    priority: 'Low',
    wait: '38m',
  },
  {
    token: 'T-20260412-6',
    name: 'Lisa Park',
    score: 15,
    priority: 'Low',
    wait: '45m',
  },
];

export const ACTIVE_EMERGENCY = {
  avatar: 'P1',
  name: 'James Wilson',
  token: 'T-20260412-1',
  wait: '22m 14s',
  score: 92,
};
