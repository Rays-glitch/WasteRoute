import heroImg from './assets/hero.png'
import { Routes, Route, Link } from 'react-router-dom'
import Login from './pages/login.jsx'
import Register from './pages/register.jsx'
import HouseholdDashboard from './pages/HouseholdDashboard'
import HouseholdSegregation from './pages/HouseholdSegregation'
import HouseholdSchedule from './pages/HouseholdSchedule'
import HouseholdMRF from './pages/HouseholdMRF'
import HouseholdReports from './pages/HouseholdReports'
import HouseholdProfile from './pages/HouseholdProfile'
import MenroDashboard from './pages/MenroDashboard'
import CollectorDashboard from './pages/CollectorDashboard'
import './App.css'

function Home() {
  return (
    <div className="app">
      <header className="navbar">
        <a href="/" className="brand" aria-label="WasteRoute home">
          <span className="brand-icon"><i className="fa-solid fa-leaf" aria-hidden="true" /></span>
          <span>Waste<span className="brand-highlight">Route</span></span>
        </a>

        <nav className="nav-links" aria-label="Main navigation">
          <a href="#features">Explore</a>
          <a href="#how-to-earn">How it works</a>
        </nav>

        <div className="nav-actions">
          <Link to="/login" className="login-btn">Log in</Link>
          <Link to="/register" className="register-btn">Join WasteRoute <i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link>
        </div>
      </header>

      <main>
        <section className="hero-section" id="home">
          <div className="hero-content">
            <span className="hero-badge"><i className="fa-solid fa-seedling" aria-hidden="true" /> ROXAS ECO QUEST</span>
            <h1>Make every day<br /><span>count for Roxas.</span></h1>
            <p>Turn better waste habits into points, new levels, and a cleaner neighborhood. Start with one simple action today.</p>
            <div className="hero-buttons">
              <Link to="/register" className="primary-btn">Start your eco journey <i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link>
              <a href="#how-to-earn" className="hero-secondary-link">See how to earn points</a>
            </div>
            <div className="hero-proof"><span><i className="fa-solid fa-circle-check" aria-hidden="true" /> Learn as you go</span><span><i className="fa-solid fa-circle-check" aria-hidden="true" /> Earn eco points</span></div>
          </div>

          <div className="hero-image-container">
            <picture>
              <source media="(max-width: 850px)" srcSet="/images/eco-bin-team.png" />
              <img src={heroImg} alt="Green biodegradable, blue recyclable, yellow residual, and red hazardous waste bins" className="hero-image" />
            </picture>
            <div className="hero-level-card"><span className="hero-level-icon"><i className="fa-solid fa-seedling" aria-hidden="true" /></span><span><small>YOUR NEXT STEP</small><b>Grow your eco streak</b></span><i className="fa-solid fa-arrow-trend-up hero-level-trend" aria-hidden="true" /></div>
          </div>
        </section>

        <section className="gamification-section" id="how-to-earn">
          <div className="gamification-copy"><span className="section-kicker">SMALL ACTIONS. REAL PROGRESS.</span><h2>Every good habit moves you forward.</h2><p>Build a cleaner routine one collection day and sorting challenge at a time.</p></div>
          <div className="progress-track" aria-label="Eco journey steps">
            <article className="progress-step"><span className="progress-step-icon"><i className="fa-solid fa-recycle" aria-hidden="true" /></span><span className="progress-step-copy"><small>STEP 01</small><b>Learn to sort</b><span>Practice waste segregation.</span></span><span className="progress-reward">+ XP</span></article>
            <span className="progress-connector" aria-hidden="true" />
            <article className="progress-step"><span className="progress-step-icon"><i className="fa-solid fa-calendar-check" aria-hidden="true" /></span><span className="progress-step-copy"><small>STEP 02</small><b>Stay collection-ready</b><span>Follow your barangay schedule.</span></span><span className="progress-reward">+ POINTS</span></article>
            <span className="progress-connector" aria-hidden="true" />
            <article className="progress-step"><span className="progress-step-icon"><i className="fa-solid fa-seedling" aria-hidden="true" /></span><span className="progress-step-copy"><small>STEP 03</small><b>Level up your habits</b><span>Keep going for your community.</span></span><span className="progress-reward">LEVEL UP</span></article>
          </div>
        </section>

        <section className="features-section" id="features">
          <div className="section-heading"><span>YOUR COMMUNITY TOOLKIT</span><h2>Everything you need, in one place.</h2><p>Practical tools to turn daily waste habits into community progress.</p></div>
          <div className="features-grid">
            <article className="feature-card"><span className="feature-number">01</span><h3>Learn and earn</h3><p>Build sorting skills with quick challenges and track your eco progress.</p><Link to="/register">Start learning <i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link></article>
            <article className="feature-card"><span className="feature-number">02</span><h3>Know your pickup day</h3><p>Check local collection schedules and prepare your household ahead.</p><Link to="/register">Get collection-ready <i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link></article>
            <article className="feature-card"><span className="feature-number">03</span><h3>Find the right drop-off</h3><p>Explore recovery facilities and follow collection updates in your area.</p><Link to="/register">Explore your area <i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link></article>
          </div>
        </section>

        <section className="landing-cta"><div><span className="section-kicker">YOUR NEXT LEVEL STARTS HERE</span><h2>One better habit can spark another.</h2><p>Join your community in making a cleaner Roxas, one small action at a time.</p></div><Link to="/register" className="primary-btn">Create your account <i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link></section>
      </main>

      <footer className="footer"><span>WasteRoute <b>·</b> LGU Roxas, Oriental Mindoro</span><a href="#home">Back to top <i className="fa-solid fa-arrow-up" aria-hidden="true" /></a></footer>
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
      <Route path="/household-segregation" element={<HouseholdSegregation />} />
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
