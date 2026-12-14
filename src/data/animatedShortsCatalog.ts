import {
  AnimatedAspectRatio,
  AnimatedMusicMood,
  AnimatedSceneCount,
  AnimatedVisualKey,
} from '../types';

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
  caravan_dunes: {
    key: 'caravan_dunes',
    label: { en: 'Hijaz Caravan Dunes', hi: 'हिजाज़ रेगिस्तान मार्ग' },
    src: '/src/assets/images/caravan_desert_dunes_1797249726870.jpg',
    accent: '#F3D88B',
    tint: 'rgba(12, 22, 16, 0.30)',
  },
  madinah_palms: {
    key: 'madinah_palms',
    label: { en: 'Madinah Palm Oasis', hi: 'मदीना खजूर बाग़' },
    src: '/src/assets/images/madinah_palm_sunrise_1797249726696.jpg',
    accent: '#E8CC75',
    tint: 'rgba(8, 24, 18, 0.32)',
  },
  desert_oasis: {
    key: 'desert_oasis',
    label: { en: 'Arabian Desert Valley', hi: 'अरब घाटी' },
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
  observatory_dome: {
    key: 'observatory_dome',
    label: { en: 'Islamic Observatory', hi: 'खगोल वेधशाला' },
    src: '/src/assets/images/islamic_observatory_dome_1797249727754.jpg',
    accent: '#F3D88B',
    tint: 'rgba(5, 16, 22, 0.34)',
  },
  courtyard_sanctuary: {
    key: 'courtyard_sanctuary',
    label: { en: 'Mosque Courtyard', hi: 'मस्जिद आंगन' },
    src: '/src/assets/images/hero_islamic_courtyard_1797161707616.jpg',
    accent: '#E8CC75',
    tint: 'rgba(5, 22, 16, 0.32)',
  },
  turquoise_dome: {
    key: 'turquoise_dome',
    label: { en: 'Turquoise Mosque Dome', hi: 'फ़ीरोज़ी मस्जिद गुंबद' },
    src: '/src/assets/images/turquoise_mosque_dome_1797249729717.jpg',
    accent: '#34D399',
    tint: 'rgba(4, 18, 16, 0.32)',
  },
  andalusia_arches: {
    key: 'andalusia_arches',
    label: { en: 'Andalusian Courtyard', hi: 'अंदलुस मेहराब आंगन' },
    src: '/src/assets/images/andalusia_courtyard_arches_1797249730353.jpg',
    accent: '#F3D88B',
    tint: 'rgba(6, 20, 15, 0.32)',
  },
  historic_harbor: {
    key: 'historic_harbor',
    label: { en: 'Historic Coastal Harbor', hi: 'ऐतिहासिक बंदरगाह' },
    src: '/src/assets/images/historic_harbor_dhow_1797249729968.jpg',
    accent: '#E8CC75',
    tint: 'rgba(4, 18, 24, 0.32)',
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

export interface AnimatedSceneLengthOption {
  count: AnimatedSceneCount;
  durationLabel: { en: string; hi: string };
  recommendedAspect: AnimatedAspectRatio;
  subtitle: { en: string; hi: string };
}

export const ANIMATED_SCENE_LENGTH_OPTIONS: AnimatedSceneLengthOption[] = [
  {
    count: 4,
    durationLabel: { en: '4 Scenes · 20s', hi: '4 सीन · 20 सेकंड' },
    recommendedAspect: '9:16',
    subtitle: { en: 'Quick Short', hi: 'क्विक शॉर्ट' },
  },
  {
    count: 12,
    durationLabel: { en: '12 Scenes · 1m', hi: '12 सीन · 1 मिनट' },
    recommendedAspect: '9:16',
    subtitle: { en: 'Full Short', hi: 'फुल शॉर्ट' },
  },
  {
    count: 20,
    durationLabel: { en: '20 Scenes · 1m 40s', hi: '20 सीन · 1:40 मि.' },
    recommendedAspect: '16:9',
    subtitle: { en: 'Full Story', hi: 'पूरी कहानी' },
  },
  {
    count: 24,
    durationLabel: { en: '24 Scenes · 2m', hi: '24 सीन · 2 मिनट' },
    recommendedAspect: '16:9',
    subtitle: { en: 'Epic Story', hi: 'लंबी कहानी' },
  },
  {
    count: 30,
    durationLabel: { en: '30 Scenes · 2m 30s', hi: '30 सीन · 2:30 मि.' },
    recommendedAspect: '16:9',
    subtitle: { en: 'Documentary', hi: 'फुल डॉक्यूमेंट्री' },
  },
];

export const ANIMATED_QUOTE_LENGTH_OPTIONS: AnimatedSceneLengthOption[] = [
  {
    count: 4,
    durationLabel: { en: '4 Quotes · 24s', hi: '4 कोट्स · 24 सेकंड' },
    recommendedAspect: '9:16',
    subtitle: { en: 'Quick Reel', hi: 'क्विक शॉर्ट' },
  },
  {
    count: 8,
    durationLabel: { en: '8 Quotes · 48s', hi: '8 कोट्स · 48 सेकंड' },
    recommendedAspect: '9:16',
    subtitle: { en: 'Full Short', hi: 'फुल शॉर्ट' },
  },
  {
    count: 12,
    durationLabel: { en: '12 Quotes · 1m 12s', hi: '12 कोट्स · 1:12 मि.' },
    recommendedAspect: '9:16',
    subtitle: { en: 'Wisdom Pack', hi: 'नसीहत पैक' },
  },
  {
    count: 20,
    durationLabel: { en: '20 Quotes · 2m', hi: '20 कोट्स · 2 मिनट' },
    recommendedAspect: '16:9',
    subtitle: { en: 'Deep Collection', hi: 'विस्तृत संग्रह' },
  },
  {
    count: 30,
    durationLabel: { en: '30 Quotes · 3m', hi: '30 कोट्स · 3 मिनट' },
    recommendedAspect: '16:9',
    subtitle: { en: 'Complete Series', hi: 'संपूर्ण सीरीज़' },
  },
];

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

export const ANIMATED_QUOTE_PRESETS: AnimatedHistoryPreset[] = [
  {
    id: 'luqman',
    label: { en: 'Luqman al-Hakim Naseehat', hi: 'हकीम लुकमान की नसीहतें' },
    topic: 'Luqman al-Hakim Naseehat (Surah Luqman) — Wisdom, gratitude, humility, and honoring parents',
    mood: 'sanctuary_ambient',
  },
  {
    id: 'quran_reflections',
    label: { en: 'Quranic Reflections', hi: 'क़ुरआन की आयतें व पैग़ाम' },
    topic: 'Authentic Quranic reflections on mercy, reliance on Allah, and inner peace',
    mood: 'sanctuary_ambient',
  },
  {
    id: 'sahih_hadith_wisdom',
    label: { en: 'Sahih Hadith Wisdom', hi: 'प्रमाणित हदीसों की हिकमत' },
    topic: 'Authentic Hadith teachings on sincere intention, kindness, and controlling anger',
    mood: 'desert_oud',
  },
  {
    id: 'sabr',
    label: { en: 'Sabr (Patience)', hi: 'सब्र की ताक़त' },
    topic: 'Islamic Naseehat on Sabr (patience), perseverance, and trusting Allah in hardship',
    mood: 'sanctuary_ambient',
  },
  {
    id: 'shukr',
    label: { en: 'Shukr (Gratitude)', hi: 'शुक्र और बरकत' },
    topic: 'Islamic Quotes on Shukr (gratitude), contentment (Qanaat), and daily blessings',
    mood: 'desert_oud',
  },
  {
    id: 'namaz',
    label: { en: 'Namaz & Sukoon', hi: 'नमाज़ और दिल का सुकून' },
    topic: 'Islamic reminders on Namaz (Salah), peace of heart, and remembrance of Allah',
    mood: 'sanctuary_ambient',
  },
  {
    id: 'akhlaq',
    label: { en: 'Good Character (Akhlaq)', hi: 'अच्छे अख़लाक़' },
    topic: 'Husn-e-Akhlaq — Gentle speech, honesty, forgiveness, and noble Islamic character',
    mood: 'desert_oud',
  },
  {
    id: 'parents',
    label: { en: 'Honoring Parents', hi: 'माँ-बाप की ख़िदमत' },
    topic: 'Islamic wisdom on honoring mother and father, gentle words, and making Dua for parents',
    mood: 'sanctuary_ambient',
  },
  {
    id: 'life_akhirah',
    label: { en: 'Life & Akhirah', hi: 'ज़िंदगी और आख़िरत' },
    topic: 'Islamic reminders on valuing time, preparing for Akhirah, and leaving lasting good deeds',
    mood: 'sanctuary_ambient',
  },
];
