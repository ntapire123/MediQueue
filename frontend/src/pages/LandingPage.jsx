import { useNavigate } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { FEATURES } from '../data/mockData';
import { ROUTES } from '../routes';

const NETWORK_NODES = [
  { top: '15%', left: '20%' },
  { top: '40%', left: '55%' },
  { top: '25%', left: '75%' },
  { top: '60%', left: '30%' },
  { top: '70%', left: '65%' },
  { top: '45%', left: '15%' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const goToPatientPortal = () => {
    if (isAuthenticated && user?.role === 'patient') {
      navigate(ROUTES.patientQueue);
    } else {
      navigate(ROUTES.signup);
    }
  };

  return (
    <div>
      <nav className="navbar navbar-expand-lg mq-navbar sticky-top">
        <div className="container">
          <BrandLogo size="sm" className="navbar-brand" />
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navMain"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon" />
          </button>
          <div className="collapse navbar-collapse" id="navMain">
            <ul className="navbar-nav mx-auto gap-1">
              <li className="nav-item">
                <a className="mq-nav-link" href="#how-it-works">How it Works</a>
              </li>
              <li className="nav-item">
                <a className="mq-nav-link" href="#hospitals">For Hospitals</a>
              </li>
              <li className="nav-item">
                <a
                  className="mq-nav-link"
                  href="#portal"
                  onClick={(e) => {
                    e.preventDefault();
                    goToPatientPortal();
                  }}
                >
                  Patient Portal
                </a>
              </li>
            </ul>
            <button
              type="button"
              className="btn btn-teal px-4"
              onClick={() => navigate(ROUTES.signin)}
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      <section className="py-5">
        <div className="container py-4">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <h1 className="display-4 fw-bold mb-3">
                Precision Care, <span className="hero-highlight">Zero Wait.</span>
              </h1>
              <p className="lead text-secondary mb-4">
                Severity-based triage powered by AI ensures the right patients
                receive care at the right time — reducing wait times and saving lives.
              </p>
              <div className="d-flex flex-wrap gap-3 mb-4">
                <button
                  type="button"
                  className="btn btn-teal btn-lg px-4"
                  onClick={goToPatientPortal}
                >
                  Check In Now
                </button>
                <button
                  type="button"
                  className="btn btn-outline-muted btn-lg px-4"
                  onClick={() => navigate(ROUTES.signin)}
                >
                  Provider Login
                </button>
              </div>
              <div className="ai-triage-card">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <span className="ai-triage-pulse" />
                  <strong className="small text-uppercase">AI Triage Active</strong>
                </div>
                <p className="mb-0 small text-muted">
                  Analyzing symptom patterns… Priority queue updated 2s ago
                </p>
                <div className="progress mt-2" style={{ height: '4px' }}>
                  <div
                    className="progress-bar bg-success"
                    role="progressbar"
                    style={{ width: '72%' }}
                  />
                </div>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="smart-dashboard-container p-4 position-relative">
                <div className="network-graphic" aria-hidden="true">
                  {NETWORK_NODES.map((n, i) => (
                    <span
                      key={i}
                      className="network-node"
                      style={{ top: n.top, left: n.left }}
                    />
                  ))}
                </div>
                <div
                  className="glass-card p-4 position-relative"
                  style={{ maxWidth: '280px', marginTop: '120px', marginLeft: 0 }}
                >
                  <h6 className="mb-3 opacity-75">Smart Dashboard</h6>
                  <div className="row g-3 text-center">
                    <div className="col-4">
                      <div className="small opacity-75">Severity 1</div>
                      <div className="glass-metric">02m</div>
                    </div>
                    <div className="col-4">
                      <div className="small opacity-75">Severity 2</div>
                      <div className="glass-metric">14m</div>
                    </div>
                    <div className="col-4">
                      <div className="small opacity-75">Avg Wait</div>
                      <div className="glass-metric">08m</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-5 bg-white">
        <div className="container py-4">
          <div className="text-center mb-5">
            <h2 className="fw-bold mb-3">Intelligent Care Delivery</h2>
            <p className="text-secondary col-lg-8 mx-auto">
              From AI-powered symptom analysis to real-time queue management,
              MediQueue transforms emergency and outpatient care workflows.
            </p>
          </div>
          <div className="row g-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="col-md-6 col-lg-3">
                <div className="feature-card text-center">
                  <div className="feature-icon-wrap mx-auto">
                    <i className={`bi ${f.icon}`} aria-hidden="true" />
                  </div>
                  <h5 className="fw-bold mb-2">{f.title}</h5>
                  <p className="text-secondary small mb-0">{f.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
