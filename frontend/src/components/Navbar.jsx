import { ArrowLeft, Moon, Star, Sun } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { AvatarWithRing } from './Avatar';

export default function Navbar({ title = 'Social', showBack = false }) {
  const navigate = useNavigate();
  const { user, rewardSummary } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="top-navbar">
      <div className="top-navbar__left">
        {showBack && (
          <button
            type="button"
            className="top-navbar__back"
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            <ArrowLeft size={20} />
          </button>
        )}
        <h1 className="top-navbar__title">{title}</h1>
      </div>

      <div className="top-navbar__right">
        <div className="stat-pill stat-pill--points" title="Daily Social Points">
          <span>{rewardSummary.totalPoints}</span>
          <span className="star-badge">
            <Star size={10} fill="#ffffff" strokeWidth={2} />
          </span>
        </div>

        <div className="stat-pill stat-pill--wallet" title="Wallet Balance">
          <span>₹{rewardSummary.walletBalance}</span>
        </div>

        <button
          type="button"
          className="theme-toggle-btn"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        <Link
          to="/profile"
          className="avatar-ring-link"
          aria-label="Open my profile"
          title="My Profile"
        >
          <AvatarWithRing user={user} size="sm" showBadge />
        </Link>
      </div>
    </header>
  );
}
