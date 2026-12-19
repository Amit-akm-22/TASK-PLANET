import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

const MAX_DAILY_ENGAGEMENT_REWARDS = 15;
const BASE_POINTS = 50;

function getTodayKey(userId) {
  const today = new Date().toISOString().slice(0, 10);
  return `tp_rewards_${userId}_${today}`;
}

function getDefaultRewardState() {
  return {
    firstPostEarned: false,
    likedPostIds: [],
    commentedPostIds: [],
    rewardedPostIds: [],
  };
}

function loadRewardState(userId) {
  if (!userId) return getDefaultRewardState();
  try {
    const raw = localStorage.getItem(getTodayKey(userId));
    if (!raw) return getDefaultRewardState();
    const parsed = JSON.parse(raw);
    return {
      firstPostEarned: Boolean(parsed.firstPostEarned),
      likedPostIds: Array.isArray(parsed.likedPostIds) ? parsed.likedPostIds : [],
      commentedPostIds: Array.isArray(parsed.commentedPostIds) ? parsed.commentedPostIds : [],
      rewardedPostIds: Array.isArray(parsed.rewardedPostIds) ? parsed.rewardedPostIds : [],
    };
  } catch {
    return getDefaultRewardState();
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rewards, setRewards] = useState(getDefaultRewardState);

  const refreshUser = useCallback(async () => {
    try {
      const data = await authService.getSession();
      setUser(data.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (user?._id) {
      setRewards(loadRewardState(user._id));
    } else {
      setRewards(getDefaultRewardState());
    }
  }, [user?._id]);

  const persistRewards = useCallback(
    (next) => {
      if (user?._id) {
        try {
          localStorage.setItem(getTodayKey(user._id), JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
      }
      return next;
    },
    [user?._id]
  );

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authService.register(payload);
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  }, []);

  /**
   * Local UI-only reward tracking for 1st post of the day (+100 Pts).
   */
  const recordPostCreated = useCallback(() => {
    setRewards((prev) => {
      if (prev.firstPostEarned) return prev;
      return persistRewards({ ...prev, firstPostEarned: true });
    });
  }, [persistRewards]);

  /**
   * Local UI-only reward tracking for liking & commenting on the same post (+5 Pts, max 15/day).
   * Prevents repeatedly earning points by liking and unliking the same post.
   */
  const recordPostEngagement = useCallback(
    (postId, actionType) => {
      if (!postId) return;
      setRewards((prev) => {
        const likedSet = new Set(prev.likedPostIds);
        const commentedSet = new Set(prev.commentedPostIds);

        if (actionType === 'like') likedSet.add(postId);
        if (actionType === 'comment') commentedSet.add(postId);

        const nextRewarded = [...prev.rewardedPostIds];
        const alreadyRewarded = nextRewarded.includes(postId);
        const completedBoth = likedSet.has(postId) && commentedSet.has(postId);

        if (
          completedBoth &&
          !alreadyRewarded &&
          nextRewarded.length < MAX_DAILY_ENGAGEMENT_REWARDS
        ) {
          nextRewarded.push(postId);
        }

        return persistRewards({
          ...prev,
          likedPostIds: Array.from(likedSet),
          commentedPostIds: Array.from(commentedSet),
          rewardedPostIds: nextRewarded,
        });
      });
    },
    [persistRewards]
  );

  const rewardSummary = useMemo(() => {
    const earnedFromPost = rewards.firstPostEarned ? 100 : 0;
    const engagementCount = Math.min(
      rewards.rewardedPostIds.length,
      MAX_DAILY_ENGAGEMENT_REWARDS
    );
    const earnedFromEngagement = engagementCount * 5;
    const totalPoints = BASE_POINTS + earnedFromPost + earnedFromEngagement;
    const pointsLeft =
      (rewards.firstPostEarned ? 0 : 100) +
      (MAX_DAILY_ENGAGEMENT_REWARDS - engagementCount) * 5;

    return {
      totalPoints,
      walletBalance: '0.00',
      firstPostEarned: rewards.firstPostEarned,
      engagementCount,
      maxEngagements: MAX_DAILY_ENGAGEMENT_REWARDS,
      pointsLeft,
      rewardedPostIds: rewards.rewardedPostIds,
    };
  }, [rewards]);

  const value = useMemo(
    () => ({
      user,
      loading,
      setUser,
      login,
      register,
      logout,
      refreshUser,
      recordPostCreated,
      recordPostEngagement,
      rewardSummary,
    }),
    [
      user,
      loading,
      login,
      register,
      logout,
      refreshUser,
      recordPostCreated,
      recordPostEngagement,
      rewardSummary,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
