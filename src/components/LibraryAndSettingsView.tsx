import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  BookOpen,
  DownloadCloud,
  Trash2,
} from 'lucide-react';
import { ALL_LESSONS } from '../data/lessonsIndex';
import { getDailyHadith, SAHIH_BUKHARI_HADITHS } from '../data/hadithData';
import { UI } from '../data/uiStrings';
import { Language, UserProgress } from '../types';
import { HadithCard } from './HadithCard';
import { PWAInstallButton } from './PWAControls';

interface LibraryAndSettingsViewProps {
  lang: Language;
  progress: UserProgress;
  onOpenLesson: (lessonId: string) => void;
  onToggleLessonBookmark: (lessonId: string) => void;
  onToggleHadithBookmark: (hadithId: string) => void;
  onToggleLessonOffline: (lessonId: string) => void;
  onDownloadAllOffline: () => void;
  onSetNotificationPrefs: (enabled: boolean, time?: string) => void;
  speakingId: string | null;
  speechSupported: boolean;
  onSpeak: (id: string, text: string, langCode: 'hi' | 'ur' | 'ar') => void;
}

export const LibraryAndSettingsView: React.FC<LibraryAndSettingsViewProps> = ({
  lang,
  progress,
  onOpenLesson,
  onToggleLessonBookmark,
  onToggleHadithBookmark,
  onToggleLessonOffline,
  onDownloadAllOffline,
  onSetNotificationPrefs,
  speakingId,
  speechSupported,
  onSpeak,
}) => {
  const [subTab, setSubTab] = useState<'bookmarks' | 'hadiths' | 'offline'>(
    'bookmarks'
  );
  const [notifMessage, setNotifMessage] = useState<string | null>(null);

  const bookmarkedLessons = ALL_LESSONS.filter((l) =>
    progress.bookmarkedLessonIds.includes(l.id)
  );
  const bookmarkedHadiths = SAHIH_BUKHARI_HADITHS.filter((h) =>
    progress.bookmarkedHadithIds.includes(h.id)
  );
  const offlineLessons = ALL_LESSONS.filter((l) =>
    progress.offlineLessonIds.includes(l.id)
  );

  const handleToggleNotification = async () => {
    setNotifMessage(null);
    if (progress.dailyNotificationEnabled) {
      onSetNotificationPrefs(false);
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifMessage(UI.notifications.unsupported[lang]);
      return;
    }

    if (Notification.permission === 'granted') {
      onSetNotificationPrefs(true);
      return;
    }

    if (Notification.permission === 'denied') {
      setNotifMessage(UI.notifications.denied[lang]);
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      onSetNotificationPrefs(true);
    } else {
      setNotifMessage(UI.notifications.denied[lang]);
    }
  };

  const sendTestNotification = () => {
    setNotifMessage(null);
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifMessage(UI.notifications.unsupported[lang]);
      return;
    }
    if (Notification.permission !== 'granted') {
      setNotifMessage(UI.notifications.denied[lang]);
      return;
    }
    const today = getDailyHadith();
    new Notification(
      lang === 'hi'
        ? `आज की सहीह बुखारी हदीस (#${today.hadithNumber})`
        : `آج کی صحیح بخاری حدیث (#${today.hadithNumber})`,
      {
        body: today.translation[lang].slice(0, 140) + '...',
        icon: '/pwa-192x192.png',
      }
    );
    setNotifMessage(
      lang === 'hi'
        ? 'आज की हदीस का नोटिफ़िकेशन भेजा गया।'
        : 'آج کی حدیث کا نوٹیفکیشن بھیج دیا گیا۔'
    );
  };

  const completedCount = progress.completedLessonIds.length;
  const totalLessons = ALL_LESSONS.length;
  const progressPct = Math.round((completedCount / totalLessons) * 100);

  return (
    <section className="mx-auto max-w-5xl pb-12 space-y-8">
      <div>
        <h1
          className={`font-bold text-[#F8F3E6] ${
            lang === 'ur'
              ? 'urdu-heading text-2xl sm:text-3xl'
              : 'text-2xl sm:text-3xl'
          }`}
        >
          {UI.saved.title[lang]}
        </h1>
      </div>

      {/* Progress & Offline Summary Bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#D4AF37]/15 bg-[#0A2620] p-4">
          <div className="text-xs text-[#A9BDB5]">{UI.sections.lessonsRead[lang]}</div>
          <div className="mt-1 text-2xl font-bold text-[#E8CC75] tabular-nums">
            {completedCount}/{totalLessons}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#061C17]">
            <div
              className="h-full bg-[#D4AF37]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
        <div className="rounded-xl border border-[#D4AF37]/15 bg-[#0A2620] p-4">
          <div className="text-xs text-[#A9BDB5]">{UI.sections.hadithsStudied[lang]}</div>
          <div className="mt-1 text-2xl font-bold text-[#F8F3E6] tabular-nums">
            {progress.studiedHadithIds.length}/{SAHIH_BUKHARI_HADITHS.length}
          </div>
        </div>
        <div className="rounded-xl border border-[#D4AF37]/15 bg-[#0A2620] p-4">
          <div className="text-xs text-[#A9BDB5]">{UI.sections.quizzesDone[lang]}</div>
          <div className="mt-1 text-2xl font-bold text-[#F8F3E6] tabular-nums">
            {Object.keys(progress.quizScores).length}/5
          </div>
        </div>
        <div className="rounded-xl border border-[#D4AF37]/15 bg-[#0A2620] p-4">
          <div className="text-xs text-[#A9BDB5]">{UI.sections.offlineSaved[lang]}</div>
          <div className="mt-1 text-2xl font-bold text-[#7FD1AE] tabular-nums">
            {offlineLessons.length}/{totalLessons}
          </div>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/20 bg-[#0A2620] p-1">
          {[
            { id: 'bookmarks', label: `${UI.saved.bookmarksTab[lang]} (${bookmarkedLessons.length})` },
            { id: 'hadiths', label: `${UI.saved.hadithsTab[lang]} (${bookmarkedHadiths.length})` },
            { id: 'offline', label: `${UI.saved.offlineTab[lang]} (${offlineLessons.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as 'bookmarks' | 'hadiths' | 'offline')}
              className={`min-h-[40px] rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === tab.id
                  ? 'bg-[#D4AF37] text-[#051B16]'
                  : 'text-[#A9BDB5] hover:text-[#F4EFE2]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onDownloadAllOffline}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#7FD1AE]/40 bg-[#0D3327] px-4 py-2 text-xs font-semibold text-[#7FD1AE] hover:bg-[#124233] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <DownloadCloud className="h-4 w-4" />
          <span>{UI.actions.downloadAll[lang]}</span>
        </button>
      </div>

      {/* Saved Items Display */}
      {subTab === 'bookmarks' && (
        <div>
          {bookmarkedLessons.length === 0 ? (
            <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#0A2620] p-8 text-center text-sm text-[#A9BDB5]">
              {UI.saved.emptyBookmarks[lang]}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {bookmarkedLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#D4AF37]/20 bg-[#0A2620] p-5"
                >
                  <div>
                    <div className="text-xs text-[#E8CC75]">{lesson.era[lang]}</div>
                    <h3
                      className={`mt-1.5 font-semibold text-[#F8F3E6] ${
                        lang === 'ur' ? 'urdu-heading text-lg' : 'text-base'
                      }`}
                    >
                      {lesson.title[lang]}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-xs text-[#A9BDB5]">
                      {lesson.summary[lang]}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#D4AF37]/10 pt-3">
                    <button
                      type="button"
                      onClick={() => onOpenLesson(lesson.id)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[#E8CC75] hover:underline cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>{UI.actions.readLesson[lang]}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleLessonBookmark(lesson.id)}
                      className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[#A9BDB5] hover:bg-[#0F332B] hover:text-[#E07A6B] cursor-pointer"
                      aria-label="Remove bookmark"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'hadiths' && (
        <div className="space-y-4">
          {bookmarkedHadiths.length === 0 ? (
            <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#0A2620] p-8 text-center text-sm text-[#A9BDB5]">
              {UI.saved.emptyHadiths[lang]}
            </div>
          ) : (
            bookmarkedHadiths.map((hadith) => (
              <HadithCard
                key={hadith.id}
                hadith={hadith}
                lang={lang}
                isBookmarked={true}
                onToggleBookmark={() => onToggleHadithBookmark(hadith.id)}
                speakingId={speakingId}
                speechSupported={speechSupported}
                onSpeak={onSpeak}
              />
            ))
          )}
        </div>
      )}

      {subTab === 'offline' && (
        <div>
          {offlineLessons.length === 0 ? (
            <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#0A2620] p-8 text-center text-sm text-[#A9BDB5]">
              {UI.saved.emptyOffline[lang]}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {offlineLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#7FD1AE]/25 bg-[#0A2620] p-5"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#7FD1AE]">
                      <DownloadCloud className="h-3.5 w-3.5" />
                      <span>{UI.actions.savedOffline[lang]}</span>
                    </div>
                    <h3
                      className={`mt-2 font-semibold text-[#F8F3E6] ${
                        lang === 'ur' ? 'urdu-heading text-lg' : 'text-base'
                      }`}
                    >
                      {lesson.title[lang]}
                    </h3>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#D4AF37]/10 pt-3">
                    <button
                      type="button"
                      onClick={() => onOpenLesson(lesson.id)}
                      className="text-xs font-semibold text-[#E8CC75] hover:underline cursor-pointer"
                    >
                      {UI.actions.readLesson[lang]}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleLessonOffline(lesson.id)}
                      className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[#A9BDB5] hover:bg-[#0F332B] hover:text-[#E07A6B] cursor-pointer"
                      aria-label="Remove offline copy"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Daily Hadith Notification & PWA Install Cards */}
      <div className="grid grid-cols-1 gap-6 border-t border-[#D4AF37]/15 pt-8 md:grid-cols-2">
        <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#0A2620] p-6">
          <div className="flex items-center gap-2 text-[#E8CC75]">
            {progress.dailyNotificationEnabled ? (
              <Bell className="h-5 w-5" />
            ) : (
              <BellOff className="h-5 w-5" />
            )}
            <h2 className="text-base font-semibold">
              {UI.notifications.title[lang]}
            </h2>
          </div>
          <p
            className={`mt-2 text-xs text-[#A9BDB5] ${
              lang === 'ur' ? 'urdu-body' : 'leading-relaxed'
            }`}
          >
            {UI.notifications.description[lang]}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleToggleNotification}
              className={`min-h-[42px] rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                progress.dailyNotificationEnabled
                  ? 'border border-[#D4AF37]/30 bg-transparent text-[#F4EFE2] hover:bg-[#0F332B]'
                  : 'bg-[#D4AF37] text-[#051B16] hover:bg-[#E5C158]'
              }`}
            >
              {progress.dailyNotificationEnabled
                ? UI.notifications.disable[lang]
                : UI.notifications.enable[lang]}
            </button>

            {progress.dailyNotificationEnabled && (
              <>
                <input
                  type="time"
                  value={progress.notificationTime}
                  onChange={(e) =>
                    onSetNotificationPrefs(true, e.target.value)
                  }
                  aria-label="Reminder time"
                  className="min-h-[42px] rounded-lg border border-[#D4AF37]/25 bg-[#061C17] px-3 text-xs text-[#F4EFE2] tabular-nums"
                />
                <button
                  type="button"
                  onClick={sendTestNotification}
                  className="min-h-[42px] rounded-lg border border-[#D4AF37]/25 bg-[#0F332B] px-3.5 py-2 text-xs font-medium text-[#E8CC75] hover:border-[#D4AF37]/50 cursor-pointer"
                >
                  {UI.notifications.testNow[lang]}
                </button>
              </>
            )}
          </div>

          {notifMessage && (
            <p className="mt-3 text-xs text-[#E8CC75]">{notifMessage}</p>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#D4AF37]/20 bg-[#0A2620] p-6">
          <div>
            <h2 className="text-base font-semibold text-[#E8CC75]">
              {lang === 'hi'
                ? 'Android व मोबाइल PWA इंस्टॉलेशन'
                : 'اینڈرائیڈ اور موبائل PWA انسٹالیشن'}
            </h2>
            <p
              className={`mt-2 text-xs text-[#A9BDB5] ${
                lang === 'ur' ? 'urdu-body' : 'leading-relaxed'
              }`}
            >
              {lang === 'hi'
                ? 'ISLAMIC HISTORY AI को अपने फ़ोन की होम स्क्रीन पर इंस्टॉल करें ताकि सभी पाठ और सहीह बुखारी बिना इंटरनेट के भी खुल सकें।'
                : 'ISLAMIC HISTORY AI کو اپنے فون کی ہوم اسکرین پر انسٹال کریں تاکہ تمام اسباق اور صحیح بخاری انٹرنیٹ کے بغیر بھی کھل سکیں۔'}
            </p>
          </div>
          <div className="mt-4">
            <PWAInstallButton lang={lang} variant="full" />
          </div>
        </div>
      </div>
    </section>
  );
};
