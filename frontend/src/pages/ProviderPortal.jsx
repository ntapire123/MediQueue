import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import BrandLogo from '../components/BrandLogo';
import QrCameraScanner from '../components/QrCameraScanner';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../routes';

function LiveClock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="small text-muted d-flex align-items-center">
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
  
  // Navigation State
  const [activeNav, setActiveNav] = useState('overview');

  // Queue Data State
  const [entries, setEntries] = useState([]);
  const [stats, setStats] = useState({ waiting: 0, critical: 0, dailyThroughput: 0 });
  const [activePatient, setActivePatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Patient List Tab State
  const [allEntries, setAllEntries] = useState([]);
  const [loadingAll, setLoadingAll] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [expandedPatientEmail, setExpandedPatientEmail] = useState(null);

  // Scanner Tab State
  const [scannerToken, setScannerToken] = useState('');
  const [scannerResult, setScannerResult] = useState(null);
  const [scannerError, setScannerError] = useState('');
  const [scannerLoading, setScannerLoading] = useState(false);
  const [scannerFeedback, setScannerFeedback] = useState('');

  // Live Queue Tab Filters State
  const [queueSearch, setQueueSearch] = useState('');
  const [queuePriority, setQueuePriority] = useState('ALL');
  const [queueStatus, setQueueStatus] = useState('ALL');

  // Modal State for Prescription Simplifier
  const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
  const [completingPatientId, setCompletingPatientId] = useState(null);
  const [prescriptionText, setPrescriptionText] = useState('');

  // Follow-up scheduling state (part of the complete-visit flow)
  const [followUpRequired, setFollowUpRequired] = useState(false);
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpNotes, setFollowUpNotes] = useState('');

  // Load active queue data (for Overview and Live Queue)
  const loadQueue = useCallback(async () => {
    try {
      const data = await api.providerQueue();
      setEntries(data.entries);
      setStats(data.stats);
      setActivePatient(data.activePatient);
    } catch (err) {
      console.error('Failed to load queue:', err);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load all historical check-ins (for Patient list)
  const loadAllEntries = useCallback(async () => {
    setLoadingAll(true);
    try {
      const data = await api.providerAllEntries();
      setAllEntries(data.entries || []);
    } catch (err) {
      console.error('Failed to load patient database:', err);
      setAllEntries([]);
    } finally {
      setLoadingAll(false);
    }
  }, []);

  // Poll active queue data
  useEffect(() => {
    loadQueue();
    const interval = setInterval(loadQueue, 15000);
    return () => clearInterval(interval);
  }, [loadQueue]);

  // Load patients list if the patient database tab is activated
  useEffect(() => {
    if (activeNav === 'patients') {
      loadAllEntries();
    }
  }, [activeNav, loadAllEntries]);

  // Trigger Prescription Modal flow
  const triggerCompleteFlow = (id) => {
    setCompletingPatientId(id);
    setPrescriptionText('');
    setFollowUpRequired(false);
    setFollowUpDate('');
    setFollowUpNotes('');
    setShowPrescriptionModal(true);
  };

  // Submit prescription and complete visit
  const handleCompleteWithPrescription = async () => {
    if (!completingPatientId) return;
    setActionLoading(true);
    try {
      const followUp = {
        required: followUpRequired,
        date: followUpRequired ? followUpDate : '',
        notes: followUpRequired ? followUpNotes : '',
      };
      await api.updateQueueStatus(
        completingPatientId,
        'completed',
        prescriptionText,
        followUp
      );
      setShowPrescriptionModal(false);
      setCompletingPatientId(null);
      setPrescriptionText('');
      setFollowUpRequired(false);
      setFollowUpDate('');
      setFollowUpNotes('');
      await loadQueue();
      if (activeNav === 'patients') {
        await loadAllEntries();
      }
      if (scannerResult && scannerResult.id === completingPatientId) {
        // Refetch scanner lookup
        const updated = await api.providerEntryByToken(scannerResult.token);
        setScannerResult(updated.entry);
        setScannerFeedback('Status updated to "completed" with prescription!');
        setTimeout(() => setScannerFeedback(''), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  // Call Next Patient (updates first waiting patient to called)
  const handleCallNext = async () => {
    if (!activePatient) return;
    setActionLoading(true);
    try {
      await api.updateQueueStatus(activePatient.id, 'called');
      await loadQueue();
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  // Complete Visit from Quick Actions (trigger modal)
  const handleComplete = () => {
    const called = entries.find((e) => e.status === 'called') || activePatient;
    if (!called) return;
    triggerCompleteFlow(called.id);
  };

  // Generic status updater for buttons in tables (waiting, called, cancelled)
  const handleStatusUpdate = async (id, newStatus) => {
    setActionLoading(true);
    try {
      await api.updateQueueStatus(id, newStatus);
      await loadQueue();
      if (activeNav === 'patients') {
        await loadAllEntries();
      }
      if (scannerResult && scannerResult.id === id) {
        // Refetch scanner lookup
        const updated = await api.providerEntryByToken(scannerResult.token);
        setScannerResult(updated.entry);
        setScannerFeedback(`Status updated to "${newStatus}"!`);
        setTimeout(() => setScannerFeedback(''), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  // Scanner Search Method
  const lookupToken = useCallback(async (rawToken) => {
    const token = String(rawToken || '').trim();
    if (!token) return;
    setScannerToken(token);
    setScannerLoading(true);
    setScannerError('');
    setScannerResult(null);
    setScannerFeedback('');
    try {
      const data = await api.providerEntryByToken(token);
      setScannerResult(data.entry);
      setScannerFeedback('QR / token matched successfully.');
      setTimeout(() => setScannerFeedback(''), 3000);
    } catch (err) {
      setScannerError(err.message || 'Token not found in database');
    } finally {
      setScannerLoading(false);
    }
  }, []);

  const handleScannerSearch = async (e) => {
    if (e) e.preventDefault();
    await lookupToken(scannerToken);
  };

  const handleQrScan = (decodedText) => {
    // Patient QR encodes the token string directly (e.g. T-20260725-1).
    // Also accept a URL that ends with the token.
    let token = decodedText.trim();
    const tokenMatch = token.match(/T-\d{8}-\d+/i);
    if (tokenMatch) {
      token = tokenMatch[0].toUpperCase();
    }
    lookupToken(token);
  };

  const handleLogout = () => {
    logout();
    navigate(ROUTES.landing);
  };

  const pendingCount = entries.filter((e) => e.status === 'waiting').length;

  const navItems = [
    { id: 'overview', label: 'Overview', icon: 'bi-speedometer2' },
    { id: 'queue', label: 'Live Queue', icon: 'bi-list-ol', badge: pendingCount },
    { id: 'patients', label: 'Patient Database', icon: 'bi-people' },
    { id: 'scanner', label: 'Check-in-Scanner', icon: 'bi-qr-code-scan' },
  ];

  // Group patients by Email for the database tab
  const groupedPatients = () => {
    const patientsMap = {};
    allEntries.forEach((entry) => {
      const email = entry.patientEmail || 'N/A';
      if (!patientsMap[email]) {
        patientsMap[email] = {
          name: entry.patientName || 'Anonymous',
          email: email,
          dob: entry.patientDob || 'N/A',
          visits: [],
        };
      }
      patientsMap[email].visits.push(entry);
    });

    const list = Object.values(patientsMap);

    if (!patientSearch.trim()) return list;
    const query = patientSearch.toLowerCase();
    return list.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.email.toLowerCase().includes(query) ||
        p.dob.toLowerCase().includes(query)
    );
  };

  // Filtered live queue items
  const filteredQueue = () => {
    return entries.filter((entry) => {
      const matchesSearch =
        !queueSearch.trim() ||
        entry.patientName?.toLowerCase().includes(queueSearch.toLowerCase()) ||
        entry.token?.toLowerCase().includes(queueSearch.toLowerCase());
      
      const matchesPriority =
        queuePriority === 'ALL' ||
        entry.priorityLevel?.toUpperCase() === queuePriority;

      const matchesStatus =
        queueStatus === 'ALL' ||
        entry.status?.toLowerCase() === queueStatus.toLowerCase();

      return matchesSearch && matchesPriority && matchesStatus;
    });
  };

  return (
    <div className="mq-portal-layout">
      {/* Sidebar */}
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
        <button type="button" className="nav-link mb-3 text-white-50 border-0 bg-transparent text-start" onClick={handleLogout}>
          <i className="bi bi-box-arrow-left" aria-hidden="true" />
          Logout
        </button>
        <div className="clinician-card">
          <div className="d-flex align-items-center gap-2">
            <div
              className="rounded-circle bg-white bg-opacity-25 d-flex align-items-center justify-content-center"
              style={{ width: 40, height: 40 }}
            >
              <i className="bi bi-person-badge text-white" />
            </div>
            <div>
              <div className="fw-semibold small text-white">{user?.fullName || 'Provider'}</div>
              <div className="small text-white-50 text-capitalize">{user?.role || 'Clinician'} Staff</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="mq-main-content">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4 border-bottom pb-3">
          <div>
            <h2 className="fw-bold mb-0">Hospital Control Center</h2>
            <p className="text-secondary small mb-0">Manage priority queue, examine patients, and check histories</p>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-3">
            <LiveClock />
            <button
              type="button"
              className="btn btn-outline-muted btn-sm px-3"
              onClick={activeNav === 'patients' ? loadAllEntries : loadQueue}
              disabled={loading || loadingAll}
            >
              <i className="bi bi-arrow-clockwise me-1" />
              Refresh
            </button>
          </div>
        </div>

        {/* Tab 1: OVERVIEW */}
        {activeNav === 'overview' && (
          <div>
            <div className="row g-3 mb-4">
              <div className="col-md-4">
                <div className="stat-card border-start border-teal border-4 h-100">
                  <div className="small text-muted text-uppercase fw-semibold mb-1">Patients Waiting</div>
                  <div className="stat-value text-teal">{String(stats.waiting).padStart(2, '0')}</div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="stat-card critical h-100">
                  <div className="small text-muted text-uppercase fw-semibold mb-1">Critical Cases</div>
                  <div className="stat-value">{String(stats.critical).padStart(2, '0')}</div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="stat-card border-start border-primary border-4 h-100">
                  <div className="small text-muted text-uppercase fw-semibold mb-1">Daily Throughput</div>
                  <div className="stat-value text-primary">{stats.dailyThroughput}</div>
                </div>
              </div>
            </div>

            <div className="row g-3 mb-4">
              <div className="col-md-6">
                <button
                  type="button"
                  className="btn btn-call-next w-100 py-3 shadow-sm d-flex align-items-center justify-content-center gap-2"
                  onClick={handleCallNext}
                  disabled={!activePatient || actionLoading}
                >
                  <i className="bi bi-telephone-outbound fs-5" />
                  <span>Call Next Patient</span>
                </button>
              </div>
              <div className="col-md-6">
                <button
                  type="button"
                  className="btn btn-complete w-100 py-3 shadow-sm d-flex align-items-center justify-content-center gap-2"
                  onClick={handleComplete}
                  disabled={!entries.some((e) => e.status === 'called') || actionLoading}
                >
                  <i className="bi bi-check-circle fs-5" />
                  <span>Complete Current Visit</span>
                </button>
              </div>
            </div>

            {/* Active Patient Tracker */}
            {activePatient && (
              <div className="active-patient-tracker mb-4 shadow-sm">
                <h6 className="text-uppercase text-danger fw-bold small mb-3">
                  <span className="spinner-grow spinner-grow-sm me-2" role="status" />
                  Currently Called Exam Room
                </h6>
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                  <div className="d-flex align-items-center gap-3">
                    <div className="avatar-p1">
                      {activePatient.patientName?.charAt(0) || 'P'}
                    </div>
                    <div>
                      <div className="fw-bold fs-5">{activePatient.patientName}</div>
                      <div className="small text-muted font-monospace">{activePatient.token}</div>
                    </div>
                  </div>
                  <div className="d-flex flex-wrap align-items-center gap-4">
                    <div className="text-center px-2">
                      <div className="small text-muted">Est. Wait</div>
                      <div className="fw-bold">~{activePatient.estimatedWaitMinutes}m</div>
                    </div>
                    <div className="text-center px-2 border-start border-end">
                      <div className="small text-muted">AI Score</div>
                      <div className="fw-bold text-danger">{activePatient.urgencyScore}/100</div>
                    </div>
                    <div className="text-center px-2">
                      <div className="small text-muted">Priority</div>
                      <span className={`badge rounded-pill ${priorityClass(activePatient.priorityLevel)}`}>
                        {displayPriority(activePatient.priorityLevel)}
                      </span>
                    </div>
                  </div>
                </div>
                {activePatient.aiSummary && (
                  <div className="mt-3 bg-white p-3 rounded border border-danger-subtle">
                    <div className="fw-bold small text-danger mb-1">AI Clinical Notes Summary:</div>
                    <p className="small mb-2 text-secondary">{activePatient.aiSummary}</p>
                    <div className="small text-danger fw-semibold">
                      Recommendation: {activePatient.recommendation}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Overview Table */}
            <div className="card shadow-sm border-0">
              <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center border-bottom">
                <h5 className="fw-bold mb-0">Active Triage Queue (Top 5 Priority)</h5>
                <button
                  type="button"
                  className="btn btn-link btn-sm text-decoration-none text-teal fw-semibold p-0"
                  onClick={() => setActiveNav('queue')}
                >
                  View Full Queue <i className="bi bi-arrow-right" />
                </button>
              </div>
              <div className="card-body p-0">
                {loading ? (
                  <div className="text-center py-5">
                    <div className="spinner-border text-teal" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                  </div>
                ) : entries.length === 0 ? (
                  <div className="text-center py-5 text-secondary">
                    No patients waiting in queue.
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
                          <th>Est. Wait</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {entries.slice(0, 5).map((row) => (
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
                            <td className="text-capitalize">
                              <span className={`badge ${row.status === 'called' ? 'bg-primary' : 'bg-secondary'}`}>
                                {row.status}
                              </span>
                            </td>
                            <td>
                              {row.status === 'waiting' ? (
                                <button
                                  type="button"
                                  className="btn btn-success btn-sm py-1 px-2"
                                  onClick={() => handleStatusUpdate(row.id, 'called')}
                                  disabled={actionLoading}
                                >
                                  Call
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm py-1 px-2"
                                  onClick={() => triggerCompleteFlow(row.id)}
                                  disabled={actionLoading}
                                >
                                  Complete
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: LIVE QUEUE */}
        {activeNav === 'queue' && (
          <div>
            <div className="card shadow-sm border-0 mb-4">
              <div className="card-body">
                <h5 className="fw-bold mb-3">Search & Filter Active Queue</h5>
                <div className="row g-3">
                  <div className="col-md-5">
                    <div className="input-group">
                      <span className="input-group-text bg-white border-end-0">
                        <i className="bi bi-search text-muted" />
                      </span>
                      <input
                        type="text"
                        className="form-control border-start-0 ps-0"
                        placeholder="Search by Patient Name or Token..."
                        value={queueSearch}
                        onChange={(e) => setQueueSearch(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="col-md-3">
                    <select
                      className="form-select"
                      value={queuePriority}
                      onChange={(e) => setQueuePriority(e.target.value)}
                    >
                      <option value="ALL">All Priorities</option>
                      <option value="CRITICAL">Critical</option>
                      <option value="HIGH">High</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="LOW">Low</option>
                    </select>
                  </div>
                  <div className="col-md-3">
                    <select
                      className="form-select"
                      value={queueStatus}
                      onChange={(e) => setQueueStatus(e.target.value)}
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="WAITING">Waiting</option>
                      <option value="CALLED">Called</option>
                    </select>
                  </div>
                  <div className="col-md-1">
                    <button
                      type="button"
                      className="btn btn-outline-muted w-100"
                      onClick={() => {
                        setQueueSearch('');
                        setQueuePriority('ALL');
                        setQueueStatus('ALL');
                      }}
                      title="Reset filters"
                    >
                      <i className="bi bi-x-circle" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="card shadow-sm border-0">
              <div className="card-header bg-white py-3 border-bottom">
                <div className="d-flex justify-content-between align-items-center">
                  <h5 className="fw-bold mb-0">Triage Queue Ledger</h5>
                  <span className="badge bg-teal">{filteredQueue().length} Active Case(s) Found</span>
                </div>
              </div>
              <div className="card-body p-0">
                {loading ? (
                  <div className="text-center py-5">
                    <div className="spinner-border text-teal" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                  </div>
                ) : filteredQueue().length === 0 ? (
                  <div className="text-center py-5 text-secondary">
                    No active patients match the filter criteria.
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
                          <th>Est. Wait</th>
                          <th>Status</th>
                          <th className="text-end pe-4">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredQueue().map((row) => (
                          <tr key={row.token}>
                            <td className="font-monospace small">{row.token}</td>
                            <td>
                              <div className="fw-semibold">{row.patientName}</div>
                              <div className="small text-muted truncate-text" style={{ maxWidth: '280px' }}>
                                Symptoms: {row.symptoms.join(', ')}
                              </div>
                            </td>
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
                            <td className="text-capitalize">
                              <span className={`badge ${row.status === 'called' ? 'bg-primary' : 'bg-secondary'}`}>
                                {row.status}
                              </span>
                            </td>
                            <td className="text-end pe-4">
                              <div className="d-flex gap-1 justify-content-end">
                                {row.status === 'waiting' && (
                                  <button
                                    type="button"
                                    className="btn btn-success btn-sm py-1 px-3"
                                    onClick={() => handleStatusUpdate(row.id, 'called')}
                                    disabled={actionLoading}
                                  >
                                    Call Patient
                                  </button>
                                )}
                                {row.status === 'called' && (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm py-1 px-3"
                                    onClick={() => triggerCompleteFlow(row.id)}
                                    disabled={actionLoading}
                                  >
                                    Mark Complete
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-outline-danger btn-sm py-1 px-2"
                                  onClick={() => handleStatusUpdate(row.id, 'cancelled')}
                                  disabled={actionLoading}
                                >
                                  Cancel Check-in
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: PATIENT DATABASE */}
        {activeNav === 'patients' && (
          <div>
            <div className="card shadow-sm border-0 mb-4">
              <div className="card-body">
                <h5 className="fw-bold mb-3">Search Registered Patients</h5>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0">
                    <i className="bi bi-search text-muted" />
                  </span>
                  <input
                    type="text"
                    className="form-control border-start-0 ps-0"
                    placeholder="Search by Patient Name, Email, or Date of Birth..."
                    value={patientSearch}
                    onChange={(e) => setPatientSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="card shadow-sm border-0">
              <div className="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-center">
                <h5 className="fw-bold mb-0">Registered Patient Directory</h5>
                <span className="badge bg-teal">{groupedPatients().length} Patient(s) Registered</span>
              </div>
              <div className="card-body p-0">
                {loadingAll ? (
                  <div className="text-center py-5">
                    <div className="spinner-border text-teal" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                  </div>
                ) : groupedPatients().length === 0 ? (
                  <div className="text-center py-5 text-secondary">
                    No patients found.
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Patient Name</th>
                          <th>Email Address</th>
                          <th>Date of Birth</th>
                          <th>Total Check-ins</th>
                          <th>Last Status</th>
                          <th className="text-end pe-4">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {groupedPatients().map((patient) => {
                          const isExpanded = expandedPatientEmail === patient.email;
                          const lastVisit = patient.visits[0]; // sorted descending
                          return (
                            <>
                              <tr key={patient.email}>
                                <td className="fw-semibold">{patient.name}</td>
                                <td>{patient.email}</td>
                                <td>{patient.dob}</td>
                                <td>
                                  <span className="badge bg-light text-dark border px-2.5 py-1.5 fw-semibold">
                                    {patient.visits.length} Visit(s)
                                  </span>
                                </td>
                                <td>
                                  <span className={`badge text-capitalize ${
                                    lastVisit?.status === 'completed' ? 'status-completed' :
                                    lastVisit?.status === 'cancelled' ? 'bg-danger-subtle text-danger' :
                                    lastVisit?.status === 'called' ? 'bg-primary-subtle text-primary' : 'bg-warning-subtle text-warning'
                                  }`}>
                                    {lastVisit?.status || 'No visits'}
                                  </span>
                                </td>
                                <td className="text-end pe-4">
                                  <button
                                    type="button"
                                    className="btn btn-outline-teal btn-sm"
                                    onClick={() => setExpandedPatientEmail(isExpanded ? null : patient.email)}
                                  >
                                    {isExpanded ? 'Hide History' : 'View History'}
                                  </button>
                                </td>
                              </tr>
                              {/* Collapsible history row */}
                              {isExpanded && (
                                <tr className="bg-light bg-opacity-50">
                                  <td colSpan="6" className="p-4 border-top">
                                    <div className="card border shadow-none bg-white p-3 rounded">
                                      <h6 className="fw-bold text-teal mb-3 border-bottom pb-2">
                                        <i className="bi bi-clock-history me-1" />
                                        Triage History for {patient.name}
                                      </h6>
                                      <div className="table-responsive">
                                        <table className="table table-sm align-middle table-borderless mb-0">
                                          <thead>
                                            <tr className="border-bottom text-muted small">
                                              <th>Token ID</th>
                                              <th>Date</th>
                                              <th>Reported Symptoms</th>
                                              <th>Severity</th>
                                              <th>AI Urgency Score</th>
                                              <th>Status</th>
                                              <th>Prescription & AI Explanation</th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {patient.visits.map((visit) => (
                                              <tr key={visit.token} className="border-bottom-dashed">
                                                <td className="font-monospace small fw-bold">{visit.token}</td>
                                                <td>{new Date(visit.createdAt).toLocaleDateString()}</td>
                                                <td>{visit.symptoms.join(', ')}</td>
                                                <td>{visit.severity}/10</td>
                                                <td>
                                                  <span className="fw-bold" style={{ color: scoreColor(visit.urgencyScore) }}>
                                                    {visit.urgencyScore}/100 ({displayPriority(visit.priorityLevel)})
                                                  </span>
                                                </td>
                                                <td className="text-capitalize">{visit.status}</td>
                                                <td>
                                                  {visit.prescription || visit.followUpRequired ? (
                                                    <div style={{ maxWidth: '300px' }}>
                                                      {visit.prescription && (
                                                        <>
                                                          <div className="small fw-bold text-primary">Notes: {visit.prescription}</div>
                                                          <div className="small text-success border border-success-subtle bg-success bg-opacity-10 p-1.5 rounded mt-1">
                                                            <i className="bi bi-cpu me-1" /> <strong>Patient Helper Note:</strong> {visit.simplifiedInstructions}
                                                          </div>
                                                        </>
                                                      )}
                                                      {visit.followUpRequired && (
                                                        <div className="small text-warning-emphasis border border-warning-subtle bg-warning bg-opacity-10 p-1.5 rounded mt-1">
                                                          <i className="bi bi-calendar-check me-1" /> <strong>Follow-up{visit.followUpDate ? ` (${visit.followUpDate})` : ''}:</strong> {visit.followUpNotes || 'Requested'}
                                                        </div>
                                                      )}
                                                    </div>
                                                  ) : (
                                                    <span className="text-muted small">None</span>
                                                  )}
                                                </td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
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
          </div>
        )}

        {/* Tab 4: CHECK-IN SCANNER */}
        {activeNav === 'scanner' && (
          <div className="row g-4">
            {/* Left side live QR camera */}
            <div className="col-lg-6">
              <div className="card shadow-sm border-0 text-center h-100">
                <div className="card-body p-4 d-flex flex-column justify-content-center">
                  <h5 className="fw-bold mb-3">Patient Token QR Scanner</h5>
                  <p className="text-secondary small mb-4">
                    Start the camera and scan the QR code on the patient&apos;s token screen,
                    or type the token manually below.
                  </p>

                  <QrCameraScanner
                    active={activeNav === 'scanner'}
                    onScan={handleQrScan}
                  />

                  <form onSubmit={handleScannerSearch} className="px-md-4 mt-4">
                    <div className="mb-0">
                      <label htmlFor="token-input" className="form-label fw-bold text-secondary small">
                        Manual Token Entry
                      </label>
                      <div className="input-group">
                        <input
                          id="token-input"
                          type="text"
                          className="form-control"
                          placeholder="e.g. T-20260706-1"
                          value={scannerToken}
                          onChange={(e) => setScannerToken(e.target.value)}
                        />
                        <button
                          type="submit"
                          className="btn btn-teal px-3"
                          disabled={scannerLoading}
                        >
                          {scannerLoading ? 'Checking...' : 'Lookup'}
                        </button>
                      </div>
                    </div>
                  </form>

                  {scannerError && (
                    <div className="alert alert-danger mx-md-4 mt-3 small text-center py-2" role="alert">
                      <i className="bi bi-exclamation-triangle-fill me-1" />
                      {scannerError}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right side scanner lookup results */}
            <div className="col-lg-6">
              <div className="card shadow-sm border-0 h-100">
                <div className="card-header bg-white py-3 border-bottom">
                  <h5 className="fw-bold mb-0">Scanned Patient Record</h5>
                </div>
                <div className="card-body p-4 d-flex flex-column justify-content-center">
                  {scannerLoading ? (
                    <div className="text-center py-5">
                      <div className="spinner-border text-teal" role="status">
                        <span className="visually-hidden">Loading...</span>
                      </div>
                      <p className="mt-2 text-muted small">Accessing hospital records...</p>
                    </div>
                  ) : scannerResult ? (
                    <div>
                      {scannerFeedback && (
                        <div className="alert alert-success py-2 small mb-3 text-center" role="alert">
                          <i className="bi bi-check-circle-fill me-1" />
                          {scannerFeedback}
                        </div>
                      )}
                      
                      <div className="d-flex align-items-center gap-3 border-bottom pb-3 mb-3">
                        <div className="avatar-p1 bg-teal">
                          {scannerResult.patientName?.charAt(0) || 'P'}
                        </div>
                        <div>
                          <h5 className="fw-bold mb-0">{scannerResult.patientName}</h5>
                          <p className="font-monospace small text-secondary mb-0">{scannerResult.token}</p>
                        </div>
                      </div>

                      <div className="row g-2 mb-3 text-start small">
                        <div className="col-6">
                          <div className="text-muted">Date of Birth</div>
                          <div className="fw-semibold">{scannerResult.patientDob}</div>
                        </div>
                        <div className="col-6">
                          <div className="text-muted">Email Address</div>
                          <div className="fw-semibold text-truncate">{scannerResult.patientEmail}</div>
                        </div>
                        <div className="col-6">
                          <div className="text-muted">Status</div>
                          <span className={`badge rounded text-capitalize ${
                            scannerResult.status === 'completed' ? 'status-completed' :
                            scannerResult.status === 'cancelled' ? 'bg-danger-subtle text-danger' :
                            scannerResult.status === 'called' ? 'bg-primary-subtle text-primary' : 'bg-warning-subtle text-warning'
                          }`}>
                            {scannerResult.status}
                          </span>
                        </div>
                        <div className="col-6">
                          <div className="text-muted">Severity Slider</div>
                          <div className="fw-semibold">{scannerResult.severity}/10</div>
                        </div>
                      </div>

                      <div className="bg-light p-3 rounded mb-3 text-start">
                        <div className="fw-semibold small text-teal mb-1">Reported Symptoms</div>
                        <div className="d-flex flex-wrap gap-1.5 mb-2">
                          {scannerResult.symptoms.map((s) => (
                            <span key={s} className="badge bg-secondary-subtle text-dark border rounded-pill">
                              {s}
                            </span>
                          ))}
                        </div>
                        <div className="text-muted small">Notes:</div>
                        <p className="small mb-0 text-dark bg-white border p-2 rounded">
                          {scannerResult.notes || 'No additional details provided by patient.'}
                        </p>
                      </div>

                      <div className="border border-danger-subtle p-3 rounded text-start mb-3">
                        <div className="fw-bold text-danger small mb-1">
                          AI Urgency & Recommendation Score: {scannerResult.urgencyScore}/100
                        </div>
                        <div className="small fw-bold text-danger text-uppercase mb-2">
                          Triage priority: {scannerResult.priorityLevel}
                        </div>
                        <p className="small mb-1 text-secondary">
                          <strong>AI Summary:</strong> {scannerResult.aiSummary}
                        </p>
                        <p className="small mb-0 text-secondary">
                          <strong>Directive:</strong> {scannerResult.recommendation}
                        </p>
                      </div>

                      {/* Display Prescription if completed */}
                      {scannerResult.prescription && (
                        <div className="border border-primary-subtle p-3 rounded text-start mb-4 bg-primary bg-opacity-10">
                          <div className="fw-bold text-primary small mb-1">
                            Doctor's Prescription & Guidance:
                          </div>
                          <p className="small mb-2 text-dark font-monospace">{scannerResult.prescription}</p>
                          <div className="fw-bold text-success small mb-1">
                            <i className="bi bi-cpu me-1" /> AI Translated Instructions (Layperson Plain English):
                          </div>
                          <p className="small mb-0 text-secondary">{scannerResult.simplifiedInstructions}</p>
                        </div>
                      )}

                      {/* Display scheduled follow-up */}
                      {scannerResult.followUpRequired && (
                        <div className="border border-warning-subtle p-3 rounded text-start mb-4 bg-warning bg-opacity-10">
                          <div className="fw-bold text-warning-emphasis small mb-1">
                            <i className="bi bi-calendar-check me-1" /> Follow-up Scheduled
                          </div>
                          {scannerResult.followUpDate && (
                            <p className="small mb-1 text-dark">
                              <strong>Date:</strong> {scannerResult.followUpDate}
                            </p>
                          )}
                          <p className="small mb-0 text-secondary">
                            {scannerResult.followUpNotes || 'Follow-up visit requested.'}
                          </p>
                        </div>
                      )}

                      {/* Interactive scanner actions */}
                      <div className="d-flex flex-column gap-2">
                        {scannerResult.status === 'waiting' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-teal py-2"
                              onClick={() => handleStatusUpdate(scannerResult.id, 'called')}
                              disabled={actionLoading}
                            >
                              <i className="bi bi-door-open me-2" />
                              Check In & Call to Exam Room
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger py-2"
                              onClick={() => handleStatusUpdate(scannerResult.id, 'cancelled')}
                              disabled={actionLoading}
                            >
                              Cancel Check-in Token
                            </button>
                          </>
                        )}
                        {scannerResult.status === 'called' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary py-2"
                              onClick={() => triggerCompleteFlow(scannerResult.id)}
                              disabled={actionLoading}
                            >
                              <i className="bi bi-check-circle me-2" />
                              Mark Medical Exam Completed
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-muted py-2"
                              onClick={() => handleStatusUpdate(scannerResult.id, 'waiting')}
                              disabled={actionLoading}
                            >
                              Return to Waiting List
                            </button>
                          </>
                        )}
                        {(scannerResult.status === 'completed' || scannerResult.status === 'cancelled') && (
                          <button
                            type="button"
                            className="btn btn-outline-teal py-2"
                            onClick={() => handleStatusUpdate(scannerResult.id, 'waiting')}
                            disabled={actionLoading}
                          >
                            <i className="bi bi-arrow-return-left me-2" />
                            Restore Patient Check-in
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-5 text-secondary">
                      <i className="bi bi-qr-code-scan display-4 d-block mb-3 opacity-25" />
                      Please scan a patient&apos;s token card or enter their token code manually to examine their record.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Prescription Entry Modal overlay */}
      {showPrescriptionModal && (
        <div className="modal-backdrop-custom position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center" style={{ zIndex: 1060 }}>
          <div className="bg-white rounded p-4 shadow w-100 mx-3" style={{ maxWidth: '500px' }}>
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
              <i className="bi bi-capsule text-primary" />
              <span>Complete Visit & Write Prescription</span>
            </h5>
            <p className="text-secondary small mb-3">
              Write medical recommendations or prescription details (e.g. <em>"Amoxicillin 500mg tid x7d for throat infection. Rest for 2 days. Avoid cold food."</em>). Gemini will translate it into a simple, layman instructions for the patient.
            </p>
            <div className="mb-3">
              <label htmlFor="modal-prescription" className="form-label fw-semibold small text-muted">Prescription Details</label>
              <textarea
                id="modal-prescription"
                className="form-control"
                rows="4"
                placeholder="Write medications, dosages, warnings here..."
                value={prescriptionText}
                onChange={(e) => setPrescriptionText(e.target.value)}
              />
            </div>

            {/* Follow-up scheduling */}
            <div className="border rounded p-3 mb-3 bg-light bg-opacity-50">
              <div className="form-check mb-2">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="modal-followup-required"
                  checked={followUpRequired}
                  onChange={(e) => setFollowUpRequired(e.target.checked)}
                />
                <label className="form-check-label fw-semibold small" htmlFor="modal-followup-required">
                  <i className="bi bi-calendar-plus text-teal me-1" />
                  Schedule a follow-up visit
                </label>
              </div>
              {followUpRequired && (
                <div className="row g-2 mt-1">
                  <div className="col-md-5">
                    <label htmlFor="modal-followup-date" className="form-label small text-muted mb-1">Follow-up Date</label>
                    <input
                      id="modal-followup-date"
                      type="date"
                      className="form-control form-control-sm"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                    />
                  </div>
                  <div className="col-md-7">
                    <label htmlFor="modal-followup-notes" className="form-label small text-muted mb-1">Reason / Instructions</label>
                    <input
                      id="modal-followup-notes"
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. Re-check blood pressure, review lab results"
                      value={followUpNotes}
                      onChange={(e) => setFollowUpNotes(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-outline-muted px-4"
                onClick={() => {
                  setShowPrescriptionModal(false);
                  setCompletingPatientId(null);
                  setPrescriptionText('');
                }}
                disabled={actionLoading}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-teal px-4"
                onClick={handleCompleteWithPrescription}
                disabled={actionLoading}
              >
                {actionLoading ? 'Simplifying with AI...' : 'Submit & Complete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
