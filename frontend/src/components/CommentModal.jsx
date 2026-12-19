import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { postService } from '../services/postService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './Avatar';
import { formatCommentDate } from '../utils/formatters';

const MAX_COMMENT_LENGTH = 500;

export default function CommentModal({ post, onClose, onCommentsUpdated }) {
  const { recordPostEngagement } = useAuth();
  const [comments, setComments] = useState(post?.comments || []);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const listEndRef = useRef(null);

  useEffect(() => {
    setComments(post?.comments || []);
  }, [post]);

  useEffect(() => {
    if (!post?._id) return undefined;
    let active = true;

    async function fetchLatestComments() {
      setLoading(true);
      try {
        const data = await postService.getComments(post._id);
        if (active && Array.isArray(data.comments)) {
          setComments(data.comments);
        }
      } catch {
        // Keep initial comments from post card if refresh fails
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchLatestComments();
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const trimmed = text.trim();
    if (!trimmed) {
      setError('Please enter a comment before sending.');
      return;
    }

    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setError(`Comment cannot exceed ${MAX_COMMENT_LENGTH} characters.`);
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const data = await postService.addComment(post._id, trimmed);
      const updated = data.comments || [];
      setComments(updated);
      setText('');
      recordPostEngagement(post._id, 'comment');
      if (onCommentsUpdated) {
        onCommentsUpdated(post._id, updated);
      }
      setTimeout(() => {
        listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to post comment.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Post comments"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bottom-sheet">
        <div className="sheet-handle" />
        <div className="sheet-header">
          <h3 className="sheet-header__title">Comments ({comments.length})</h3>
          <button
            type="button"
            className="sheet-close-btn"
            onClick={onClose}
            aria-label="Close comments"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sheet-body">
          {/* Small post preview */}
          <div className="comment-preview-box">
            <div className="comment-preview-box__text">
              <div className="comment-preview-box__owner">
                @{post.user?.username || 'user'}
              </div>
              <div className="comment-preview-box__snippet">
                {post.text || 'Image post'}
              </div>
            </div>
            {post.image && (
              <img
                src={post.image}
                alt="Post thumbnail"
                className="comment-preview-thumb"
              />
            )}
          </div>

          {loading && comments.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
              Loading comments...
            </p>
          ) : comments.length === 0 ? (
            <div style={{ padding: '24px 8px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <MessageCircle
                size={30}
                style={{ margin: '0 auto 8px', color: 'var(--primary)', opacity: 0.7 }}
              />
              <p style={{ fontSize: 14, fontWeight: 600 }}>No comments yet</p>
              <p style={{ fontSize: 12.5 }}>Be the first to share your thoughts!</p>
            </div>
          ) : (
            comments.map((comment, idx) => {
              const commenter = comment.user || {};
              const commenterId = commenter._id || commenter;
              return (
                <div key={comment._id || idx} className="comment-item">
                  <Link to={`/profile/${commenterId}`} onClick={onClose}>
                    <Avatar user={commenter} size="sm" />
                  </Link>
                  <div className="comment-bubble">
                    <div className="comment-bubble__top">
                      <Link
                        to={`/profile/${commenterId}`}
                        className="comment-bubble__author"
                        onClick={onClose}
                      >
                        @{commenter.username || commenter.name || 'user'}
                      </Link>
                      <span className="comment-bubble__time">
                        {formatCommentDate(comment.createdAt)}
                      </span>
                    </div>
                    <p className="comment-bubble__text">{comment.text}</p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={listEndRef} />
        </div>

        <div className="sheet-footer">
          <form className="comment-form" onSubmit={handleSubmit}>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <div className="comment-form__row">
              <input
                type="text"
                className="comment-form__input"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Write a comment..."
                maxLength={MAX_COMMENT_LENGTH}
                aria-label="Write a comment"
              />
              <button
                type="submit"
                className="comment-form__send"
                disabled={submitting || !text.trim()}
                aria-label="Send comment"
              >
                <Send size={17} />
              </button>
            </div>
            {text.length > 350 && (
              <span
                style={{
                  fontSize: 11,
                  textAlign: 'right',
                  color: text.length >= 490 ? 'var(--danger)' : 'var(--text-muted)',
                }}
              >
                {text.length} / {MAX_COMMENT_LENGTH}
              </span>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
