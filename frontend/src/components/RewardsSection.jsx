import { ChevronRight, FileEdit, Heart, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RewardsSection({ onFocusCreatePost }) {
  const { rewardSummary } = useAuth();
  const { firstPostEarned, engagementCount, maxEngagements, pointsLeft } =
    rewardSummary;

  const progressPct = Math.round((engagementCount / maxEngagements) * 100);

  return (
    <section className="rewards-card" aria-label="Daily Social Rewards">
      <div className="rewards-card__header">
        <div className="rewards-card__title-wrap">
          <div className="rewards-coin-icon" aria-hidden="true">
            <Sparkles size={17} />
          </div>
          <div>
            <h2 className="rewards-card__title">Daily Social Rewards</h2>
            <p className="rewards-card__subtitle">
              Complete tasks to earn bonus points
            </p>
          </div>
        </div>

        <span className="rewards-left-pill">+{pointsLeft} Pts Left</span>
      </div>

      <div className="rewards-card__body">
        <button
          type="button"
          className="reward-item reward-item--post"
          onClick={onFocusCreatePost}
        >
          <div className="reward-item__top">
            <div className="reward-item__left">
              <div className="reward-item__icon reward-item__icon--amber">
                <FileEdit size={17} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <div className="reward-item__title">Publish Your 1st Post</div>
                <div className="reward-item__desc">
                  Share a post today &amp; get +100 Points!
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span
                className={`reward-item__badge ${
                  firstPostEarned
                    ? 'reward-item__badge--done'
                    : 'reward-item__badge--amber'
                }`}
              >
                {firstPostEarned ? 'Earned ✓' : '+100 Pts'}
              </span>
              <ChevronRight size={16} color="#b45309" />
            </div>
          </div>
        </button>

        <div className="reward-item reward-item--engage">
          <div className="reward-item__top">
            <div className="reward-item__left">
              <div className="reward-item__icon reward-item__icon--blue">
                <Heart size={16} fill="#ef4444" color="#ef4444" />
              </div>
              <div>
                <div className="reward-item__title">Like &amp; Comment on Posts</div>
                <div className="reward-item__desc">
                  +5 Pts per post • Like &amp; comment same post
                </div>
              </div>
            </div>

            <span className="reward-item__badge reward-item__badge--blue">
              {engagementCount} / {maxEngagements}
            </span>
          </div>

          <div
            className="reward-progress-track"
            role="progressbar"
            aria-valuenow={engagementCount}
            aria-valuemin={0}
            aria-valuemax={maxEngagements}
          >
            <div
              className="reward-progress-fill"
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
