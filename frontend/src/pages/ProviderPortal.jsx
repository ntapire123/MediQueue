import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../routes';

function LiveClock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="small text-muted">
      <i className="bi bi-clock me-1" />
      {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
    </span>
  );
}

function priorityClass(level) {
  const normalized = String(level).toUpperCase();
  if (normalized === 'CRITICAL' || normalized === 'HIGH') return 'priority-badge-high';
  if (normalized === 'MEDIUM') return 'priority-badge-medium';
  return 'priority-badge-low';
}

function displayPriority(level) {
  const normalized = String(level).toUpperCase();
  if (normalized === 'CRITICAL') return 'Critical';
  if (normalized === 'HIGH') return 'High';
  if (normalized === 'MEDIUM') return 'Medium';
  return 'Low';
}

function scoreColor(score) {
  if (score >= 70) return '#ef4444';
  if (score >= 40) return '#f97316';
  return '#22c55e';
}

export default function ProviderPortal() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [activeNav, setActiveNav] = useState('overview');
  const [entries, setEntries] = useState([]);
  const [stats, setStats] = useState({ waiting: 0, critical: 0, dailyThroughput: 0 });
  const [activePatient, setActivePatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const loadQueue = useCallback(async () => {
    try {
      const data = await api.providerQueue();
      setEntries(data.entries);
      setStats(data.stats);
      setActivePatient(data.activePatient);
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue();
    const interval = setInterval(loadQueue, 15000);
    return () => clearInterval(interval);
  }, [loadQueue]);

  const handleCallNext = async () => {
    if (!activePatient) return;
    setActionLoading(true);
    try {
      await api.updateQueueStatus(activePatient.id, 'called');
      await loadQueue();
    } finally {
      setActionLoading(false);
    }
  };

  const handleComplete = async () => {
    const called = entries.find((e) => e.status === 'called') || activePatient;
    if (!called) return;
    setActionLoading(true);
    try {
      await api.updateQueueStatus(called.id, 'completed');
      await loadQueue();
    } finally {
      setActionLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate(ROUTES.landing);
  };

  const pendingCount = entries.filter((e) => e.status === 'waiting').length;

  const navItems = [
    { id: 'overview', label: 'Overview', icon: 'bi-speedometer2' },
    { id: 'queue', label: 'Live Queue', icon: 'bi-list-ol', badge: pendingCount },
    { id: 'patients', label: 'Patients', icon: 'bi-people' },
    { id: 'scanner', label: 'Check-in-Scanner', icon: 'bi-qr-code-scan' },
  ];

  return (
    <div className="mq-portal-layout">
      <aside className="mq-sidebar">
        <div className="mb-4">
          <BrandLogo size="sm" light />
        </div>
        <nav className="flex-grow-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${activeNav === item.id ? 'active' : ''}`}
              onClick={() => setActiveNav(item.id)}
            >
              <i className={`bi ${item.icon}`} aria-hidden="true" />
              {item.label}
              {item.badge != null && item.badge > 0 && (
                <span className="badge-notification">{item.badge}</span>
              )}
            </button>
          ))}
        </nav>
        <button type="button" className="nav-link mb-3" onClick={handleLogout}>
          <i className="bi bi-box-arrow-left" aria-hidden="true" />
          Logout
        </button>
        <div className="clinician-card">
          <div className="d-flex align-items-center gap-2">
            <div
              className="rounded-circle bg-white bg-opacity-25 d-flex align-items-center justify-content-center"
              style={{ width: 40, height: 40 }}
            >
              <i className="bi bi-person-badge" />
            </div>
            <div>
              <div className="fw-semibold small">{user?.fullName || 'Provider'}</div>
              <div className="small opacity-75">Clinical Staff</div>
            </div>
          </div>
        </div>
      </aside>

      <main className="mq-main-content">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
          <h2 className="fw-bold mb-0">Hospital Control Center</h2>
          <div className="d-flex flex-wrap align-items-center gap-3">
            <LiveClock />
            <button
              type="button"
              className="btn btn-outline-muted btn-sm"
              onClick={loadQueue}
              disabled={loading}
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <div className="stat-card">
              <div className="small text-muted text-uppercase">Patients Waiting</div>
              <div className="stat-value">{String(stats.waiting).padStart(2, '0')}</div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stat-card critical">
              <div className="small text-muted text-uppercase">Critical Cases</div>
              <div className="stat-value">{String(stats.critical).padStart(2, '0')}</div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stat-card">
              <div className="small text-muted text-uppercase">Daily Throughput</div>
              <div className="stat-value">{stats.dailyThroughput}</div>
            </div>
          </div>
        </div>

        <div className="row g-3 mb-4">
          <div className="col-md-6">
            <button
              type="button"
              className="btn btn-call-next w-100 py-3"
              onClick={handleCallNext}
              disabled={!activePatient || actionLoading}
            >
              <i className="bi bi-telephone-outbound me-2" />
              Call Next Patient
            </button>
          </div>
          <div className="col-md-6">
            <button
              type="button"
              className="btn btn-complete w-100 py-3"
              onClick={handleComplete}
              disabled={!entries.some((e) => e.status === 'called') || actionLoading}
            >
              <i className="bi bi-check-circle me-2" />
              Complete
            </button>
          </div>
        </div>

        {activePatient && (
          <div className="active-patient-tracker mb-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div className="d-flex align-items-center gap-3">
                <div className="avatar-p1">
                  {activePatient.patientName?.charAt(0) || 'P'}
                </div>
                <div>
                  <div className="fw-bold fs-5">{activePatient.patientName}</div>
                  <div className="small text-muted font-monospace">
                    {activePatient.token}
                  </div>
                </div>
              </div>
              <div className="d-flex flex-wrap align-items-center gap-4">
                <div className="text-center">
                  <div className="small text-muted">Wait</div>
                  <div className="fw-bold">~{activePatient.estimatedWaitMinutes}m</div>
                </div>
                <div className="text-center">
                  <div className="small text-muted">Priority</div>
                  <div className="fw-bold text-danger">
                    {activePatient.urgencyScore}/100
                  </div>
                </div>
                <span className={`badge rounded-pill ${priorityClass(activePatient.priorityLevel)}`}>
                  {displayPriority(activePatient.priorityLevel)}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="card shadow-sm border-0">
          <div className="card-body p-0">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-teal" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
              </div>
            ) : entries.length === 0 ? (
              <div className="text-center py-5 text-secondary">
                No patients in queue. Waiting for check-ins.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Token ID</th>
                      <th>Patient Name</th>
                      <th>AI Score</th>
                      <th>Priority</th>
                      <th>Wait</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((row) => (
                      <tr key={row.token}>
                        <td className="font-monospace small">{row.token}</td>
                        <td className="fw-semibold">{row.patientName}</td>
                        <td style={{ minWidth: '140px' }}>
                          <div className="d-flex align-items-center gap-2">
                            <div className="score-bar flex-grow-1">
                              <div
                                className="score-bar-fill"
                                style={{
                                  width: `${row.urgencyScore}%`,
                                  backgroundColor: scoreColor(row.urgencyScore),
                                }}
                              />
                            </div>
                            <span className="small fw-semibold">{row.urgencyScore}</span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge rounded-pill ${priorityClass(row.priorityLevel)}`}>
                            {displayPriority(row.priorityLevel)}
                          </span>
                        </td>
                        <td>~{row.estimatedWaitMinutes}m</td>
                        <td className="text-capitalize">{row.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
