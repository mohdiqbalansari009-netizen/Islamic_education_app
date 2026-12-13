import { HadithEntry, Language, Lesson } from '../types';

export function buildHadithShareText(hadith: HadithEntry, lang: Language): string {
  const header =
    lang === 'hi'
      ? `सहीह बुखारी — हदीस ${hadith.hadithNumber}`
      : `صحیح بخاری — حدیث نمبر ${hadith.hadithNumber}`;

  return [
    header,
    '',
    hadith.arabicText,
    '',
    hadith.translation[lang],
    '',
    `${lang === 'hi' ? 'रावी' : 'راوی'}: ${hadith.narrator[lang]}`,
    `${lang === 'hi' ? 'किताब' : 'کتاب'}: ${hadith.bookName[lang]}`,
    `${lang === 'hi' ? 'संदर्भ' : 'حوالہ'}: ${hadith.edition}, Hadith ${hadith.hadithNumber}`,
    '',
    '— ISLAMIC HISTORY AI',
  ].join('\n');
}

export function buildLessonShareText(lesson: Lesson, lang: Language): string {
  const refs = lesson.sources
    .map((s) => `• ${s.reference}`)
    .join('\n');

  return [
    lesson.title[lang],
    lesson.subtitle[lang],
    '',
    lesson.summary[lang],
    '',
    `${lang === 'hi' ? 'प्रामाणिक संदर्भ' : 'مستند حوالہ جات'}:`,
    refs,
    '',
    '— ISLAMIC HISTORY AI',
  ].join('\n');
}

export function getWhatsAppHref(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
