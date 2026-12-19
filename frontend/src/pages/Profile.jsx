import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  AtSign,
  Calendar,
  Check,
  Copy,
  Edit3,
  LogOut,
  Mail,
  MessageSquare,
  User as UserIcon,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import BottomNavigation from '../components/BottomNavigation';
import { AvatarWithRing } from '../components/Avatar';
import PostCard from '../components/PostCard';
import CommentModal from '../components/CommentModal';
import LikesModal from '../components/LikesModal';
import EditProfileModal from '../components/EditProfileModal';
import { PostSkeletonList } from '../components/LoadingSkeleton';
import { userService } from '../services/userService';
import { postService } from '../services/postService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatFullDate, formatJoinedDate } from '../utils/formatters';

export default function Profile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: authUser, setUser: setAuthUser, logout, recordPostEngagement, rewardSummary } =
    useAuth();

  const targetUserId = id || authUser?._id;
  const isOwnProfile = Boolean(authUser?._id && targetUserId === authUser._id);

  const [profileUser, setProfileUser] = useState(isOwnProfile ? authUser : null);
  const [stats, setStats] = useState({
    totalPosts: 0,
    totalLikesReceived: 0,
    totalCommentsReceived: 0,
  });
  const [posts, setPosts] = useState([]);
  const [activeTab, setActiveTab] = useState('posts');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const [copiedUsername, setCopiedUsername] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [commentModalPostId, setCommentModalPostId] = useState(null);
  const [likesModalPostId, setLikesModalPostId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2800);
  }, []);

  const loadProfileHeader = useCallback(async () => {
    if (!targetUserId) return;
    setLoadingProfile(true);
    setError('');

    try {
      const data = await userService.getUserById(targetUserId);
      setProfileUser(data.user);
      setStats(
        data.stats || {
          totalPosts: 0,
          totalLikesReceived: 0,
          totalCommentsReceived: 0,
        }
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load profile.'));
    } finally {
      setLoadingProfile(false);
    }
  }, [targetUserId]);

  const loadProfilePosts = useCallback(
    async ({ targetPage = 1, append = false, filter = activeTab } = {}) => {
      if (!targetUserId) return;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoadingPosts(true);
      }

      try {
        const data = await userService.getUserPosts(targetUserId, {
          page: targetPage,
          limit: 10,
          filter,
        });

        setPosts((prev) => (append ? [...prev, ...(data.posts || [])] : data.posts || []));
        setPage(data.pagination?.page || targetPage);
        setHasMore(Boolean(data.pagination?.hasMore));
      } catch (err) {
        showToast(getErrorMessage(err, 'Could not load user posts.'), 'error');
      } finally {
        setLoadingPosts(false);
        setLoadingMore(false);
      }
    },
    [targetUserId, activeTab, showToast]
  );

  useEffect(() => {
    setActiveTab('posts');
    loadProfileHeader();
  }, [loadProfileHeader]);

  useEffect(() => {
    loadProfilePosts({ targetPage: 1, append: false, filter: activeTab });
  }, [loadProfilePosts, activeTab]);

  const handleCopyUsername = async () => {
    if (!profileUser?.username) return;
    try {
      await navigator.clipboard.writeText(profileUser.username);
      setCopiedUsername(true);
      showToast('Username copied!', 'success');
      setTimeout(() => setCopiedUsername(false), 1800);
    } catch {
      showToast(`@${profileUser.username}`, 'info');
    }
  };

  const handleProfileSaved = (updatedUser) => {
    setProfileUser((prev) => ({ ...prev, ...updatedUser }));
    setAuthUser(updatedUser);
    setPosts((prev) =>
      prev.map((post) =>
        post.user?._id === updatedUser._id
          ? {
              ...post,
              user: {
                ...post.user,
                name: updatedUser.name,
                avatar: updatedUser.avatar,
              },
            }
          : post
      )
    );
    showToast('Profile updated successfully!', 'success');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleToggleLike = useCallback(
    async (postId) => {
      if (!authUser?._id) return;
      let previousPosts;

      setPosts((prev) => {
        previousPosts = prev;
        return prev.map((p) => {
          if (p._id !== postId) return p;
          const existing = Array.isArray(p.likes) ? p.likes : [];
          const wasLiked = existing.some((l) => (l?._id || l) === authUser._id);
          return {
            ...p,
            likes: wasLiked
              ? existing.filter((l) => (l?._id || l) !== authUser._id)
              : [
                  ...existing,
                  {
                    _id: authUser._id,
                    name: authUser.name,
                    username: authUser.username,
                    avatar: authUser.avatar || '',
                  },
                ],
          };
        });
      });

      try {
        const data = await postService.toggleLike(postId);
        setPosts((prev) =>
          prev.map((p) => (p._id === postId ? { ...p, likes: data.likes } : p))
        );
        if (data.liked) recordPostEngagement(postId, 'like');
      } catch (err) {
        if (previousPosts) setPosts(previousPosts);
        showToast(getErrorMessage(err, 'Failed to update like.'), 'error');
      }
    },
    [authUser, recordPostEngagement, showToast]
  );

  const handleDeletePost = useCallback(
    async (postId) => {
      try {
        await postService.deletePost(postId);
        setPosts((prev) => prev.filter((p) => p._id !== postId));
        setStats((prev) => ({
          ...prev,
          totalPosts: Math.max(0, prev.totalPosts - 1),
        }));
        showToast('Post deleted.', 'success');
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to delete post.'), 'error');
      }
    },
    [showToast]
  );

  const handleCommentsUpdated = (postId, updatedComments) => {
    setPosts((prev) =>
      prev.map((p) => (p._id === postId ? { ...p, comments: updatedComments } : p))
    );
  };

  const handleSharePost = async (post) => {
    try {
      await navigator.clipboard.writeText(
        `${post.user?.name}: ${post.text || 'Post'} (${window.location.origin}/social)`
      );
      showToast('Post link copied!', 'success');
    } catch {
      showToast('Ready to share!', 'info');
    }
  };

  const activeCommentPost = posts.find((p) => p._id === commentModalPostId) || null;
  const activeLikesPost = posts.find((p) => p._id === likesModalPostId) || null;

  return (
    <>
      <Navbar
        title={isOwnProfile ? 'My Profile' : profileUser?.name || 'Profile'}
        showBack
      />

      {toast && (
        <div className="toast-container" role="status" aria-live="polite">
          <div className={`toast toast--${toast.type}`}>
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <main className="page-content">
        {loadingProfile ? (
          <PostSkeletonList count={2} />
        ) : error ? (
          <div className="state-card" role="alert">
            <div className="state-card__icon">
              <AlertTriangle size={24} />
            </div>
            <h3 className="state-card__title">Profile unavailable</h3>
            <p className="state-card__subtitle">{error}</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={loadProfileHeader}
            >
              Retry
            </button>
          </div>
        ) : (
          profileUser && (
            <>
              {/* Hero Summary (inspired by Screenshots 4 & 5) */}
              <section className="profile-hero" aria-label="User summary">
                <AvatarWithRing user={profileUser} size="lg" showBadge />

                <h2 className="profile-hero__name">{profileUser.name}</h2>
                <p className="profile-hero__username">@{profileUser.username}</p>

                <div className="profile-hero__meta">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={14} />
                    Joined {formatJoinedDate(profileUser.createdAt)}
                  </span>
                </div>

                <div className="profile-stats-grid">
                  <div className="profile-stat-box">
                    <span className="profile-stat-box__val">{stats.totalPosts}</span>
                    <span className="profile-stat-box__label">Total Posts</span>
                  </div>
                  <div className="profile-stat-box">
                    <span className="profile-stat-box__val">
                      {stats.totalLikesReceived}
                    </span>
                    <span className="profile-stat-box__label">Likes Earned</span>
                  </div>
                  <div className="profile-stat-box">
                    <span className="profile-stat-box__val">
                      {stats.totalCommentsReceived}
                    </span>
                    <span className="profile-stat-box__label">Comments</span>
                  </div>
                </div>

                {isOwnProfile && (
                  <div className="profile-actions">
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => setEditOpen(true)}
                    >
                      <Edit3 size={15} />
                      <span>Edit Profile</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn--danger-outline"
                      onClick={handleLogout}
                    >
                      <LogOut size={15} />
                      <span>Log Out</span>
                    </button>
                  </div>
                )}
              </section>

              {/* Profile Details Rows (matching Screenshot 4) */}
              <section className="profile-info-card" aria-label="Account details">
                <div className="profile-info-row">
                  <div className="profile-info-row__left">
                    <UserIcon size={18} className="profile-info-row__icon" />
                    <div>
                      <div className="profile-info-row__label">Name</div>
                      <div className="profile-info-row__value">{profileUser.name}</div>
                    </div>
                  </div>
                  {isOwnProfile && (
                    <button
                      type="button"
                      className="btn btn--ghost"
                      style={{ padding: '5px 11px', fontSize: 12 }}
                      onClick={() => setEditOpen(true)}
                    >
                      Edit
                    </button>
                  )}
                </div>

                <div className="profile-info-row">
                  <div className="profile-info-row__left">
                    <AtSign size={18} className="profile-info-row__icon" />
                    <div>
                      <div className="profile-info-row__label">Username</div>
                      <div className="profile-info-row__value">
                        @{profileUser.username}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="theme-toggle-btn"
                    onClick={handleCopyUsername}
                    aria-label="Copy username"
                    title="Copy username"
                  >
                    {copiedUsername ? <Check size={17} /> : <Copy size={17} />}
                  </button>
                </div>

                {profileUser.email && (
                  <div className="profile-info-row">
                    <div className="profile-info-row__left">
                      <Mail size={18} className="profile-info-row__icon" />
                      <div>
                        <div className="profile-info-row__label">Email</div>
                        <div className="profile-info-row__value">
                          {profileUser.email}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="profile-info-row">
                  <div className="profile-info-row__left">
                    <Calendar size={18} className="profile-info-row__icon" />
                    <div>
                      <div className="profile-info-row__label">Member Since</div>
                      <div className="profile-info-row__value">
                        {formatFullDate(profileUser.createdAt)}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Posts vs Liked Tabs (matching Screenshot 5) */}
              <div className="profile-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'posts'}
                  className={`profile-tab ${
                    activeTab === 'posts' ? 'profile-tab--active' : ''
                  }`}
                  onClick={() => setActiveTab('posts')}
                >
                  Posts ({stats.totalPosts})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'liked'}
                  className={`profile-tab ${
                    activeTab === 'liked' ? 'profile-tab--active' : ''
                  }`}
                  onClick={() => setActiveTab('liked')}
                >
                  Liked Posts
                </button>
              </div>

              {/* User Posts List */}
              {loadingPosts ? (
                <PostSkeletonList count={2} />
              ) : posts.length === 0 ? (
                <div className="state-card">
                  <div className="state-card__icon">
                    <MessageSquare size={22} />
                  </div>
                  <h3 className="state-card__title">
                    {activeTab === 'liked' ? 'No liked posts yet' : 'No posts yet'}
                  </h3>
                  <p className="state-card__subtitle">
                    {activeTab === 'liked'
                      ? 'Posts liked by this user will show up here.'
                      : 'Posts published by this user will appear here.'}
                  </p>
                </div>
              ) : (
                <>
                  {posts.map((post) => (
                    <PostCard
                      key={post._id}
                      post={post}
                      currentUserId={authUser?._id}
                      isRewarded={rewardSummary.rewardedPostIds.includes(post._id)}
                      onToggleLike={handleToggleLike}
                      onOpenComments={(p) => setCommentModalPostId(p._id)}
                      onOpenLikes={(p) => setLikesModalPostId(p._id)}
                      onDeletePost={handleDeletePost}
                      onSharePost={handleSharePost}
                    />
                  ))}

                  {hasMore && (
                    <div className="load-more-wrap">
                      <button
                        type="button"
                        className="btn btn--outline"
                        disabled={loadingMore}
                        onClick={() =>
                          loadProfilePosts({
                            targetPage: page + 1,
                            append: true,
                            filter: activeTab,
                          })
                        }
                      >
                        {loadingMore ? 'Loading...' : 'Load More'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )
        )}
      </main>

      <BottomNavigation />

      {editOpen && profileUser && (
        <EditProfileModal
          user={profileUser}
          onClose={() => setEditOpen(false)}
          onSaved={handleProfileSaved}
        />
      )}

      {activeCommentPost && (
        <CommentModal
          post={activeCommentPost}
          onClose={() => setCommentModalPostId(null)}
          onCommentsUpdated={handleCommentsUpdated}
        />
      )}

      {activeLikesPost && (
        <LikesModal
          post={activeLikesPost}
          onClose={() => setLikesModalPostId(null)}
        />
      )}
    </>
  );
}
