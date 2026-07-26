import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../routes';

function priorityBadgeClass(level) {
  if (level === 'CRITICAL') return 'bg-danger';
  if (level === 'HIGH') return 'bg-warning text-dark';
  if (level === 'MEDIUM') return 'bg-warning text-dark';
  return 'bg-success';
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function PatientSidebar({ activeTab, onTabChange, onLogout }) {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: 'bi-grid' },
    { id: 'analysis', label: 'AI Analysis', icon: 'bi-cpu' },
    { id: 'history', label: 'History', icon: 'bi-clock-history' },
  ];

  return (
    <aside className="mq-sidebar">
      <div className="mb-4">
        <BrandLogo size="sm" light />
      </div>
      <nav className="flex-grow-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`nav-link ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => onTabChange(t.id)}
          >
            <i className={`bi ${t.icon}`} aria-hidden="true" />
            {t.label}
          </button>
        ))}
      </nav>
      <button type="button" className="nav-link mt-auto" onClick={onLogout}>
        <i className="bi bi-box-arrow-left" aria-hidden="true" />
        Logout
      </button>
    </aside>
  );
}

function JoinQueueForm({ onSubmit, submitting, error }) {
  const [symptoms, setSymptoms] = useState([]);
  const [symptomInput, setSymptomInput] = useState('');
  const [severity, setSeverity] = useState(5);
  const [notes, setNotes] = useState('');
  const showWarning = symptoms.length === 0;

  const addSymptom = () => {
    const cleaned = symptomInput.trim().replace(/\s+/g, ' ');
    if (!cleaned) return;
    const exists = symptoms.some((s) => s.toLowerCase() === cleaned.toLowerCase());
    if (!exists) {
      setSymptoms((prev) => [...prev, cleaned]);
    }
    setSymptomInput('');
  };

  const removeSymptom = (symptom) => {
    setSymptoms((prev) => prev.filter((s) => s !== symptom));
  };

  const handleSymptomKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSymptom();
    }
  };

  const handleSubmit = () => {
    // Allow submitting whatever is still typed in the input as a last symptom.
    const pending = symptomInput.trim().replace(/\s+/g, ' ');
    const finalSymptoms = [...symptoms];
    if (
      pending &&
      !finalSymptoms.some((s) => s.toLowerCase() === pending.toLowerCase())
    ) {
      finalSymptoms.push(pending);
    }
    if (finalSymptoms.length === 0) return;
    onSubmit({ symptoms: finalSymptoms, severity, notes });
  };

  return (
    <div className="card shadow-sm border-0">
      <div className="card-body p-4">
        <h4 className="fw-bold mb-4">Join the Queue</h4>
        <label htmlFor="symptom-input" className="form-label fw-semibold">
          Your Symptoms
        </label>
        <p className="text-secondary small mb-2">
          Type each symptom and press Enter or Add. You can list as many as you need.
        </p>
        <div className="input-group mb-2">
          <input
            id="symptom-input"
            type="text"
            className="form-control"
            placeholder="e.g. Chest pain, dizziness, fever..."
            value={symptomInput}
            onChange={(e) => setSymptomInput(e.target.value)}
            onKeyDown={handleSymptomKeyDown}
            disabled={submitting}
          />
          <button
            type="button"
            className="btn btn-outline-teal"
            onClick={addSymptom}
            disabled={submitting || !symptomInput.trim()}
          >
            Add
          </button>
        </div>
        {symptoms.length > 0 && (
          <div className="d-flex flex-wrap gap-2 mb-4">
            {symptoms.map((s) => (
              <button
                key={s}
                type="button"
                className="symptom-badge selected"
                onClick={() => removeSymptom(s)}
                title="Click to remove"
              >
                {s} <i className="bi bi-x-lg ms-1" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
        {symptoms.length === 0 && <div className="mb-4" />}

        <label className="form-label fw-semibold d-flex justify-content-between">
          Pain / Severity Level
          <span className="severity-value">{severity}</span>
        </label>
        <input
          type="range"
          className="form-range severity-slider w-100 mb-4"
          min="1"
          max="10"
          value={severity}
          onChange={(e) => setSeverity(Number(e.target.value))}
        />

        <label htmlFor="notes" className="form-label fw-semibold">
          Additional Notes (optional)
        </label>
        <textarea
          id="notes"
          className="form-control mb-4"
          rows="3"
          placeholder="Describe your symptoms in more detail..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        {showWarning && !symptomInput.trim() && (
          <div className="alert-amber mb-3">
            Please add at least one symptom to continue.
          </div>
        )}

        {error && (
          <div className="alert alert-danger py-2 small mb-3" role="alert">
            {error}
          </div>
        )}

        <div className="text-center">
          <button
            type="button"
            className="btn btn-teal px-5 py-2"
            onClick={handleSubmit}
            disabled={(showWarning && !symptomInput.trim()) || submitting}
          >
            {submitting ? 'Analyzing with AI…' : 'Submit & Get Token'}
          </button>
        </div>
      </div>
    </div>
  );
}

function SubmissionSuccess({ queueData }) {
  const navigate = useNavigate();

  return (
    <div className="card shadow-sm border-0 text-center">
      <div className="card-body p-5">
        <div className="success-check">
          <i className="bi bi-check-lg" aria-hidden="true" />
        </div>
        <h3 className="fw-bold mb-4">You&apos;re in the queue!</h3>
        <div className="row g-3 justify-content-center mb-4">
          <div className="col-md-5">
            <div className="metric-box">
              <div className="small text-muted mb-1">Queue Position</div>
              <div className="value">#{queueData?.queuePosition ?? '—'}</div>
            </div>
          </div>
          <div className="col-md-5">
            <div className="metric-box">
              <div className="small text-muted mb-1">Est. Wait</div>
              <div className="value">~{queueData?.estimatedWaitMinutes ?? '—'}m</div>
            </div>
          </div>
        </div>
        <div className="d-flex flex-wrap gap-3 justify-content-center">
          <button
            type="button"
            className="btn btn-forest px-4"
            onClick={() => navigate(ROUTES.patientTracking)}
          >
            Track My Position
          </button>
          <button
            type="button"
            className="btn btn-outline-muted px-4"
            onClick={() => navigate(ROUTES.patientQueue)}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}

function LiveTracking({ status, loading }) {
  const navigate = useNavigate();
  const { user } = useAuth();

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-teal" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (!status?.entry) {
    return (
      <div className="card shadow-sm border-0 text-center">
        <div className="card-body p-5">
          <h4 className="fw-bold mb-3">No active queue entry</h4>
          <p className="text-secondary mb-4">
            Join the queue from your dashboard to get an AI triage assessment.
          </p>
          <button
            type="button"
            className="btn btn-teal"
            onClick={() => navigate(ROUTES.patientQueue)}
          >
            Join Queue
          </button>
        </div>
      </div>
    );
  }

  const { entry, queuePosition, estimatedWaitMinutes, patientsAhead } = status;
  const priorityLabel = entry.priorityLevel;

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <h2 className="fw-bold mb-0">
          Hello, {user?.fullName?.split(' ')[0] || 'there'} 👋
        </h2>
        <span className="small text-muted d-flex align-items-center gap-1">
          <span className="spinner-grow spinner-grow-sm text-teal" role="status" style={{ width: '0.55rem', height: '0.55rem' }} />
          Live updates every 10s
        </span>
      </div>
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="status-block">
            <div className="label">Queue Position</div>
            <div className="value">#{queuePosition}</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="status-block">
            <div className="label">Est. Wait Time</div>
            <div className="value">{estimatedWaitMinutes} min</div>
            <div className="small text-muted">Updates live</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="status-block">
            <div className="label">Priority Level</div>
            <div className="value priority-high small">{priorityLabel}</div>
            <div className="small text-muted">AI Assigned</div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="status-block">
            <div className="label">Patients Ahead</div>
            <div className="value">{patientsAhead}</div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body p-4">
              <h5 className="fw-bold mb-4">AI Analysis Result</h5>
              <div className="d-flex flex-wrap gap-4 align-items-start mb-4">
                <div className="urgency-gauge">
                  <span>{entry.urgencyScore}</span>
                  <span className="small">/100</span>
                </div>
                <div className="flex-grow-1">
                  <span className={`badge mb-2 ${priorityBadgeClass(priorityLabel)}`}>
                    {priorityLabel} PRIORITY
                  </span>
                  <p className="fw-semibold text-danger mb-3">{entry.recommendation}</p>
                  {entry.aiSummary && (
                    <p className="small text-muted mb-3">{entry.aiSummary}</p>
                  )}
                  <p className="small text-muted mb-2">Detected symptoms:</p>
                  <div className="d-flex flex-wrap gap-2">
                    {entry.detectedSymptoms.map((s) => (
                      <span key={s} className="symptom-pill-red">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-lg-4">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body p-4 text-center">
              <h5 className="fw-bold mb-4">Your Token</h5>
              <div className="mb-3">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${entry.token}`}
                  alt="QR Code"
                  className="img-fluid border p-2 bg-white rounded"
                  style={{ width: '150px', height: '150px' }}
                />
              </div>
              <p className="token-id mb-3">{entry.token}</p>
              <button
                type="button"
                className="btn btn-outline-muted w-100"
                onClick={() => window.open(`https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${entry.token}`, '_blank')}
              >
                <i className="bi bi-download me-2" />
                Download Token
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function VisitHistory({ history, loading }) {
  const [expandedToken, setExpandedToken] = useState(null);

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-teal" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  const followUps = history.filter((row) => row.followUpRequired);

  return (
    <div className="card shadow-sm border-0">
      <div className="card-body p-4">
        <h4 className="fw-bold mb-4">Visit History</h4>

        {followUps.length > 0 && (
          <div className="alert alert-warning d-flex align-items-start gap-2 mb-4" role="alert">
            <i className="bi bi-calendar-check fs-5" />
            <div>
              <div className="fw-bold small mb-1">You have {followUps.length} follow-up visit(s) recommended by your provider</div>
              <ul className="small mb-0 ps-3">
                {followUps.map((row) => (
                  <li key={row.token}>
                    {row.followUpDate ? formatDate(row.followUpDate) : 'Date to be confirmed'}
                    {row.followUpNotes ? ` — ${row.followUpNotes}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {history.length === 0 ? (
          <p className="text-secondary mb-0">No visits yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Token</th>
                  <th>Visit Date</th>
                  <th>Your Symptoms</th>
                  <th>AI Score</th>
                  <th>Status</th>
                  <th className="text-end pe-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map((row) => {
                  const isExpanded = expandedToken === row.token;
                  return (
                    <>
                      <tr key={row.token} className="border-bottom">
                        <td className="font-monospace small">{row.token}</td>
                        <td>{formatDate(row.createdAt)}</td>
                        <td className="text-truncate" style={{ maxWidth: '180px' }}>
                          {row.symptoms.join(', ')}
                        </td>
                        <td>{row.urgencyScore}/100</td>
                        <td>
                          <span className={`badge rounded-pill text-capitalize ${
                            row.status === 'completed' ? 'status-completed' :
                            row.status === 'cancelled' ? 'bg-danger bg-opacity-15 text-danger' :
                            row.status === 'called' ? 'bg-primary bg-opacity-15 text-primary' : 'bg-warning bg-opacity-15 text-warning'
                          }`}>
                            {row.status}
                          </span>
                        </td>
                        <td className="text-end pe-3">
                          <button
                            type="button"
                            className="btn btn-outline-teal btn-sm"
                            onClick={() => setExpandedToken(isExpanded ? null : row.token)}
                          >
                            {isExpanded ? 'Hide Details' : 'View Details'}
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-light bg-opacity-25">
                          <td colSpan="6" className="p-3">
                            <div className="bg-white border rounded p-3 text-start shadow-none">
                              <h6 className="fw-bold text-teal mb-3 pb-2 border-bottom">
                                <i className="bi bi-file-earmark-medical me-1" />
                                Visit Details: {row.token}
                              </h6>
                              <div className="row g-3 mb-3">
                                <div className="col-md-6">
                                  <div className="text-muted small">AI Triage Classification</div>
                                  <div className="fw-bold text-danger">{row.priorityLevel} PRIORITY ({row.urgencyScore}/100)</div>
                                  <p className="small text-secondary mb-0">{row.aiSummary}</p>
                                </div>
                                <div className="col-md-6">
                                  <div className="text-muted small">Initial Recommendations</div>
                                  <p className="small text-danger fw-semibold mb-0">{row.recommendation}</p>
                                </div>
                              </div>
                              
                              <div className="bg-light p-3 rounded border border-primary-subtle">
                                <div className="fw-bold text-primary small mb-2">
                                  <i className="bi bi-capsule me-1" /> Doctor's Treatment Plan & Prescription:
                                </div>
                                <p className="small font-monospace text-dark bg-white border p-2 rounded">
                                  {row.prescription || "No prescription notes logged for this visit."}
                                </p>
                                
                                {row.prescription && (
                                  <div className="mt-3 border-top pt-2">
                                    <div className="fw-bold text-success small mb-1">
                                      <i className="bi bi-cpu me-1" /> AI Translated Instructions (Easy to Understand):
                                    </div>
                                    <p className="small mb-0 text-secondary">{row.simplifiedInstructions}</p>
                                  </div>
                                )}
                              </div>

                              {row.followUpRequired && (
                                <div className="bg-warning bg-opacity-10 border border-warning-subtle p-3 rounded mt-3">
                                  <div className="fw-bold text-warning-emphasis small mb-1">
                                    <i className="bi bi-calendar-check me-1" /> Follow-up Appointment
                                    {row.followUpDate ? ` — ${formatDate(row.followUpDate)}` : ''}
                                  </div>
                                  <p className="small mb-0 text-secondary">
                                    {row.followUpNotes || 'Your provider has requested a follow-up visit.'}
                                  </p>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PatientPortal() {
  const navigate = useNavigate();
  const { view = 'queue' } = useParams();
  const { logout } = useAuth();
  const [sidebarTab, setSidebarTab] = useState('dashboard');
  const [queueStatus, setQueueStatus] = useState(null);
  const [lastSubmission, setLastSubmission] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const loadStatus = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoadingStatus(true);
    try {
      const data = await api.myQueueStatus();
      setQueueStatus(data);
    } catch {
      setQueueStatus(null);
    } finally {
      if (!silent) setLoadingStatus(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const data = await api.myHistory();
      setHistory(data.history);
    } catch {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  // Continuously refresh queue position / estimated wait while tracking.
  useEffect(() => {
    const isTracking = view === 'tracking' || sidebarTab === 'analysis';
    if (!isTracking) return undefined;

    loadStatus();
    const interval = setInterval(() => loadStatus({ silent: true }), 10000);
    return () => clearInterval(interval);
  }, [view, sidebarTab, loadStatus]);

  useEffect(() => {
    if (view === 'history' || sidebarTab === 'history') {
      loadHistory();
    }
  }, [view, sidebarTab, loadHistory]);

  const handleJoinQueue = async (payload) => {
    setSubmitting(true);
    setSubmitError('');
    try {
      const data = await api.joinQueue(payload);
      setLastSubmission(data);
      setQueueStatus(data);
      navigate(ROUTES.patientSuccess);
    } catch (err) {
      setSubmitError(err.message || 'Failed to join queue');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate(ROUTES.landing);
  };

  const resolveContent = () => {
    if (view === 'success') {
      return <SubmissionSuccess queueData={lastSubmission || queueStatus} />;
    }
    if (view === 'tracking') {
      return <LiveTracking status={queueStatus} loading={loadingStatus} />;
    }
    if (sidebarTab === 'history' || view === 'history') {
      return <VisitHistory history={history} loading={loadingHistory} />;
    }
    if (sidebarTab === 'analysis') {
      return <LiveTracking status={queueStatus} loading={loadingStatus} />;
    }
    return (
      <JoinQueueForm
        onSubmit={handleJoinQueue}
        submitting={submitting}
        error={submitError}
      />
    );
  };

  const handleTabChange = (tab) => {
    setSidebarTab(tab);
    if (tab === 'history') {
      navigate(ROUTES.patientHistory);
    } else if (tab === 'analysis') {
      navigate(ROUTES.patientTracking);
    } else {
      navigate(ROUTES.patientQueue);
    }
  };

  return (
    <div className="mq-portal-layout">
      <PatientSidebar
        activeTab={
          view === 'history'
            ? 'history'
            : view === 'tracking'
              ? 'analysis'
              : sidebarTab
        }
        onTabChange={handleTabChange}
        onLogout={handleLogout}
      />
      <main className="mq-main-content">{resolveContent()}</main>
    </div>
  );
}
