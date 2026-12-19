import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Flame,
  Globe,
  Heart,
  Megaphone,
  MessageCircle,
  Sparkles,
  Trophy,
  User,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import BottomNavigation from '../components/BottomNavigation';
import { Avatar } from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import { postService } from '../services/postService';
import { userService } from '../services/userService';
import { formatCommentDate } from '../utils/formatters';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Home() {
  const { user, rewardSummary } = useAuth();
  const [stats, setStats] = useState({
    totalPosts: 0,
    totalLikesReceived: 0,
    totalCommentsReceived: 0,
  });
  const [trendingPosts, setTrendingPosts] = useState([]);
  const [loadingFeed, setLoadingFeed] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadHomeData() {
      try {
        const [profileRes, postsRes] = await Promise.all([
          user?._id ? userService.getUserById(user._id) : Promise.resolve(null),
          postService.getPosts({ page: 1, limit: 3, tab: 'mostLiked' }),
        ]);

        if (!active) return;

        if (profileRes?.stats) {
          setStats(profileRes.stats);
        }
        setTrendingPosts(Array.isArray(postsRes?.posts) ? postsRes.posts : []);
      } catch {
        // Keep graceful defaults if request fails
      } finally {
        if (active) {
          setLoadingFeed(false);
        }
      }
    }

    loadHomeData();
    return () => {
      active = false;
    };
  }, [user?._id]);

  const dailyGoalPct = Math.min(
    100,
    Math.round(
      ((rewardSummary.firstPostEarned ? 100 : 0) + rewardSummary.engagementCount * 5) /
        1.75
    )
  );

  return (
    <>
      <Navbar title="Home" />

      <main className="page-content">
        {/* Hero Banner */}
        <section className="home-banner" aria-label="Welcome summary">
          <div className="home-banner__glow" aria-hidden="true" />

          <div className="home-banner__top">
            <span className="home-banner__pill">
              <Sparkles size={13} />
              <span>TASKPLANET HUB</span>
            </span>

            <span className="home-banner__points-badge">
              {rewardSummary.pointsLeft > 0
                ? `+${rewardSummary.pointsLeft} Pts Left`
                : 'Daily Goal Complete!'}
            </span>
          </div>

          <h2 className="home-banner__heading">
            {getGreeting()}, {user?.name || 'Creator'}!
          </h2>

          <p className="home-banner__sub">
            You have <strong>{rewardSummary.totalPoints} social points</strong>. Share updates,
            engage with creators, and climb the daily rewards board.
          </p>

          <div className="home-banner__actions">
            <Link to="/social" className="home-banner__cta">
              <span>Open Social Feed</span>
              <ArrowRight size={15} />
            </Link>
            <Link to="/profile" className="home-banner__cta-ghost">
              <User size={14} />
              <span>My Profile</span>
            </Link>
          </div>
        </section>

        {/* Live Stats & Daily Goal Progress */}
        <section className="home-summary-card" aria-label="Activity overview">
          <div className="home-stats-row">
            <div className="home-stat-tile">
              <span className="home-stat-tile__val">{stats.totalPosts}</span>
              <span className="home-stat-tile__label">Your Posts</span>
            </div>
            <div className="home-stat-tile">
              <span className="home-stat-tile__val">{stats.totalLikesReceived}</span>
              <span className="home-stat-tile__label">Likes Earned</span>
            </div>
            <div className="home-stat-tile">
              <span className="home-stat-tile__val">{rewardSummary.totalPoints} ★</span>
              <span className="home-stat-tile__label">Social Points</span>
            </div>
          </div>

          <div className="home-goal-wrap">
            <div className="home-goal-header">
              <span>Daily Rewards Progress</span>
              <strong>{dailyGoalPct}%</strong>
            </div>
            <div className="reward-progress-track">
              <div
                className="reward-progress-fill"
                style={{ width: `${Math.max(4, dailyGoalPct)}%` }}
              />
            </div>
            <div className="home-goal-meta">
              <span>
                1st Post: {rewardSummary.firstPostEarned ? 'Claimed ✓' : '+100 Pts'}
              </span>
              <span>
                Engagements: {rewardSummary.engagementCount}/{rewardSummary.maxEngagements}
              </span>
            </div>
          </div>
        </section>

        {/* Color-Coded Quick Actions */}
        <section className="home-quick-grid" aria-label="Quick links">
          <Link to="/social" className="home-quick-card">
            <div className="home-quick-card__top">
              <div className="home-quick-card__icon home-quick-card__icon--blue">
                <Globe size={19} />
              </div>
              <ChevronRight size={16} className="home-quick-card__arrow" />
            </div>
            <h3 className="home-quick-card__title">Social Feed</h3>
            <p className="home-quick-card__desc">
              Publish posts, share photos &amp; connect
            </p>
          </Link>

          <Link to="/profile" className="home-quick-card">
            <div className="home-quick-card__top">
              <div className="home-quick-card__icon home-quick-card__icon--indigo">
                <User size={19} />
              </div>
              <ChevronRight size={16} className="home-quick-card__arrow" />
            </div>
            <h3 className="home-quick-card__title">My Profile</h3>
            <p className="home-quick-card__desc">
              Stats, liked posts &amp; avatar settings
            </p>
          </Link>

          <Link to="/promote" className="home-quick-card">
            <div className="home-quick-card__top">
              <div className="home-quick-card__icon home-quick-card__icon--amber">
                <Megaphone size={19} />
              </div>
              <ChevronRight size={16} className="home-quick-card__arrow" />
            </div>
            <h3 className="home-quick-card__title">Promotions</h3>
            <p className="home-quick-card__desc">
              Campaign boosts &amp; creator promos
            </p>
          </Link>

          <Link to="/leaderboard" className="home-quick-card">
            <div className="home-quick-card__top">
              <div className="home-quick-card__icon home-quick-card__icon--emerald">
                <Trophy size={19} />
              </div>
              <ChevronRight size={16} className="home-quick-card__arrow" />
            </div>
            <h3 className="home-quick-card__title">Leaderboard</h3>
            <p className="home-quick-card__desc">
              Top earners &amp; community rankings
            </p>
          </Link>
        </section>

        {/* Trending Community Highlights */}
        <section className="home-trending-card" aria-label="Trending community posts">
          <div className="home-trending__header">
            <div className="home-trending__title-wrap">
              <Flame size={17} color="#f97316" />
              <h3>Trending in Community</h3>
            </div>
            <Link to="/social" className="home-trending__see-all">
              See all
            </Link>
          </div>

          {loadingFeed ? (
            <div className="home-trending-skeleton">
              <div className="skeleton-box skeleton-line" />
              <div className="skeleton-box skeleton-line skeleton-line--medium" />
            </div>
          ) : trendingPosts.length === 0 ? (
            <p className="home-trending__empty">
              No posts yet. <Link to="/social">Be the first to share an update!</Link>
            </p>
          ) : (
            <div className="home-trending-list">
              {trendingPosts.map((post) => (
                <Link key={post._id} to="/social" className="home-trending-item">
                  <Avatar user={post.user} size="sm" />
                  <div className="home-trending-item__body">
                    <div className="home-trending-item__meta">
                      <span className="home-trending-item__author">
                        {post.user?.name || 'TaskPlanet User'}
                      </span>
                      <span className="home-trending-item__time">
                        {formatCommentDate(post.createdAt)}
                      </span>
                    </div>
                    <p className="home-trending-item__text">
                      {post.text ? post.text : '📷 Shared a photo'}
                    </p>
                    <div className="home-trending-item__stats">
                      <span>
                        <Heart size={12} /> {post.likes?.length || 0}
                      </span>
                      <span>
                        <MessageCircle size={12} /> {post.comments?.length || 0}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>

      <BottomNavigation />
    </>
  );
}
