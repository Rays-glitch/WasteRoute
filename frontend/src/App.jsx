
import heroImg from './assets/hero.png'
import { Routes, Route, Link } from 'react-router-dom'
import Login from './pages/login.jsx'
import Register from './pages/register.jsx'
import HouseholdDashboard from "./pages/HouseholdDashboard";
import HouseholdSegregation from "./pages/HouseholdSegregation";
import HouseholdSchedule from "./pages/HouseholdSchedule";
import HouseholdMRF from "./pages/HouseholdMRF";
import HouseholdReports from "./pages/HouseholdReports";
import HouseholdProfile from "./pages/HouseholdProfile";
import MenroDashboard from "./pages/MenroDashboard";
import CollectorDashboard from "./pages/CollectorDashboard";

import './App.css'

function Home() {
  return (
    <div className="app">
      <header className="navbar">
        <a href="/" className="brand">
          <span className="brand-icon">♻</span>
          <span>
            Waste<span className="brand-highlight">Route</span>
          </span>
        </a>

        <nav className="nav-links" aria-label="Main navigation">
          <a href="#features">Features</a>
        </nav>

        <div className="nav-actions">
          <Link to="/login" className="login-btn">
            Login
          </Link>

          <Link to="/register" className="register-btn">
            Create account
          </Link>
        </div>
      </header>

      <main>
        <section className="hero-section" id="home">
          <div className="hero-content">
            <span className="hero-badge">
              🌱 A Greener Roxas Starts With You
            </span>

            <h1>
              A cleaner Roxas
              <br />
              <span>starts at home.</span>
            </h1>

            <p>
              Learn to sort waste, check your barangay collection schedule,
              find recovery facilities, and follow shared collection routes.
            </p>

            <div className="hero-buttons">
              <a href="#features" className="primary-btn">
                Explore features <span>→</span>
              </a>
            </div>
          </div>

          <div className="hero-image-container">
            <img
              src={heroImg}
              alt="Waste management and environmental protection"
              className="hero-image"
            />
          </div>
        </section>

        <section className="features-section" id="features">
          <div className="section-heading">
            <span>WHAT WASTEROUTE OFFERS</span>
            <h2>Everything for a Cleaner Community</h2>
            <p>
              Simple tools that encourage responsible waste
              management and community participation.
            </p>
          </div>

          <div className="features-grid">
            <article className="feature-card">
              <div className="feature-icon green">🗑️</div>
              <h3>Waste Segregation</h3>
              <p>
                Learn how to separate biodegradable, recyclable,
                residual, and special waste properly.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-icon orange">🎮</div>
              <h3>Gamified Learning</h3>
              <p>
                Answer waste management challenges and earn
                points while learning proper segregation.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-icon blue">📍</div>
              <h3>MRF Mapping</h3>
              <p>
                Find nearby Materials Recovery Facilities
                and discover proper waste drop-off locations.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-icon purple">🚛</div>
              <h3>Collection Schedules</h3>
              <p>
                Stay informed about waste collection schedules
                in your barangay.
              </p>
            </article>
          </div>
        </section>

      </main>

      <footer className="footer">
        <span>♻ WasteRoute · LGU Roxas, Oriental Mindoro</span>
        <a href="#features">Explore platform features</a>
      </footer>
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/household-dashboard" element={<HouseholdDashboard />} />
      <Route path="/household-segregation" element={<HouseholdSegregation />}/>
      <Route path="/household-schedule" element={<HouseholdSchedule />} />
      <Route path="/household-mrf" element={<HouseholdMRF />} />
      <Route path="/household-reports" element={<HouseholdReports />} />
      <Route path="/household-profile" element={<HouseholdProfile />} />
      <Route path="/menro-dashboard" element={<MenroDashboard />} />
      <Route path="/menro-dashboard/:section" element={<MenroDashboard />} />
      <Route path="/collector-dashboard" element={<CollectorDashboard />} />
      <Route path="/collector-dashboard/routes" element={<CollectorDashboard />} />
    </Routes>
  )
}

export default App
