import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, CheckCheck, TrendingUp } from "lucide-react";
import "../styles/home.css";
import "../styles/home-atlas.css";

const features = [
  {
    icon: CheckCheck,
    title: "Build better habits",
    description:
      "Create habits, organize them into manageable steps, and build routines that support your goals.",
  },
  {
    icon: CalendarDays,
    title: "Plan your day",
    description:
      "Organize daily activities with flexible schedules, a calendar, and personal planning tools.",
  },
  {
    icon: TrendingUp,
    title: "Track your progress",
    description:
      "See your consistency and activity over time with progress tracking and analytics.",
  },
];

export default function Home() {
  return (
    <main className="public-home">
      <header className="home-header">
        <Link to="/" className="home-brand" aria-label="DayFlow home">
          <img src="/dayflow-logo.svg" alt="DayFlow" />
          <span>DayFlow</span>
        </Link>

        <nav className="home-nav" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <Link to="/login" className="home-login">Log in</Link>
          <Link to="/register" className="home-nav-cta">Get started</Link>
        </nav>
      </header>

      <section className="home-hero">
        <div className="home-hero-content">
          <span className="home-eyebrow home-pill"><span /> YOUR PERSONAL HABIT STUDIO</span>
          <h1>
            Small habits.
            <br />
            <span>Big changes.</span>
          </h1>
          <p>
            DayFlow is a personal habit tracker and daily planner. Turn your goals
            into everyday actions, schedule routines, and track your progress.
          </p>

          <div className="home-hero-actions">
            <Link to="/register" className="home-primary-button">
              Start your journey
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/login" className="home-secondary-button">
              I already have an account
            </Link>
          </div>

          <div className="home-hero-note">
            Make every day count, one habit at a time.
          </div>
        </div>

        <div className="home-hero-visual" aria-label="Daily habit tracking illustration">
          <div className="home-preview-card">
            <div className="home-preview-top">
              <div>
                <span className="home-preview-label">YOUR DAY</span>
                <h2>Make today count</h2>
              </div>
              <span className="home-preview-icon">✦</span>
            </div>

            <div className="home-progress">
              <div className="home-progress-copy">
                <strong>Daily progress</strong>
                <span>Keep moving forward</span>
              </div>
              <div className="home-progress-ring">
                <span>75%</span>
              </div>
            </div>

            <div className="home-preview-habits">
              <div><span className="home-check">✓</span><span>Morning routine</span><b>Done</b></div>
              <div><span className="home-check">✓</span><span>Read for 20 minutes</span><b>Done</b></div>
              <div><span className="home-pending">○</span><span>Daily exercise</span><b>Next</b></div>
            </div>
            <div className="home-preview-footer">Consistency creates progress.</div>
          </div>
          <div className="home-floating-badge">✦ One step at a time</div>
        </div>
      </section>

      <section className="home-features" id="features">
        <div className="home-section-heading">
          <span className="home-eyebrow">EVERYDAY TOOLS</span>
          <h2>Tools for habits and daily planning</h2>
          <p>Simple tools to help turn your intentions into consistent actions.</p>
        </div>

        <div className="home-feature-grid">
          {features.map((feature) => (
            <article className="home-feature-card" key={feature.title}>
              <span className="home-feature-icon" aria-hidden="true"><feature.icon size={24} /></span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-how" id="how-it-works">
        <span className="home-eyebrow">A SIMPLE WAY FORWARD</span>
        <h2>Make progress part of your routine.</h2>
        <p>
          Start with a goal, turn it into habits, and keep track of the
          progress you make along the way.
        </p>
        <Link to="/register" className="home-primary-button">
          Get started with DayFlow →
        </Link>
      </section>

      <footer className="home-footer">
        <Link to="/" className="home-footer-brand">DayFlow</Link>
        <span>Build better days, one habit at a time.</span>
        <div>
          <Link to="/login">Log in</Link>
          <Link to="/register">Create account</Link>
        </div>
      </footer>
    </main>
  );
}
