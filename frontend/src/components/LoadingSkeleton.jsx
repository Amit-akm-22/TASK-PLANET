export function PostSkeletonCard() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton-row">
        <div className="skeleton-box skeleton-circle" />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="skeleton-box skeleton-line skeleton-line--short" />
          <div className="skeleton-box skeleton-line skeleton-line--medium" />
        </div>
      </div>
      <div className="skeleton-box skeleton-line" />
      <div className="skeleton-box skeleton-line skeleton-line--medium" />
      <div className="skeleton-box skeleton-image" />
    </div>
  );
}

export function PostSkeletonList({ count = 3 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {Array.from({ length: count }).map((_, idx) => (
        <PostSkeletonCard key={idx} />
      ))}
    </div>
  );
}
