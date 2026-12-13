export type Language = 'hi' | 'ur';

export interface BilingualText {
  hi: string;
  ur: string;
}

export type SourceKind =
  | 'sahih_bukhari'
  | 'quran'
  | 'sahih_muslim'
  | 'classical_sirah';

export interface SourceCitation {
  kind: SourceKind;
  label: BilingualText;
  reference: string;
  note?: BilingualText;
}

export type LessonCategory =
  | 'seerah'
  | 'history'
  | 'battles'
  | 'personalities';

export interface LessonSectionBlock {
  heading: BilingualText;
  body: BilingualText;
  arabicQuote?: string;
  arabicQuoteSource?: string;
}

export interface Lesson {
  id: string;
  category: LessonCategory;
  order: number;
  title: BilingualText;
  subtitle: BilingualText;
  era: BilingualText;
  hijriDate?: BilingualText;
  readMinutes: number;
  summary: BilingualText;
  sections: LessonSectionBlock[];
  keyTakeaways: BilingualText[];
  sources: SourceCitation[];
  disputedNote?: BilingualText;
  image?: string;
  searchKeywords: string[];
}

export interface HadithEntry {
  id: string;
  hadithNumber: number;
  edition: string;
  bookName: BilingualText;
  bookArabic: string;
  chapterName: BilingualText;
  narrator: BilingualText;
  arabicText: string;
  translation: BilingualText;
  historicalContext: BilingualText;
  topic: BilingualText;
  verifiedPrimary: true;
  searchKeywords: string[];
}

export interface TimelineEvent {
  id: string;
  order: number;
  hijriYear: BilingualText;
  gregorianYear: string;
  dateStatus: 'verified' | 'scholarly_variation';
  title: BilingualText;
  summary: BilingualText;
  background: BilingualText;
  sourceKind: SourceKind;
  reference: string;
  variationNote?: BilingualText;
  linkedLessonId?: string;
}

export interface QuizQuestion {
  id: string;
  category: 'seerah' | 'bukhari' | 'battles' | 'personalities';
  question: BilingualText;
  options: BilingualText[];
  correctIndex: number;
  explanation: BilingualText;
  reference: string;
  sourceKind: SourceKind;
}

export type AppTab =
  | 'home'
  | 'seerah'
  | 'bukhari'
  | 'history'
  | 'battles'
  | 'personalities'
  | 'timeline'
  | 'quiz'
  | 'saved'
  | 'assistant';

export interface UserProgress {
  completedLessonIds: string[];
  studiedHadithIds: string[];
  bookmarkedLessonIds: string[];
  bookmarkedHadithIds: string[];
  offlineLessonIds: string[];
  quizScores: Record<string, { score: number; total: number; date: string }>;
  dailyNotificationEnabled: boolean;
  notificationTime: string;
}
