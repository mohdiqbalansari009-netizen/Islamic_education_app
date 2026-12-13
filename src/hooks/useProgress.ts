import { useCallback, useEffect, useState } from 'react';
import { UserProgress } from '../types';
import { ALL_LESSONS } from '../data/lessonsIndex';
import { SAHIH_BUKHARI_HADITHS } from '../data/hadithData';

const STORAGE_KEY = 'islamic_history_ai_progress_v1';
const OFFLINE_ARCHIVE_KEY = 'islamic_history_ai_offline_archive_v1';

const DEFAULT_PROGRESS: UserProgress = {
  completedLessonIds: [],
  studiedHadithIds: [],
  bookmarkedLessonIds: [],
  bookmarkedHadithIds: [],
  offlineLessonIds: [],
  quizScores: {},
  dailyNotificationEnabled: false,
  notificationTime: '08:00',
};

function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function useProgress() {
  const [progress, setProgress] = useState<UserProgress>(loadProgress);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [progress]);

  const toggleLessonComplete = useCallback((lessonId: string) => {
    setProgress((prev) => {
      const exists = prev.completedLessonIds.includes(lessonId);
      return {
        ...prev,
        completedLessonIds: exists
          ? prev.completedLessonIds.filter((id) => id !== lessonId)
          : [...prev.completedLessonIds, lessonId],
      };
    });
  }, []);

  const markHadithStudied = useCallback((hadithId: string) => {
    setProgress((prev) => {
      if (prev.studiedHadithIds.includes(hadithId)) return prev;
      return {
        ...prev,
        studiedHadithIds: [...prev.studiedHadithIds, hadithId],
      };
    });
  }, []);

  const toggleLessonBookmark = useCallback((lessonId: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarkedLessonIds.includes(lessonId);
      return {
        ...prev,
        bookmarkedLessonIds: exists
          ? prev.bookmarkedLessonIds.filter((id) => id !== lessonId)
          : [...prev.bookmarkedLessonIds, lessonId],
      };
    });
  }, []);

  const toggleHadithBookmark = useCallback((hadithId: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarkedHadithIds.includes(hadithId);
      return {
        ...prev,
        bookmarkedHadithIds: exists
          ? prev.bookmarkedHadithIds.filter((id) => id !== hadithId)
          : [...prev.bookmarkedHadithIds, hadithId],
      };
    });
  }, []);

  const persistOfflineSnapshot = useCallback((lessonIds: string[]) => {
    try {
      const lessonsToStore = ALL_LESSONS.filter((l) =>
        lessonIds.includes(l.id)
      );
      localStorage.setItem(
        OFFLINE_ARCHIVE_KEY,
        JSON.stringify({
          savedAt: new Date().toISOString(),
          lessons: lessonsToStore,
          hadiths: SAHIH_BUKHARI_HADITHS,
        })
      );
    } catch {
      // Gracefully handle storage limits
    }
  }, []);

  const toggleLessonOffline = useCallback(
    (lessonId: string) => {
      setProgress((prev) => {
        const exists = prev.offlineLessonIds.includes(lessonId);
        const nextIds = exists
          ? prev.offlineLessonIds.filter((id) => id !== lessonId)
          : [...prev.offlineLessonIds, lessonId];
        persistOfflineSnapshot(nextIds);
        return {
          ...prev,
          offlineLessonIds: nextIds,
        };
      });
    },
    [persistOfflineSnapshot]
  );

  const downloadAllOffline = useCallback(() => {
    const allIds = ALL_LESSONS.map((l) => l.id);
    persistOfflineSnapshot(allIds);
    setProgress((prev) => ({
      ...prev,
      offlineLessonIds: allIds,
    }));
  }, [persistOfflineSnapshot]);

  const recordQuizScore = useCallback(
    (categoryKey: string, score: number, total: number) => {
      setProgress((prev) => {
        const existing = prev.quizScores[categoryKey];
        const prevRatio = existing ? existing.score / existing.total : -1;
        const nextRatio = score / total;
        return {
          ...prev,
          quizScores: {
            ...prev.quizScores,
            [categoryKey]:
              nextRatio >= prevRatio
                ? { score, total, date: new Date().toISOString() }
                : existing,
          },
        };
      });
    },
    []
  );

  const setNotificationPrefs = useCallback(
    (enabled: boolean, time?: string) => {
      setProgress((prev) => ({
        ...prev,
        dailyNotificationEnabled: enabled,
        notificationTime: time ?? prev.notificationTime,
      }));
    },
    []
  );

  return {
    progress,
    toggleLessonComplete,
    markHadithStudied,
    toggleLessonBookmark,
    toggleHadithBookmark,
    toggleLessonOffline,
    downloadAllOffline,
    recordQuizScore,
    setNotificationPrefs,
  };
}
