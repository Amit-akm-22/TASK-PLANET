import { Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './Avatar';

export default function SearchBar({
  value,
  onChange,
  onSubmit,
  onClear,
  matchedUsers = [],
}) {
  const { user } = useAuth();

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) onSubmit(value);
  };

  return (
    <section className="search-section" aria-label="Search posts and users">
      <form className="search-row" onSubmit={handleFormSubmit}>
        <div className="search-input-box">
          <input
            type="search"
            className="search-input"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Search promotions, users, posts..."
            aria-label="Search promotions, users, posts"
          />
          {value && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={onClear}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <button
          type="submit"
          className="search-submit-btn"
          aria-label="Search"
          title="Search"
        >
          <Search size={19} />
        </button>

        <Link to="/profile" aria-label="Go to profile">
          <Avatar user={user} size="md" />
        </Link>
      </form>

      {value.trim() && matchedUsers.length > 0 && (
        <div className="search-users-strip">
          <span className="search-users-strip__label">Matching Users</span>
          <div className="search-users-list">
            {matchedUsers.map((matched) => (
              <Link
                key={matched._id}
                to={`/profile/${matched._id}`}
                className="search-user-chip"
              >
                <Avatar user={matched} size="sm" />
                <div className="search-user-chip__meta">
                  <span className="search-user-chip__name">{matched.name}</span>
                  <span className="search-user-chip__handle">
                    @{matched.username}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
