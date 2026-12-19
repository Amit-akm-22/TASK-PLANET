import {
  Camera,
  Heart,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

const HERO_PERKS = [
  { icon: Zap, label: '+100 Pts First Post' },
  { icon: Heart, label: '+5 Pts Engage' },
  { icon: Camera, label: 'Cloud Media' },
];

const BOTTOM_HIGHLIGHTS = [
  { icon: ShieldCheck, label: 'JWT Cookie Auth' },
  { icon: Trophy, label: 'Daily Rewards' },
  { icon: Camera, label: 'Instant Sharing' },
];

export default function AuthLayout({
  mode = 'login',
  title = 'TaskPlanet Social',
  subtitle = 'Connect, share updates, and earn daily social rewards',
  heading,
  subheading,
  children,
}) {
  const { theme, toggleTheme } = useTheme();
  const isLogin = mode === 'login';

  return (
    <main className="auth-page">
      <header className={`auth-hero ${isLogin ? '' : 'auth-hero--compact'}`}>
        <div className="auth-hero__orb auth-hero__orb--one" aria-hidden="true" />
        <div className="auth-hero__orb auth-hero__orb--two" aria-hidden="true" />

        <div className="auth-hero__top-bar">
          <span className="auth-hero__tag">
            <Sparkles size={11} />
            <span>Community Hub</span>
          </span>

          <button
            type="button"
            className="auth-theme-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>

        <div className="auth-brand__badge">
          <Sparkles size={28} />
        </div>

        <h1 className="auth-brand__title">{title}</h1>
        <p className="auth-brand__subtitle">{subtitle}</p>

        <div className="auth-hero__perks">
          {HERO_PERKS.map(({ icon: Icon, label }) => (
            <span key={label} className="auth-perk-pill">
              <Icon size={11} />
              <span>{label}</span>
            </span>
          ))}
        </div>
      </header>

      <div className="auth-card-wrap">
        <section
          className="auth-card"
          aria-label={isLogin ? 'Login form' : 'Signup form'}
        >
          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <Link
              to="/login"
              role="tab"
              aria-selected={isLogin}
              className={`auth-tab ${isLogin ? 'auth-tab--active' : ''}`}
            >
              Log In
            </Link>
            <Link
              to="/signup"
              role="tab"
              aria-selected={!isLogin}
              className={`auth-tab ${!isLogin ? 'auth-tab--active' : ''}`}
            >
              Create Account
            </Link>
          </div>

          <div className="auth-card__header">
            <h2 className="auth-card__heading">{heading}</h2>
            {subheading && <p className="auth-card__subheading">{subheading}</p>}
          </div>

          {children}
        </section>
      </div>

      <footer className="auth-highlights" aria-label="Platform highlights">
        {BOTTOM_HIGHLIGHTS.map(({ icon: Icon, label }) => (
          <div key={label} className="auth-highlight-item">
            <Icon size={16} className="auth-highlight-item__icon" />
            <span>{label}</span>
          </div>
        ))}
      </footer>
    </main>
  );
}
