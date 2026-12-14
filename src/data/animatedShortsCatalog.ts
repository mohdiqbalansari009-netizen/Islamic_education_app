import { AnimatedMusicMood, AnimatedVisualKey } from '../types';

export interface HistoricalVisualAsset {
  key: AnimatedVisualKey;
  label: { en: string; hi: string };
  src: string;
  accent: string;
  tint: string;
}

export const ANIMATED_VISUAL_CATALOG: Record<AnimatedVisualKey, HistoricalVisualAsset> = {
  mountain_dawn: {
    key: 'mountain_dawn',
    label: { en: 'Hijaz Mountain Dawn', hi: 'हिजाज़ पर्वत भोर' },
    src: '/src/assets/images/islamic_mountain_dawn_1797246068026.jpg',
    accent: '#F3D88B',
    tint: 'rgba(6, 26, 22, 0.34)',
  },
  desert_oasis: {
    key: 'desert_oasis',
    label: { en: 'Hijaz Desert Oasis', hi: 'हिजाज़ मरुस्थल' },
    src: '/src/assets/images/hijaz_desert_oasis_1797161706904.jpg',
    accent: '#E8CC75',
    tint: 'rgba(10, 24, 18, 0.32)',
  },
  manuscript_desk: {
    key: 'manuscript_desk',
    label: { en: 'Hadith Manuscript Desk', hi: 'हदीस पांडुलिपि' },
    src: '/src/assets/images/bukhari_manuscript_desk_1797161708229.jpg',
    accent: '#D4AF37',
    tint: 'rgba(8, 20, 16, 0.38)',
  },
  house_of_wisdom: {
    key: 'house_of_wisdom',
    label: { en: 'House of Wisdom Library', hi: 'बैतुल हिकमा पुस्तकालय' },
    src: '/src/assets/images/house_of_wisdom_library_1797161707410.jpg',
    accent: '#F3D88B',
    tint: 'rgba(7, 22, 18, 0.35)',
  },
  courtyard_sanctuary: {
    key: 'courtyard_sanctuary',
    label: { en: 'Mosque Courtyard', hi: 'मस्जिद आंगन' },
    src: '/src/assets/images/hero_islamic_courtyard_1797161707616.jpg',
    accent: '#E8CC75',
    tint: 'rgba(5, 22, 16, 0.32)',
  },
  emerald_arch: {
    key: 'emerald_arch',
    label: { en: 'Emerald Archway', hi: 'पन्ना मेहराब' },
    src: '/src/assets/images/islamic_thumb_emerald_arch_1797164341476.jpg',
    accent: '#34D399',
    tint: 'rgba(4, 20, 14, 0.35)',
  },
  lantern_hall: {
    key: 'lantern_hall',
    label: { en: 'Lantern Sanctuary', hi: 'रोशन फ़ानूस' },
    src: '/src/assets/images/islamic_creator_hero_1797164343058.jpg',
    accent: '#D4AF37',
    tint: 'rgba(5, 20, 15, 0.36)',
  },
  golden_citadel: {
    key: 'golden_citadel',
    label: { en: 'Golden Age Citadel', hi: 'स्वर्ण युग क़िला' },
    src: '/src/assets/images/islamic_golden_citadel_1797246066572.jpg',
    accent: '#F3D88B',
    tint: 'rgba(5, 18, 22, 0.30)',
  },
};

export const ANIMATED_VISUAL_LIST: HistoricalVisualAsset[] = Object.values(
  ANIMATED_VISUAL_CATALOG
);

export interface AnimatedHistoryPreset {
  id: string;
  label: { en: string; hi: string };
  topic: string;
  mood: AnimatedMusicMood;
}

export const ANIMATED_HISTORY_PRESETS: AnimatedHistoryPreset[] = [
  {
    id: 'badr',
    label: { en: 'Battle of Badr (2 AH)', hi: 'ग़ज़वा-ए-बद्र (2 हिजरी)' },
    topic: 'Battle of Badr (2 AH) — Patience, unity, and reliance on Allah',
    mood: 'epic_percussion',
  },
  {
    id: 'hijrah',
    label: { en: 'Hijrah to Madinah', hi: 'हिजरत-ए-मदीना' },
    topic: 'The Hijrah to Madinah and the brotherhood of Ansar and Muhajirun',
    mood: 'desert_oud',
  },
  {
    id: 'makkah',
    label: { en: 'Conquest of Makkah', hi: 'फ़तह-ए-मक्का की माफ़ी' },
    topic: 'Conquest of Makkah (8 AH) — Universal mercy and forgiveness',
    mood: 'sanctuary_ambient',
  },
  {
    id: 'hikmah',
    label: { en: 'House of Wisdom', hi: 'बैतुल हिकमा बग़दाद' },
    topic: 'Bayt al-Hikmah (House of Wisdom) in Baghdad and the Golden Age of Science',
    mood: 'sanctuary_ambient',
  },
  {
    id: 'umar',
    label: { en: 'Justice of Umar (RA)', hi: 'हज़रत उमर (रज़ि.) का इंसाफ़' },
    topic: 'Justice and public welfare during the Caliphate of Umar ibn al-Khattab (RA)',
    mood: 'desert_oud',
  },
  {
    id: 'hudaybiyyah',
    label: { en: 'Treaty of Hudaybiyyah', hi: 'सुलह-ए-हुदैबिया' },
    topic: 'Treaty of Hudaybiyyah (6 AH) — Wisdom, peace, and strategic patience',
    mood: 'sanctuary_ambient',
  },
  {
    id: 'bukhari',
    label: { en: 'Imam al-Bukhari', hi: 'इमाम बुखारी का योगदान' },
    topic: 'How Imam al-Bukhari compiled and verified Sahih al-Bukhari',
    mood: 'sanctuary_ambient',
  },
  {
    id: 'farewell',
    label: { en: 'Last Sermon', hi: 'ख़ुत्बा हज्जतुल विदा' },
    topic: 'The Farewell Sermon (Hajjatul Wida) — Human dignity and equality in Islam',
    mood: 'epic_percussion',
  },
];
