import { ArrowRight, Globe, Sparkles, Trophy, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import BottomNavigation from '../components/BottomNavigation';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user, rewardSummary } = useAuth();

  return (
    <>
      <Navbar title="Home" />

      <main className="page-content">
        <section className="home-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={20} />
            <span style={{ fontSize: 13, fontWeight: 700, opacity: 0.9 }}>
              TASKPLANET HUB
            </span>
          </div>
          <h2 style={{ fontSize: 21, fontWeight: 800 }}>
            Welcome, {user?.name || 'Creator'}!
          </h2>
          <p style={{ fontSize: 13.5, opacity: 0.9 }}>
            You currently have {rewardSummary.totalPoints} social points. Jump into
            the Social feed to publish posts, like, and comment.
          </p>
          <div>
            <Link
              to="/social"
              className="btn"
              style={{
                backgroundColor: '#ffffff',
                color: '#087cf0',
                marginTop: 4,
              }}
            >
              <span>Open Social Feed</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>

        <section className="home-quick-grid" aria-label="Quick links">
          <Link to="/social" className="home-quick-card">
            <div className="home-quick-card__icon">
              <Globe size={20} />
            </div>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Social Feed</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Share text &amp; image posts and engage with others
            </p>
          </Link>

          <Link to="/profile" className="home-quick-card">
            <div className="home-quick-card__icon">
              <User size={20} />
            </div>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>My Profile</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              View your posts, stats, and customize your avatar
            </p>
          </Link>

          <Link to="/tasks" className="home-quick-card">
            <div className="home-quick-card__icon">
              <Sparkles size={20} />
            </div>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Daily Rewards</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              +{rewardSummary.pointsLeft} bonus points available today
            </p>
          </Link>

          <Link to="/leaderboard" className="home-quick-card">
            <div className="home-quick-card__icon">
              <Trophy size={20} />
            </div>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Leaderboard</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Rankings and top contributors coming soon
            </p>
          </Link>
        </section>
      </main>

      <BottomNavigation />
    </>
  );
}
