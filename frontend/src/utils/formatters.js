/**
 * Formats a date string into TaskPlanet feed timestamp style:
 * e.g. "Sat, 19 Dec, 2026, 07:01:40 pm"
 */
export function formatPostDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';

  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const year = date.getFullYear();

  const hours24 = date.getHours();
  const period = hours24 >= 12 ? 'pm' : 'am';
  const hours12 = String(hours24 % 12 || 12).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return `${weekday}, ${day} ${month}, ${year}, ${hours12}:${minutes}:${seconds} ${period}`;
}

export function formatCommentDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;

  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatJoinedDate(dateStr) {
  if (!dateStr) return 'Recently';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'Recently';

  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}

export function formatFullDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats "Liked by Amit and 12 others" text for a post.
 */
export function formatLikedBySummary(likes = [], currentUserId = '') {
  if (!Array.isArray(likes) || likes.length === 0) return '';

  const namedLikes = likes
    .map((like) => {
      if (typeof like === 'string') return null;
      const isMe = currentUserId && like._id === currentUserId;
      return isMe ? 'You' : like.name || like.username || 'User';
    })
    .filter(Boolean);

  if (namedLikes.length === 0) {
    return `${likes.length} ${likes.length === 1 ? 'like' : 'likes'}`;
  }

  const first = namedLikes[0];
  if (likes.length === 1) {
    return `Liked by ${first}`;
  }
  if (likes.length === 2 && namedLikes[1]) {
    return `Liked by ${first} and ${namedLikes[1]}`;
  }

  const remaining = likes.length - 1;
  return `Liked by ${first} and ${remaining} ${remaining === 1 ? 'other' : 'others'}`;
}

export function getProfileCompletionPercent(user) {
  if (!user) return 22;
  return user.avatar ? 44 : 22;
}
