import { useEffect, useState } from 'react';
import { Heart, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { postService } from '../services/postService';
import { Avatar } from './Avatar';

export default function LikesModal({ post, onClose }) {
  const [likes, setLikes] = useState(
    Array.isArray(post?.likes) ? post.likes.filter((l) => typeof l === 'object') : []
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!post?._id) return undefined;
    let active = true;

    async function loadLikes() {
      setLoading(true);
      try {
        const data = await postService.getPostLikes(post._id);
        if (active && Array.isArray(data.likes)) {
          setLikes(data.likes);
        }
      } catch {
        // Fallback to initial likes
      } finally {
        if (active) setLoading(false);
      }
    }

    loadLikes();
    return () => {
      active = false;
    };
  }, [post?._id]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  if (!post) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Users who liked this post"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bottom-sheet">
        <div className="sheet-handle" />
        <div className="sheet-header">
          <h3 className="sheet-header__title">Liked by ({likes.length})</h3>
          <button
            type="button"
            className="sheet-close-btn"
            onClick={onClose}
            aria-label="Close likes list"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sheet-body">
          {loading && likes.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
              Loading likes...
            </p>
          ) : likes.length === 0 ? (
            <div style={{ padding: '26px 8px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <Heart
                size={30}
                style={{ margin: '0 auto 8px', color: '#ef4444', opacity: 0.7 }}
              />
              <p style={{ fontSize: 14, fontWeight: 600 }}>No likes yet</p>
              <p style={{ fontSize: 12.5 }}>Tap the heart icon to be the first!</p>
            </div>
          ) : (
            likes.map((liker) => (
              <Link
                key={liker._id}
                to={`/profile/${liker._id}`}
                className="like-user-row"
                onClick={onClose}
              >
                <div className="like-user-row__info">
                  <Avatar user={liker} size="md" />
                  <div>
                    <div className="like-user-row__name">{liker.name}</div>
                    <div className="like-user-row__handle">@{liker.username}</div>
                  </div>
                </div>
                <Heart size={16} fill="#ef4444" color="#ef4444" />
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
