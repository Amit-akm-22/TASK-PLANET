import { memo, useEffect, useRef, useState } from 'react';
import {
  Gift,
  Heart,
  MessageCircle,
  MoreVertical,
  Share2,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar } from './Avatar';
import { formatLikedBySummary, formatPostDate } from '../utils/formatters';

function PostCard({
  post,
  currentUserId,
  isRewarded = false,
  onToggleLike,
  onOpenComments,
  onOpenLikes,
  onDeletePost,
  onSharePost,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const menuRef = useRef(null);

  const author = post.user || {};
  const authorId = author._id || author;
  const isOwner = Boolean(currentUserId && authorId === currentUserId);

  const likes = Array.isArray(post.likes) ? post.likes : [];
  const comments = Array.isArray(post.comments) ? post.comments : [];

  const isLiked = likes.some((like) => {
    const id = typeof like === 'string' ? like : like?._id;
    return id === currentUserId;
  });

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
        setConfirmDelete(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setConfirmDelete(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const handleDeleteClick = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    if (deleting) return;
    setDeleting(true);
    try {
      await onDeletePost(post._id);
      setMenuOpen(false);
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const likedByText = formatLikedBySummary(likes, currentUserId);

  return (
    <article className="post-card" aria-label={`Post by ${author.name || 'User'}`}>
      {/* Post Header */}
      <div className="post-card__header">
        <div className="post-card__author">
          <Link to={`/profile/${authorId}`} aria-label={`View ${author.name}'s profile`}>
            <Avatar user={author} size="md" />
          </Link>

          <div className="post-card__author-info">
            <div className="post-card__name-row">
              <Link to={`/profile/${authorId}`} className="post-card__name">
                {author.name || 'TaskPlanet User'}
              </Link>
              {post.category === 'promotion' && (
                <span className="promo-tag">Promotion</span>
              )}
            </div>
            <span className="post-card__handle">
              @{author.username || 'user'}
            </span>
            <time className="post-card__time" dateTime={post.createdAt}>
              {formatPostDate(post.createdAt)}
            </time>
          </div>
        </div>

        <div className="post-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="post-menu-btn"
            onClick={() => {
              setMenuOpen((prev) => !prev);
              setConfirmDelete(false);
            }}
            aria-label="Post options"
            aria-expanded={menuOpen}
          >
            <MoreVertical size={18} />
          </button>

          {menuOpen && (
            <div className="post-menu-dropdown" role="menu">
              <Link
                to={`/profile/${authorId}`}
                className="post-menu-item"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
              >
                <UserIcon size={15} />
                <span>View Profile</span>
              </Link>

              {isOwner && (
                <button
                  type="button"
                  className="post-menu-item post-menu-item--danger"
                  role="menuitem"
                  disabled={deleting}
                  onClick={handleDeleteClick}
                >
                  <Trash2 size={15} />
                  <span>
                    {deleting
                      ? 'Deleting...'
                      : confirmDelete
                        ? 'Confirm Delete'
                        : 'Delete Post'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Post Content */}
      {post.text && <p className="post-card__text">{post.text}</p>}

      {post.image && (
        <div className="post-card__media">
          <img src={post.image} alt="Post attachment" loading="lazy" />
        </div>
      )}

      {/* Reward Hint Strip */}
      <div className="post-reward-hint">
        <Gift size={14} />
        <span>
          {isRewarded
            ? 'You earned +5 Pts on this post today!'
            : 'Like + Comment this post to earn +5 Pts'}
        </span>
      </div>

      {/* Liked By Summary */}
      {likes.length > 0 && (
        <button
          type="button"
          className="post-liked-by"
          onClick={() => onOpenLikes(post)}
        >
          {likedByText}
        </button>
      )}

      {/* Post Footer */}
      <div className="post-card__footer">
        <div className="post-action-group">
          <button
            type="button"
            className={`post-action-btn ${isLiked ? 'post-action-btn--liked' : ''}`}
            onClick={() => onToggleLike(post._id)}
            aria-label={isLiked ? 'Unlike post' : 'Like post'}
            aria-pressed={isLiked}
          >
            <Heart
              size={19}
              fill={isLiked ? '#ef4444' : 'none'}
              color={isLiked ? '#ef4444' : 'currentColor'}
            />
          </button>

          <button
            type="button"
            className="post-action-btn"
            style={{ paddingLeft: 2, paddingRight: 4 }}
            onClick={() => onOpenLikes(post)}
            aria-label={`View ${likes.length} likes`}
          >
            <span>{likes.length}</span>
          </button>

          <span className="pts-chip">+5</span>
        </div>

        <div className="post-action-group">
          <button
            type="button"
            className="post-action-btn"
            onClick={() => onOpenComments(post)}
            aria-label={`View and add comments (${comments.length})`}
          >
            <MessageCircle size={19} />
            <span>{comments.length}</span>
          </button>
          <span className="pts-chip">+5</span>
        </div>

        <button
          type="button"
          className="post-action-btn"
          onClick={() => onSharePost(post)}
          aria-label="Share post"
        >
          <Share2 size={18} />
        </button>
      </div>
    </article>
  );
}

export default memo(PostCard);
