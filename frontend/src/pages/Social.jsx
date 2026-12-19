import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, MessageSquarePlus, RefreshCw } from 'lucide-react';
import Navbar from '../components/Navbar';
import SearchBar from '../components/SearchBar';
import RewardsSection from '../components/RewardsSection';
import CreatePost from '../components/CreatePost';
import PostCard from '../components/PostCard';
import CommentModal from '../components/CommentModal';
import LikesModal from '../components/LikesModal';
import SuggestedUsers from '../components/SuggestedUsers';
import BottomNavigation from '../components/BottomNavigation';
import { PostSkeletonList } from '../components/LoadingSkeleton';
import { postService } from '../services/postService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';

const FEED_TABS = [
  { key: 'all', label: 'All Post' },
  { key: 'forYou', label: 'For You' },
  { key: 'mostLiked', label: 'Most Liked' },
  { key: 'mostCommented', label: 'Most Commented' },
  { key: 'promotions', label: 'Promotions' },
];

export default function Social() {
  const { user, recordPostEngagement, rewardSummary } = useAuth();

  const [posts, setPosts] = useState([]);
  const [matchedUsers, setMatchedUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [activeFeedTab, setActiveFeedTab] = useState('all');
  const [composerCategory, setComposerCategory] = useState('all');

  const [commentModalPostId, setCommentModalPostId] = useState(null);
  const [likesModalPostId, setLikesModalPostId] = useState(null);
  const [toast, setToast] = useState(null);

  const composerRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const fetchFeed = useCallback(
    async ({ targetPage = 1, append = false, search = debouncedSearch, tab = activeFeedTab } = {}) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const data = await postService.getPosts({
          page: targetPage,
          limit: 10,
          search: search.trim(),
          tab,
        });

        setPosts((prev) => (append ? [...prev, ...(data.posts || [])] : data.posts || []));
        setMatchedUsers(data.matchedUsers || []);
        setPage(data.pagination?.page || targetPage);
        setHasMore(Boolean(data.pagination?.hasMore));
      } catch (err) {
        if (!append) {
          setError(getErrorMessage(err, 'Failed to load social feed.'));
        } else {
          showToast(getErrorMessage(err, 'Could not load more posts.'), 'error');
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [debouncedSearch, activeFeedTab, showToast]
  );

  useEffect(() => {
    fetchFeed({ targetPage: 1, append: false, search: debouncedSearch, tab: activeFeedTab });
  }, [debouncedSearch, activeFeedTab, fetchFeed]);

  const handlePostCreated = useCallback((newPost) => {
    if (!newPost) return;
    setPosts((prev) => [newPost, ...prev]);
  }, []);

  const handleToggleLike = useCallback(
    async (postId) => {
      if (!user?._id) return;

      let previousPosts;
      let wasLiked = false;

      // Optimistic update
      setPosts((prev) => {
        previousPosts = prev;
        return prev.map((p) => {
          if (p._id !== postId) return p;
          const existingLikes = Array.isArray(p.likes) ? p.likes : [];
          wasLiked = existingLikes.some((l) => (l?._id || l) === user._id);

          const nextLikes = wasLiked
            ? existingLikes.filter((l) => (l?._id || l) !== user._id)
            : [
                ...existingLikes,
                {
                  _id: user._id,
                  name: user.name,
                  username: user.username,
                  avatar: user.avatar || '',
                },
              ];

          return { ...p, likes: nextLikes };
        });
      });

      try {
        const data = await postService.toggleLike(postId);
        setPosts((prev) =>
          prev.map((p) => (p._id === postId ? { ...p, likes: data.likes } : p))
        );
        if (data.liked) {
          recordPostEngagement(postId, 'like');
        }
      } catch (err) {
        if (previousPosts) {
          setPosts(previousPosts);
        }
        showToast(getErrorMessage(err, 'Failed to update like.'), 'error');
      }
    },
    [user, recordPostEngagement, showToast]
  );

  const handleCommentsUpdated = useCallback((postId, updatedComments) => {
    setPosts((prev) =>
      prev.map((p) => (p._id === postId ? { ...p, comments: updatedComments } : p))
    );
  }, []);

  const handleDeletePost = useCallback(
    async (postId) => {
      try {
        await postService.deletePost(postId);
        setPosts((prev) => prev.filter((p) => p._id !== postId));
        showToast('Post deleted.', 'success');
      } catch (err) {
        showToast(getErrorMessage(err, 'Failed to delete post.'), 'error');
      }
    },
    [showToast]
  );

  const handleSharePost = useCallback(
    async (post) => {
      const shareUrl = `${window.location.origin}/social`;
      const shareText = post.text
        ? `${post.user?.name}: "${post.text.slice(0, 100)}"`
        : `Check out this post by ${post.user?.name} on TaskPlanet Social`;

      if (navigator.share) {
        try {
          await navigator.share({ title: 'TaskPlanet Social', text: shareText, url: shareUrl });
          return;
        } catch {
          // User cancelled or share unsupported, fall back to clipboard
        }
      }

      try {
        await navigator.clipboard.writeText(`${shareText} — ${shareUrl}`);
        showToast('Post link copied to clipboard!', 'success');
      } catch {
        showToast('Ready to share!', 'info');
      }
    },
    [showToast]
  );

  const activeCommentPost = posts.find((p) => p._id === commentModalPostId) || null;
  const activeLikesPost = posts.find((p) => p._id === likesModalPostId) || null;

  return (
    <>
      <Navbar title="Social" />

      {toast && (
        <div className="toast-container" role="status" aria-live="polite">
          <div className={`toast toast--${toast.type}`}>
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <main className="page-content">
        <SearchBar
          value={searchInput}
          onChange={setSearchInput}
          onSubmit={(q) => fetchFeed({ targetPage: 1, append: false, search: q })}
          onClear={() => setSearchInput('')}
          matchedUsers={matchedUsers}
        />

        {!searchInput.trim() && (
          <>
            <RewardsSection
              onFocusCreatePost={() => {
                composerRef.current?.focus();
                composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
            />

            <CreatePost
              ref={composerRef}
              activeCategory={composerCategory}
              onCategoryChange={setComposerCategory}
              onPostCreated={handlePostCreated}
              showToast={showToast}
            />
          </>
        )}

        {/* Feed Filter Tabs */}
        <div className="feed-filter-row" role="tablist" aria-label="Filter feed">
          {FEED_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeFeedTab === tab.key}
              className={`filter-pill ${
                activeFeedTab === tab.key ? 'filter-pill--active' : ''
              }`}
              onClick={() => setActiveFeedTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {!searchInput.trim() && <SuggestedUsers showToast={showToast} />}

        {/* Feed Body */}
        {loading ? (
          <PostSkeletonList count={3} />
        ) : error ? (
          <div className="state-card" role="alert">
            <div className="state-card__icon">
              <AlertTriangle size={24} />
            </div>
            <h3 className="state-card__title">Could not load posts</h3>
            <p className="state-card__subtitle">{error}</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => fetchFeed({ targetPage: 1, append: false })}
            >
              <RefreshCw size={15} />
              <span>Try Again</span>
            </button>
          </div>
        ) : posts.length === 0 ? (
          <div className="state-card">
            <div className="state-card__icon">
              <MessageSquarePlus size={24} />
            </div>
            <h3 className="state-card__title">
              {searchInput.trim() ? 'No matching results' : 'No posts yet'}
            </h3>
            <p className="state-card__subtitle">
              {searchInput.trim()
                ? `No posts or users matched "${searchInput.trim()}". Try another search term.`
                : 'Be the first to share a post and earn +100 bonus points!'}
            </p>
            {searchInput.trim() && (
              <button
                type="button"
                className="btn btn--outline"
                onClick={() => setSearchInput('')}
              >
                Clear Search
              </button>
            )}
          </div>
        ) : (
          <>
            {posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                currentUserId={user?._id}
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
                  onClick={() => fetchFeed({ targetPage: page + 1, append: true })}
                >
                  {loadingMore ? 'Loading...' : 'Load More Posts'}
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <BottomNavigation />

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
