import { useState } from 'react';
import { getProfileCompletionPercent } from '../utils/formatters';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ user, size = 'md', className = '' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeClass = `avatar--${size}`;
  const showImage = Boolean(user?.avatar) && !imgFailed;

  if (showImage) {
    return (
      <img
        src={user.avatar}
        alt={user?.name || user?.username || 'User avatar'}
        className={`avatar ${sizeClass} ${className}`.trim()}
        onError={() => setImgFailed(true)}
      />
    );
  }

  return (
    <span
      className={`avatar ${sizeClass} ${className}`.trim()}
      aria-label={user?.name || 'User avatar'}
    >
      {getInitials(user?.name || user?.username)}
    </span>
  );
}

export function AvatarWithRing({ user, size = 'sm', showBadge = true }) {
  const pct = getProfileCompletionPercent(user);

  return (
    <div className="avatar-ring" style={{ '--pct': pct }}>
      <div className="avatar-ring__inner">
        <Avatar user={user} size={size} />
      </div>
      {showBadge && <span className="avatar-ring__badge">{pct}%</span>}
    </div>
  );
}
