import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar } from './Avatar';
import { userService } from '../services/userService';
import { getErrorMessage } from '../services/api';

export default function SuggestedUsers({ showToast }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingIds, setPendingIds] = useState({});

  useEffect(() => {
    let active = true;

    async function loadSuggestions() {
      try {
        const data = await userService.getSuggestions(12);
        if (!active) return;
        setUsers(Array.isArray(data?.users) ? data.users : []);
      } catch {
        // Hide suggestions quietly if initial fetch fails
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSuggestions();
    return () => {
      active = false;
    };
  }, []);

  const handleDismiss = (userId) => {
    setUsers((prev) => prev.filter((u) => u._id !== userId));
  };

  const handleToggleFollow = async (targetUser) => {
    const targetId = targetUser._id;
    if (pendingIds[targetId]) return;

    const previousState = Boolean(targetUser.isFollowing);
    setPendingIds((prev) => ({ ...prev, [targetId]: true }));
    setUsers((prev) =>
      prev.map((u) => (u._id === targetId ? { ...u, isFollowing: !previousState } : u))
    );

    try {
      const data = await userService.toggleFollow(targetId);
      setUsers((prev) =>
        prev.map((u) =>
          u._id === targetId ? { ...u, isFollowing: Boolean(data.following) } : u
        )
      );
    } catch (err) {
      setUsers((prev) =>
        prev.map((u) => (u._id === targetId ? { ...u, isFollowing: previousState } : u))
      );
      if (showToast) {
        showToast(getErrorMessage(err, 'Could not update follow status.'), 'error');
      }
    } finally {
      setPendingIds((prev) => {
        const next = { ...prev };
        delete next[targetId];
        return next;
      });
    }
  };

  if (loading) {
    return (
      <section className="suggested-section" aria-label="Suggested users">
        <div className="suggested-section__header">
          <h3 className="suggested-section__title">Suggested for you</h3>
        </div>
        <div className="suggested-row">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="suggested-card suggested-card--skeleton">
              <div className="skeleton-box suggested-card__avatar-skel" />
              <div className="skeleton-box skeleton-line skeleton-line--medium" />
              <div className="skeleton-box skeleton-line skeleton-line--short" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (users.length === 0) {
    return null;
  }

  return (
    <section className="suggested-section" aria-label="Suggested for you">
      <div className="suggested-section__header">
        <h3 className="suggested-section__title">Suggested for you</h3>
      </div>

      <div className="suggested-row">
        {users.map((suggestedUser) => (
          <article key={suggestedUser._id} className="suggested-card">
            <button
              type="button"
              className="suggested-card__dismiss"
              onClick={() => handleDismiss(suggestedUser._id)}
              aria-label={`Dismiss ${suggestedUser.name}`}
              title="Dismiss"
            >
              <X size={14} />
            </button>

            <Link
              to={`/profile/${suggestedUser._id}`}
              className="suggested-card__profile-link"
            >
              <Avatar
                user={suggestedUser}
                size="md"
                className="suggested-card__avatar"
              />
              <span className="suggested-card__name">{suggestedUser.name}</span>
              <span className="suggested-card__username">
                @{suggestedUser.username}
              </span>
            </Link>

            <button
              type="button"
              className={`suggested-follow-btn ${
                suggestedUser.isFollowing ? 'suggested-follow-btn--following' : ''
              }`}
              disabled={Boolean(pendingIds[suggestedUser._id])}
              onClick={() => handleToggleFollow(suggestedUser)}
            >
              {suggestedUser.isFollowing ? 'Following' : 'Follow'}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
