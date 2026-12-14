import { Type } from '@google/genai';
import {
  formatGeminiError,
  GEMINI_MODEL_NAME,
  GEMINI_TTS_MODEL_NAME,
  generateWithRetry,
  getGeminiClient,
  getGeminiTtsClient,
  logGeminiHandlerError,
  parseModelJson,
} from './geminiService';
import type { HandlerResult } from './handlers';

const VALID_VISUAL_KEYS = [
  'mountain_dawn',
  'caravan_dunes',
  'madinah_palms',
  'desert_oasis',
  'manuscript_desk',
  'house_of_wisdom',
  'observatory_dome',
  'courtyard_sanctuary',
  'turquoise_dome',
  'andalusia_arches',
  'historic_harbor',
  'emerald_arch',
  'lantern_hall',
  'golden_citadel',
] as const;

type VisualKey = (typeof VALID_VISUAL_KEYS)[number];

const VALID_CAMERA_MOTIONS = [
  'zoom_in',
  'pan_right',
  'pan_left',
  'zoom_out_parallax',
] as const;

const VALID_TRANSITIONS = [
  'crossfade',
  'gold_wipe',
  'zoom_dissolve',
  'lantern_glow',
] as const;

const VALID_AMBIENT_EFFECTS = [
  'golden_dust',
  'crescent_stars',
  'warm_embers',
  'light_rays',
] as const;

const VALID_SFX_CUES = ['deep_drum', 'page_turn', 'whoosh', 'chime'] as const;
const VALID_MUSIC_MOODS = ['sanctuary_ambient', 'desert_oud', 'epic_percussion'] as const;

type OutputLangCode = 'hi' | 'ur' | 'en' | 'hinglish';

function normalizeSceneCount(raw: unknown): number {
  const num = typeof raw === 'number' ? Math.round(raw) : Number(raw);
  if (!Number.isFinite(num)) return 4;
  return Math.max(4, Math.min(30, num));
}

function resolveLanguageLabel(lang: OutputLangCode): string {
  switch (lang) {
    case 'hi':
      return 'Hindi (Devanagari script — हिंदी)';
    case 'ur':
      return 'Urdu (Nastaliq/Arabic script — اردو)';
    case 'hinglish':
      return 'Hinglish (Natural conversational Hindi written in English/Latin letters)';
    default:
      return 'English';
  }
}

interface DemoBeatTemplate {
  title: string;
  narration: (topic: string) => string;
  captions: (topic: string) => [string, string];
  visualKey: VisualKey;
}

function getDemoStoryBank(language: OutputLangCode): DemoBeatTemplate[] {
  if (language === 'hi') {
    return [
      {
        title: 'ऐतिहासिक भोर',
        narration: (t) => `इस्लामी इतिहास में ${t} सब्र, ईमान और सच्चाई की एक अमर दास्तान है।`,
        captions: (t) => [t.slice(0, 38), 'सब्र और ईमान की अमर दास्तान'],
        visualKey: 'mountain_dawn',
      },
      {
        title: 'समय और परिस्थिति',
        narration: () => 'उस दौर के कठिन हालात ने सच्चे विश्वासियों के धैर्य और संकल्प की परीक्षा ली।',
        captions: () => ['कठिन हालात में धैर्य और', 'अटूट संकल्प की ऐतिहासिक परीक्षा'],
        visualKey: 'caravan_dunes',
      },
      {
        title: 'प्रामाणिक स्रोत',
        narration: () => 'सच्चे इतिहासकार इसे क़ुरआन, सहीह हदीस और सीरत के प्रामाणिक संदर्भों से समझते हैं।',
        captions: () => ['क़ुरआन, सहीह हदीस और सीरत के', 'प्रामाणिक संदर्भों से सच्चा इतिहास'],
        visualKey: 'manuscript_desk',
      },
      {
        title: 'सलाह और मशवरा',
        narration: () => 'हर बड़े क़दम से पहले आपसी मशवरा, अमानतदारी और हिकमत को सबसे ऊपर रखा गया।',
        captions: () => ['आपसी मशवरा और हिकमत', 'हर बड़े फ़ैसले की नींव'],
        visualKey: 'courtyard_sanctuary',
      },
      {
        title: 'मदीना की शांति',
        narration: () => 'मदीना के शांत बाग़ों में भाईचारे, सहयोग और आपसी सम्मान की नई नींव रखी गई।',
        captions: () => ['भाईचारे और सहयोग की', 'ऐतिहासिक नींव मदीना में'],
        visualKey: 'madinah_palms',
      },
      {
        title: 'अल्लाह पर भरोसा',
        narration: () => 'कम साधनों के बावजूद सच्चे तवक्कुल और दुआ ने दिलों को बेमिसाल ताक़त दी।',
        captions: () => ['कम साधनों में भी सच्चा तवक्कुल', 'और दुआ की बेमिसाल शक्ति'],
        visualKey: 'lantern_hall',
      },
      {
        title: 'सफ़र और संघर्ष',
        narration: () => 'रेगिस्तानी रास्तों और लंबी यात्राओं ने अद्भुत अनुशासन और एकता को जन्म दिया।',
        captions: () => ['कठिन रास्तों पर अद्भुत', 'अनुशासन और एकता का परिचय'],
        visualKey: 'desert_oasis',
      },
      {
        title: 'न्याय और करुणा',
        narration: () => 'इस्लामी नेतृत्व की पहचान हमेशा इंसाफ़, रहमदिली और ज़िम्मेदारी से होती रही है।',
        captions: () => ['इंसाफ़, रहमदिली और ज़िम्मेदारी', 'सच्चे नेतृत्व की पहचान'],
        visualKey: 'turquoise_dome',
      },
      {
        title: 'इल्म की रोशनी',
        narration: () => 'इल्म और तहक़ीक़ की इस परंपरा ने पूरी दुनिया के लिए ज्ञान के नए दरवाज़े खोले।',
        captions: () => ['इल्म और तहक़ीक़ की रोशनी', 'पूरी दुनिया के लिए मार्गदर्शन'],
        visualKey: 'house_of_wisdom',
      },
      {
        title: 'सितारों और विज्ञान की खोज',
        narration: () => 'इस्लामी विद्वानों ने खगोल, गणित और चिकित्सा में सत्य की खोज को इबादत की तरह अपनाया।',
        captions: () => ['खगोल, गणित और विज्ञान में', 'विद्वानों का अमर योगदान'],
        visualKey: 'observatory_dome',
      },
      {
        title: 'वास्तुकला और सौंदर्य',
        narration: () => 'सभ्यता के हर दौर में मस्जिदों और आंगनों ने शांति, सलीक़े और सौंदर्य का संदेश दिया।',
        captions: () => ['शांति, सलीक़े और सौंदर्य की', 'अद्वितीय ऐतिहासिक विरासत'],
        visualKey: 'andalusia_arches',
      },
      {
        title: 'व्यापार और ईमानदारी',
        narration: () => 'समुद्री और थल मार्गों पर मुस्लिम व्यापारियों की सच्चाई से विश्वास का रिश्ता बना।',
        captions: () => ['व्यापार में ईमानदारी और सच्चाई', 'दिलों को जीतने का ज़रिया'],
        visualKey: 'historic_harbor',
      },
      {
        title: 'अटूट एकता',
        narration: () => 'रंग, भाषा और क्षेत्र से ऊपर उठकर इंसानियत और भाईचारे को सम्मान दिया गया।',
        captions: () => ['इंसानियत और भाईचारा', 'हर भेदभाव से ऊपर'],
        visualKey: 'emerald_arch',
      },
      {
        title: 'निर्णायक मोड़',
        narration: (t) => `${t} ने आने वाली पीढ़ियों को सिखाया कि सच्चाई हमेशा टिकी रहती है।`,
        captions: () => ['निर्णायक मोड़ ने सिखाया', 'सच्चाई हमेशा अमर रहती है'],
        visualKey: 'golden_citadel',
      },
      {
        title: 'क्षमा और उदारता',
        narration: () => 'शक्ति मिलने के बाद भी माफ़ी और नरमी का रास्ता चुनना सबसे बड़ी महानता है।',
        captions: () => ['शक्ति के बाद भी माफ़ी', 'और उदारता की सर्वोच्च मिसाल'],
        visualKey: 'courtyard_sanctuary',
      },
      {
        title: 'सच्चा चरित्र',
        narration: () => 'अच्छे अख़लाक़, वचन निभाना और कमज़ोरों की मदद करना हर युग की सबसे बड़ी जीत है।',
        captions: () => ['अच्छे अख़लाक़ और वचन निभाना', 'हर दौर की सबसे बड़ी जीत'],
        visualKey: 'lantern_hall',
      },
      {
        title: 'इतिहास की अमानत',
        narration: () => 'प्रामाणिक इतिहास को बिना मिलावट अगली पीढ़ी तक पहुँचाना हमारी साझा ज़िम्मेदारी है।',
        captions: () => ['प्रामाणिक इतिहास की अमानत', 'अगली पीढ़ी तक सच्चा संदेश'],
        visualKey: 'manuscript_desk',
      },
      {
        title: 'आत्मचिंतन का पल',
        narration: () => 'इतिहास केवल सुनने के लिए नहीं, बल्कि अपने किरदार को बेहतर बनाने का आईना है।',
        captions: () => ['इतिहास केवल कहानी नहीं', 'किरदार सँवारने का आईना है'],
        visualKey: 'mountain_dawn',
      },
      {
        title: 'उम्मीद और दुआ',
        narration: () => 'अल्लाह हमें सच्चे इल्म, सब्र, इंसाफ़ और उम्मत की भलाई के रास्ते पर चलाए।',
        captions: () => ['सच्चे इल्म, सब्र और इंसाफ़ की', 'दिल से दुआ और संकल्प'],
        visualKey: 'turquoise_dome',
      },
      {
        title: 'आज का सबक़',
        narration: () => 'आइए इल्म, इंसाफ़ और अच्छे अख़लाक़ को अपनी रोज़मर्रा की ज़िंदगी में अपनाएँ।',
        captions: () => ['इल्म, इंसाफ़ और अच्छे अख़लाक़', 'प्रामाणिक इतिहास को शेयर करें'],
        visualKey: 'golden_citadel',
      },
    ];
  }

  if (language === 'ur') {
    return [
      {
        title: 'تاریخی آغاز',
        narration: (t) => `اسلامی تاریخ میں ${t} صبر، حکمت اور توکل کی ایک روشن مثال ہے۔`,
        captions: (t) => [t.slice(0, 38), 'صبر اور حکمت کی روشن مثال'],
        visualKey: 'mountain_dawn',
      },
      {
        title: 'تاریخی پس منظر',
        narration: () => 'اس دور کے کٹھن حالات نے اہلِ ایمان کے عزم اور استقامت کا امتحان لیا۔',
        captions: () => ['کٹھن حالات میں عزم اور', 'استقامت کا عظیم امتحان'],
        visualKey: 'caravan_dunes',
      },
      {
        title: 'مستند حوالہ',
        narration: () => 'مستند تاریخ کو ہمیشہ قرآن، صحیح احادیث اور کتبِ سیرت کی روشنی میں بیان کیا جاتا ہے۔',
        captions: () => ['قرآن، صحیح احادیث اور کتبِ سیرت', 'کی روشنی میں مستند بیان'],
        visualKey: 'manuscript_desk',
      },
      {
        title: 'باہمی مشاورت',
        narration: () => 'ہر اہم مرحلے پر مشاورت، دیانت داری اور حکمت کو اولیت دی گئی۔',
        captions: () => ['مشاورت اور حکمت', 'ہر بڑے فیصلے کی بنیاد'],
        visualKey: 'courtyard_sanctuary',
      },
      {
        title: 'مدینہ کی اخوت',
        narration: () => 'مدینہ منورہ کے پُرسکون ماحول میں اخوت، ایثار اور بھائی چارے کی تاریخ رقم ہوئی۔',
        captions: () => ['مدینہ میں اخوت، ایثار اور', 'بھائی چارے کی لازوال مثال'],
        visualKey: 'madinah_palms',
      },
      {
        title: 'اللہ پر توکل',
        narration: () => 'محدود وسائل کے باوجود سچے توکل اور دعا نے دلوں کو غیر معمولی قوت بخشی۔',
        captions: () => ['سچا توکل اور دعا', 'مومن کی سب سے بڑی طاقت'],
        visualKey: 'lantern_hall',
      },
      {
        title: 'عزم اور سفر',
        narration: () => 'صحرا کے طویل راستوں نے نظم و ضبط، قربانی اور اتحاد کا سبق دیا۔',
        captions: () => ['کٹھن راستوں پر نظم و ضبط', 'اور اتحاد کی روشن علامت'],
        visualKey: 'desert_oasis',
      },
      {
        title: 'عدل و انصاف',
        narration: () => 'اسلامی قیادت کا اصل معیار ہمیشہ عدل، رحم دلی اور امانت داری رہا ہے۔',
        captions: () => ['عدل، رحم دلی اور امانت داری', 'حقیقی قیادت کی پہچان'],
        visualKey: 'turquoise_dome',
      },
      {
        title: 'علم کا عروج',
        narration: () => 'علم و تحقیق کی اس روایت نے پوری انسانیت کے لیے ترقی کے نئے دروازے کھولے۔',
        captions: () => ['علم و تحقیق کی روشنی', 'پوری انسانیت کے لیے رہنمائی'],
        visualKey: 'house_of_wisdom',
      },
      {
        title: 'سائنس اور فلکیات',
        narration: () => 'مسلمان سائنس دانوں نے فلکیات، ریاضی اور طب میں بے مثال خدمات انجام دیں۔',
        captions: () => ['فلکیات، ریاضی اور طب میں', 'مسلمان علماء کی عظیم خدمات'],
        visualKey: 'observatory_dome',
      },
      {
        title: 'تہذیب اور فنِ تعمیر',
        narration: () => 'مساجد اور علمی مراکز نے ہر زمانے میں سکون، وقار اور تہذیب کا پیغام دیا۔',
        captions: () => ['سکون، وقار اور اسلامی تہذیب کا', 'لازوال تاریخی ورثہ'],
        visualKey: 'andalusia_arches',
      },
      {
        title: 'تجارت اور دیانت',
        narration: () => 'بحری اور بری راستوں پر دیانت دار تجارت نے دنیا بھر میں اعتماد قائم کیا۔',
        captions: () => ['تجارت میں سچائی اور دیانت', 'دلوں کو جیتنے کا ذریعہ'],
        visualKey: 'historic_harbor',
      },
      {
        title: 'انسانی مساوات',
        narration: () => 'رنگ و نسل سے بالاتر ہو کر تقویٰ اور حسنِ اخلاق کو اصل شرف قرار دیا گیا۔',
        captions: () => ['تقویٰ اور حسنِ اخلاق ہی', 'اصل انسانی شرف ہے'],
        visualKey: 'emerald_arch',
      },
      {
        title: 'فیصلہ کن موڑ',
        narration: (t) => `${t} نے آنے والی نسلوں کو سکھایا کہ حق ہمیشہ غالب رہتا ہے۔`,
        captions: () => ['فیصلہ کن موڑ کا سبق', 'حق اور سچائی ہمیشہ قائم ہے'],
        visualKey: 'golden_citadel',
      },
      {
        title: 'عفو و درگزر',
        narration: () => 'اقتدار اور قدرت کے باوجود معافی اور نرمی اختیار کرنا سب سے بڑا کمال ہے۔',
        captions: () => ['قدرت کے باوجود عفو و درگزر', 'اسلامی تاریخ کا سنہرا باب'],
        visualKey: 'courtyard_sanctuary',
      },
      {
        title: 'حسنِ کردار',
        narration: () => 'وعدہ وفائی، سچائی اور کمزوروں کی مدد ہر عہد کی سب سے بڑی کامیابی ہے۔',
        captions: () => ['وعدہ وفائی اور سچائی', 'ہر دور کی اصل کامیابی'],
        visualKey: 'lantern_hall',
      },
      {
        title: 'تاریخ کی امانت',
        narration: () => 'مستند اسلامی تاریخ کو صحیح حوالوں کے ساتھ اگلی نسل تک پہنچانا ہماری ذمہ داری ہے۔',
        captions: () => ['مستند تاریخ کی حفاظت', 'ہماری مشترکہ ذمہ داری'],
        visualKey: 'manuscript_desk',
      },
      {
        title: 'غور و فکر',
        narration: () => 'تاریخ صرف ماضی کی کہانی نہیں بلکہ اپنے کردار کی اصلاح کا آئینہ ہے۔',
        captions: () => ['تاریخ اپنے کردار کی اصلاح کا', 'ایک روشن آئینہ ہے'],
        visualKey: 'mountain_dawn',
      },
      {
        title: 'دعا اور امید',
        narration: () => 'اللہ تعالیٰ ہمیں علمِ نافع، صبر، عدل اور حسنِ اخلاق کی توفیق عطا فرمائے۔',
        captions: () => ['علمِ نافع، صبر اور عدل کی', 'خلوصِ دل سے دعا'],
        visualKey: 'turquoise_dome',
      },
      {
        title: 'عملی پیغام',
        narration: () => 'آئیے علم، عدل اور حسنِ اخلاق کو اپنی زندگی کا حصہ بنائیں۔',
        captions: () => ['علم، عدل اور حسنِ اخلاق اپنائیں', 'مستند اسلامی تاریخ شیئر کریں'],
        visualKey: 'golden_citadel',
      },
    ];
  }

  if (language === 'hinglish') {
    return [
      {
        title: 'Historical Dawn',
        narration: (t) => `Islamic history mein ${t} sabr, hikmat aur yaqeen ki ek azim misaal hai.`,
        captions: (t) => [t.slice(0, 38), 'Sabr aur Yaqeen ki Azim Misaal'],
        visualKey: 'mountain_dawn',
      },
      {
        title: 'The Context',
        narration: () => 'Us daur ke mushkil halaat ne sachai aur himmat ka bada imtihaan liya.',
        captions: () => ['Mushkil halaat mein sachai aur', 'himmat ka itihasik imtihaan'],
        visualKey: 'caravan_dunes',
      },
      {
        title: 'Authentic Sources',
        narration: () => 'Sacche historians hamesha Quran, Sahih Hadith aur classical Seerah ko alag pehchante hain.',
        captions: () => ['Quran, Sahih Hadith aur Seerah', 'Verified Historical Context'],
        visualKey: 'manuscript_desk',
      },
      {
        title: 'Wisdom & Consultation',
        narration: () => 'Har bade faisle se pehle mashwara, amanatdari aur hikmat ko sabse upar rakha gaya.',
        captions: () => ['Mashwara aur Hikmat', 'Har Bade Faisle ki Buniyaad'],
        visualKey: 'courtyard_sanctuary',
      },
      {
        title: 'Brotherhood in Madinah',
        narration: () => 'Madinah ke sukoon bhare baaghon mein bhaichare aur madad ki nayi misaal qayam hui.',
        captions: () => ['Madinah mein Bhaichare aur', 'Ekta ki Azim Misaal'],
        visualKey: 'madinah_palms',
      },
      {
        title: 'Trust in Allah',
        narration: () => 'Kam wasail ke bawajood sacche tawakkul aur dua ne dilon ko nayi taaqat di.',
        captions: () => ['Saccha Tawakkul aur Dua', 'Dilon ki Sabse Badi Taaqat'],
        visualKey: 'lantern_hall',
      },
      {
        title: 'The Journey',
        narration: () => 'Registani raaston aur lambe safar ne discipline aur ittehad ko mazboot banaya.',
        captions: () => ['Safar aur Sangharsh ne', 'Ittehad ko Mazboot Banaya'],
        visualKey: 'desert_oasis',
      },
      {
        title: 'Justice & Mercy',
        narration: () => 'Islamic leadership ki pehchan hamesha insaaf, rahmadili aur zimmedari se hui.',
        captions: () => ['Insaaf aur Rahmadili', 'Sacchi Leadership ki Pehchan'],
        visualKey: 'turquoise_dome',
      },
      {
        title: 'Age of Knowledge',
        narration: () => 'Ilm aur tehqeeq ki is riwayat ne poori duniya ke liye gyan ke darwaze khole.',
        captions: () => ['Ilm aur Tehqeeq ki Roshni', 'Poori Duniya ke Liye'],
        visualKey: 'house_of_wisdom',
      },
      {
        title: 'Stars & Discovery',
        narration: () => 'Islamic scholars ne astronomy, math aur medicine mein yaadgaar khidmat ki.',
        captions: () => ['Astronomy aur Science mein', 'Scholars ka Yaadgaar Yogdan'],
        visualKey: 'observatory_dome',
      },
      {
        title: 'Civilization & Grace',
        narration: () => 'Masjidon aur aanganon ne har daur mein sukoon aur tehzeeb ka paigham diya.',
        captions: () => ['Sukoon aur Tehzeeb ki', 'Sunehri Virasat'],
        visualKey: 'andalusia_arches',
      },
      {
        title: 'Honest Trade',
        narration: () => 'Samundari aur zameeni raaston par imaandari ne duniya bhar mein bharosa jeeta.',
        captions: () => ['Imaandari aur Sachai se', 'Duniya Bhar mein Bharosa'],
        visualKey: 'historic_harbor',
      },
      {
        title: 'Human Dignity',
        narration: () => 'Rang aur nasl se upar uthkar insaniyat aur acche akhlaq ko izzat di gayi.',
        captions: () => ['Insaniyat aur Acche Akhlaq', 'Sabse Badi Izzat'],
        visualKey: 'emerald_arch',
      },
      {
        title: 'Turning Point',
        narration: (t) => `${t} ne aane wali naslon ko dikhaya ki haq hamesha qayam rehta hai.`,
        captions: () => ['Turning Point ka Sabaq', 'Haq Hamesha Qayam Rehta Hai'],
        visualKey: 'golden_citadel',
      },
      {
        title: 'Forgiveness & Strength',
        narration: () => 'Taaqat milne ke baad bhi maafi aur narmi chunna sabse badi bulandi hai.',
        captions: () => ['Taaqat ke Baad bhi Maafi', 'Sabse Badi Bulandi'],
        visualKey: 'courtyard_sanctuary',
      },
      {
        title: 'Noble Character',
        narration: () => 'Wada nibhana, sach bolna aur kamzoron ki madad karna har daur ki jeet hai.',
        captions: () => ['Wada Nibhana aur Sachai', 'Har Daur ki Sabse Badi Jeet'],
        visualKey: 'lantern_hall',
      },
      {
        title: 'Preserving Truth',
        narration: () => 'Authentic history ko bina milawat aage badhana hum sabki zimmedari hai.',
        captions: () => ['Authentic History ki Amanat', 'Agli Peedhi tak Saccha Paigham'],
        visualKey: 'manuscript_desk',
      },
      {
        title: 'Reflection',
        narration: () => 'History sirf sunne ki kahani nahi balki apna kirdaar sanwarne ka aaina hai.',
        captions: () => ['History Sirf Kahani Nahi', 'Kirdaar Sanwarne ka Aaina'],
        visualKey: 'mountain_dawn',
      },
      {
        title: 'Prayer & Hope',
        narration: () => 'Allah humein saccha ilm, sabr, insaaf aur behtareen akhlaq ata farmaye.',
        captions: () => ['Saccha Ilm, Sabr aur Insaaf', 'Dil se Dua aur Sankalp'],
        visualKey: 'turquoise_dome',
      },
      {
        title: 'Timeless Lesson',
        narration: () => 'Aaiye ilm, insaaf aur behtareen akhlaq ko apni roz ki zindagi mein laayein.',
        captions: () => ['Ilm, Insaaf aur Behtareen Akhlaq', 'Share Authentic Islamic History'],
        visualKey: 'golden_citadel',
      },
    ];
  }

  return [
    {
      title: 'Dawn of History',
      narration: (t) => `In Islamic history, ${t} stands as a timeless witness to patience and faith.`,
      captions: (t) => [t.slice(0, 38), 'A Timeless Witness to Patience & Faith'],
      visualKey: 'mountain_dawn',
    },
    {
      title: 'The Historical Context',
      narration: () => 'In an era of severe trials, conviction, restraint, and courage were tested deeply.',
      captions: () => ['Severe Trials Tested', 'Conviction, Restraint & Courage'],
      visualKey: 'caravan_dunes',
    },
    {
      title: 'Verified Record',
      narration: () => 'Authentic scholarship separates primary Quran and Sahih Hadith accounts from classical Seerah works.',
      captions: () => ['Quran, Sahih Hadith & Seerah', 'Preserved With Scholarly Care'],
      visualKey: 'manuscript_desk',
    },
    {
      title: 'Counsel & Wisdom',
      narration: () => 'Before every decisive step, consultation, integrity, and calm foresight guided the community.',
      captions: () => ['Consultation & Calm Foresight', 'Guided Every Decisive Step'],
      visualKey: 'courtyard_sanctuary',
    },
    {
      title: 'Brotherhood in Madinah',
      narration: () => 'Among the date palms of Madinah, hospitality and brotherhood built an enduring society.',
      captions: () => ['Hospitality & Brotherhood', 'Built an Enduring Society'],
      visualKey: 'madinah_palms',
    },
    {
      title: 'Reliance on Allah',
      narration: () => 'Even with modest means, sincere prayer and steadfast trust strengthened every heart.',
      captions: () => ['Sincere Prayer & Steadfast Trust', 'Strengthened Every Heart'],
      visualKey: 'lantern_hall',
    },
    {
      title: 'Across the Horizons',
      narration: () => 'Long desert journeys forged discipline, sacrifice, and unity across generations.',
      captions: () => ['Long Desert Journeys Forged', 'Discipline & Unity'],
      visualKey: 'desert_oasis',
    },
    {
      title: 'Justice & Mercy',
      narration: () => 'True leadership in Islamic heritage is measured by fairness, mercy, and accountability.',
      captions: () => ['Fairness, Mercy & Accountability', 'The Measure of Leadership'],
      visualKey: 'turquoise_dome',
    },
    {
      title: 'Beacons of Knowledge',
      narration: () => 'A devotion to authentic learning opened libraries and centers of discovery for the world.',
      captions: () => ['Devotion to Authentic Learning', 'Illuminated the World'],
      visualKey: 'house_of_wisdom',
    },
    {
      title: 'Observation & Science',
      narration: () => 'Classical scholars studied the heavens, mathematics, and medicine with disciplined precision.',
      captions: () => ['Astronomy, Math & Medicine', 'Studied With Precision'],
      visualKey: 'observatory_dome',
    },
    {
      title: 'Harmony & Architecture',
      narration: () => 'Serene courtyards and geometric arches reflected balance, beauty, and spiritual reflection.',
      captions: () => ['Serene Courtyards Reflected', 'Balance, Beauty & Peace'],
      visualKey: 'andalusia_arches',
    },
    {
      title: 'Trust in Trade',
      narration: () => 'Across sea harbors and trade routes, truthfulness earned lasting respect among distant peoples.',
      captions: () => ['Truthfulness Across Trade Routes', 'Earned Lasting Respect'],
      visualKey: 'historic_harbor',
    },
    {
      title: 'Human Dignity',
      narration: () => 'Beyond lineage or wealth, noble character and righteousness defined true honor.',
      captions: () => ['Noble Character & Righteousness', 'Defined True Human Honor'],
      visualKey: 'emerald_arch',
    },
    {
      title: 'Turning Point',
      narration: (t) => `${t} proved to future generations that patience and sincerity outlast hardship.`,
      captions: () => ['A Decisive Turning Point', 'Patience Outlasts Hardship'],
      visualKey: 'golden_citadel',
    },
    {
      title: 'Mercy in Victory',
      narration: () => 'Choosing forgiveness and restraint from a position of strength remained the highest virtue.',
      captions: () => ['Forgiveness From Strength', 'The Highest Virtue'],
      visualKey: 'courtyard_sanctuary',
    },
    {
      title: 'Keeping Every Trust',
      narration: () => 'Honoring covenants, speaking truth, and caring for the vulnerable defined lasting success.',
      captions: () => ['Honoring Covenants & Truth', 'Defined Lasting Success'],
      visualKey: 'lantern_hall',
    },
    {
      title: 'Guarding Authenticity',
      narration: () => 'Passing down verified history without exaggeration is an amanah for every generation.',
      captions: () => ['Verified History Without Exaggeration', 'A Shared Responsibility'],
      visualKey: 'manuscript_desk',
    },
    {
      title: 'Mirror of Reflection',
      narration: () => 'History is not merely remembered; it serves as a mirror to refine our character today.',
      captions: () => ['History Serves as a Mirror', 'To Refine Our Character'],
      visualKey: 'mountain_dawn',
    },
    {
      title: 'Prayer for Guidance',
      narration: () => 'May we be granted beneficial knowledge, steady patience, and fairness in all we do.',
      captions: () => ['Beneficial Knowledge & Patience', 'A Prayer for Guidance'],
      visualKey: 'turquoise_dome',
    },
    {
      title: 'Enduring Lesson',
      narration: () => 'Carry this legacy forward through knowledge, justice, and noble character every day.',
      captions: () => ['Knowledge, Justice & Noble Character', 'Share Authentic Islamic History'],
      visualKey: 'golden_citadel',
    },
  ];
}

function buildDemoAnimatedStory(
  topic: string,
  language: OutputLangCode,
  mood: (typeof VALID_MUSIC_MOODS)[number],
  sceneCount: number
) {
  const cleanTopic = topic.trim();
  const totalDurationSec = sceneCount * 5;
  const demoNotice =
    language === 'hi'
      ? `डेमो मोड सक्रिय: सर्वर पर GEMINI_API_KEY कॉन्फ़िगर नहीं है। बिना किसी गढ़ी हुई आयत या हदीस के ${sceneCount} एनिमेटेड सीन (${totalDurationSec} सेकंड) तैयार किए गए हैं।`
      : `Demo Mode active: GEMINI_API_KEY is not configured on the server. Displaying a verified ${sceneCount}-scene (${totalDurationSec}s) animated story without invented Quran verses or Hadith numbers.`;

  const bank = getDemoStoryBank(language);
  let lastVisual: VisualKey | null = null;

  const scenes = Array.from({ length: sceneCount }, (_, idx) => {
    // Ensure opening beat at idx 0, closing beat at last idx, rich arc in between
    let templateIndex: number;
    if (idx === 0) {
      templateIndex = 0;
    } else if (idx === sceneCount - 1) {
      templateIndex = bank.length - 1;
    } else {
      templateIndex = 1 + ((idx - 1) % (bank.length - 2));
    }
    const tpl = bank[templateIndex];
    let visualKey = tpl.visualKey;
    if (visualKey === lastVisual) {
      visualKey = VALID_VISUAL_KEYS[(idx + 3) % VALID_VISUAL_KEYS.length];
    }
    lastVisual = visualKey;

    return {
      sceneNumber: idx + 1,
      durationSec: 5 as const,
      title: tpl.title,
      narration: tpl.narration(cleanTopic),
      captionLines: tpl.captions(cleanTopic),
      visualKey,
      cameraMotion: VALID_CAMERA_MOTIONS[idx % VALID_CAMERA_MOTIONS.length],
      transition: VALID_TRANSITIONS[idx % VALID_TRANSITIONS.length],
      ambientEffect: VALID_AMBIENT_EFFECTS[idx % VALID_AMBIENT_EFFECTS.length],
      sfxCue: VALID_SFX_CUES[idx % VALID_SFX_CUES.length],
    };
  });

  const titleByLang: Record<OutputLangCode, string> = {
    hi: `${cleanTopic} — ${sceneCount} सीन की प्रामाणिक इस्लामी कहानी`,
    ur: `${cleanTopic} — ${sceneCount} مناظر کی مستند اسلامی تاریخ`,
    hinglish: `${cleanTopic} — ${sceneCount}-Scene Authentic Islamic Story`,
    en: `${cleanTopic} — ${sceneCount}-Scene Authentic Islamic History`,
  };

  const sourceNoteByLang: Record<OutputLangCode, string> = {
    hi: 'प्रामाणिक स्रोत नियम: क़ुरआन, सहीह बुखारी और क्लासिकल सीरत (इब्न हिशाम / इब्न कसीर) के हवालों को अलग पहचानें। कोई गढ़ी हुई आयत या हदीस नहीं।',
    ur: 'مستند حوالہ اصول: قرآنِ مجید، صحیح بخاری اور کتبِ سیرت (ابنِ ہشام، ابنِ کثیر) کو الگ الگ پہچان کر پیش کریں۔ کوئی من گھڑت روایت نہیں۔',
    hinglish:
      'Authenticity Rule: Always distinguish Quran & Sahih al-Bukhari narrations from classical Seerah works (Ibn Hisham, Ibn Kathir). Zero invented verses or Hadith.',
    en: 'Source Framework: Strictly separates Noble Quran and Sahih al-Bukhari from classical Seerah and history works (Ibn Hisham, Ibn Kathir). Zero fabricated citations.',
  };

  const unverifiedNoteByLang: Record<OutputLangCode, string> = {
    hi: 'प्रकाशित करने से पहले किसी भी विशिष्ट तारीख़ या रिवायत की जाँच प्रमाणित पुस्तकों से अवश्य करें।',
    ur: 'اشاعت سے پہلے کسی بھی مخصوص تاریخ یا روایت کی تصدیق مستند کتب سے ضرور کریں۔',
    hinglish:
      'Cross-check any specific date or quote in printed authenticated books before publishing.',
    en: 'Verify any exact Hijri date or narration against printed authenticated sources before publishing.',
  };

  return {
    demoMode: true,
    demoNotice,
    topic: cleanTopic,
    language,
    title: titleByLang[language],
    sceneCount,
    totalDurationSec,
    musicMood: mood,
    sourceNote: sourceNoteByLang[language],
    unverifiedNote: unverifiedNoteByLang[language],
    scenes,
  };
}

const VISUAL_CATALOG_GUIDE = `AVAILABLE 14 NON-FIGURATIVE HISTORICAL visualKey VALUES (vary widely; NEVER repeat the same visualKey on two consecutive scenes):
- "mountain_dawn": Pre-dawn Hijaz desert mountain pass & crescent moon
- "caravan_dunes": Sunlit Hijaz desert canyon & winding ancient caravan road at sunset
- "madinah_palms": Serene ancient Madinah date palm oasis & gentle stone spring at dawn
- "desert_oasis": Golden-hour Arabian desert valley & palms
- "manuscript_desk": Antique Islamic scholar desk, parchment scrolls, brass inkwell & lantern
- "house_of_wisdom": Grand Abbasid Bayt al-Hikmah library, arches & sunlight shafts
- "observatory_dome": Golden Age Islamic astronomy observatory with brass astrolabe & starry arch
- "courtyard_sanctuary": Sunlit marble mosque courtyard & geometric colonnades
- "turquoise_dome": Grand turquoise & antique gold classical mosque dome with morning sunbeams
- "andalusia_arches": Classical Andalusian horseshoe marble arches & serene reflecting pool
- "historic_harbor": Medieval Islamic coastal stone fortress harbor & traditional wooden dhows at twilight
- "emerald_arch": Ornate emerald and antique gold archway
- "lantern_hall": Warm glowing antique brass lanterns inside emerald sanctuary
- "golden_citadel": Starlit Golden Age Islamic fortress courtyard & fountain`;

export async function handleShortsStory(payload: unknown): Promise<HandlerResult> {
  try {
    const body = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
    const rawTopic = typeof body.topic === 'string' ? body.topic.trim() : '';
    const language: OutputLangCode =
      body.language === 'hi' || body.language === 'ur' || body.language === 'hinglish'
        ? body.language
        : 'en';
    const mood: (typeof VALID_MUSIC_MOODS)[number] =
      body.mood === 'desert_oud' || body.mood === 'epic_percussion'
        ? body.mood
        : 'sanctuary_ambient';
    const sceneCount = normalizeSceneCount(body.sceneCount);

    if (rawTopic.length < 2) {
      return {
        status: 400,
        body: { error: 'Please enter or select an Islamic History topic (at least 2 characters).' },
      };
    }
    if (rawTopic.length > 400) {
      return {
        status: 400,
        body: { error: 'Topic is too long. Please keep it under 400 characters.' },
      };
    }

    const ai = getGeminiClient();
    if (!ai) {
      return {
        status: 200,
        body: buildDemoAnimatedStory(rawTopic, language, mood, sceneCount),
      };
    }

    const totalDurationSec = sceneCount * 5;
    const langLabel = resolveLanguageLabel(language);

    const prompt = `Create a complete, historically authentic ${totalDurationSec}-second (${sceneCount} scenes × 5 seconds each) animated Islamic History documentary story.

Topic: "${rawTopic}"
Output Language: ${langLabel}
Preferred Soundtrack Mood: ${mood}
Exact Number of Scenes Required: ${sceneCount}

STRICT ISLAMIC AUTHENTICITY RULES:
1. NEVER invent Quran verses, Arabic Ayahs, Hadith text, or Hadith reference numbers.
2. Be historically accurate and deeply respectful of Prophet Muhammad ﷺ, all Prophets (عليه السلام), and Companions (رضي الله عنهم).
3. Clearly distinguish primary sources (Noble Quran, Sahih al-Bukhari, Sahih Muslim) from classical Seerah/History books (Ibn Hisham, Ibn Kathir, Al-Tabari, Ar-Raheeq Al-Makhtum) in sourceNote.
4. Note any debated or unverified historical details honestly in unverifiedNote.
5. NEVER depict Prophets or human faces visually — choose ONLY from the 14 non-figurative architectural/historical visualKey values below.
6. Write viewer-facing narrative ONLY — NEVER include image prompts, coding words, or internal production instructions inside title, narration, or captionLines.

${VISUAL_CATALOG_GUIDE}

STORY STRUCTURE & TIMING RULES (CRITICAL):
- Return EXACTLY ${sceneCount} sequential scenes (sceneNumber 1 through ${sceneCount}) forming one continuous, engaging historical story arc (Opening Hook -> Historical Setting -> Key Events & Turning Points -> Moral Wisdom -> Lasting Legacy & Conclusion).
- Every scene is strictly 5 seconds long.
- Each scene's "narration" MUST be 10–15 natural spoken words in ${langLabel} so a calm documentary narrator finishes comfortably in ~4.2–4.8 seconds.
- Each scene's "captionLines" MUST have EXACTLY 2 short, crisp lines (3–6 words per line) in ${langLabel} matching that scene's narration.
- NEVER assign the same visualKey to two consecutive scenes.
- Rotate cameraMotion ("zoom_in", "pan_right", "pan_left", "zoom_out_parallax"), transition ("crossfade", "gold_wipe", "zoom_dissolve", "lantern_glow"), ambientEffect ("golden_dust", "crescent_stars", "warm_embers", "light_rays"), and sfxCue ("deep_drum", "page_turn", "whoosh", "chime").`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        sourceNote: { type: Type.STRING },
        unverifiedNote: { type: Type.STRING },
        musicMood: { type: Type.STRING },
        scenes: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              sceneNumber: { type: Type.INTEGER },
              title: { type: Type.STRING },
              narration: { type: Type.STRING },
              captionLines: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              visualKey: { type: Type.STRING },
              cameraMotion: { type: Type.STRING },
              transition: { type: Type.STRING },
              ambientEffect: { type: Type.STRING },
              sfxCue: { type: Type.STRING },
            },
            required: [
              'sceneNumber',
              'title',
              'narration',
              'captionLines',
              'visualKey',
              'cameraMotion',
              'transition',
              'ambientEffect',
              'sfxCue',
            ],
          },
        },
      },
      required: ['title', 'sourceNote', 'unverifiedNote', 'musicMood', 'scenes'],
    };

    const response = await generateWithRetry(ai, {
      model: GEMINI_MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an authentic Islamic historian and documentary storyteller creating respectful animated stories in Hindi, Urdu, English, and Hinglish. Never invent Quran verses, Hadith, or historical events. Never depict Prophets. Return exact requested scene count with concise 5-second narrations.',
        responseMimeType: 'application/json',
        responseSchema,
      },
    });

    const parsed = parseModelJson<Record<string, unknown>>(response.text);
    let rawScenes: Record<string, unknown>[] = Array.isArray(parsed.scenes)
      ? parsed.scenes
          .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
          .slice(0, sceneCount)
      : [];

    // If a large 20-30 scene request returned fewer scenes than requested, run one focused continuation call
    if (rawScenes.length > 0 && rawScenes.length < sceneCount) {
      const remaining = sceneCount - rawScenes.length;
      const lastScene = rawScenes[rawScenes.length - 1];
      const lastNarration =
        typeof lastScene.narration === 'string' ? lastScene.narration : '';
      try {
        const contRes = await generateWithRetry(ai, {
          model: GEMINI_MODEL_NAME,
          contents: `Continue this authentic Islamic History animated story on "${rawTopic}" in ${langLabel}.
Already generated Scenes 1 to ${rawScenes.length}. The last scene ended with: "${lastNarration}".
Generate EXACTLY ${remaining} continuation scenes numbered ${rawScenes.length + 1} through ${sceneCount} to bring the story to an inspiring, historically authentic conclusion.
Keep each narration 10–15 words (5 seconds each), strictly non-figurative visualKey from the 14 valid keys, zero invented Quran verses/Hadith.
${VISUAL_CATALOG_GUIDE}`,
          config: {
            systemInstruction:
              'Continue the Islamic History documentary story seamlessly with exact scene count and strict authenticity.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                scenes: responseSchema.properties.scenes,
              },
              required: ['scenes'],
            },
          },
        });
        const contParsed = parseModelJson<Record<string, unknown>>(contRes.text);
        if (Array.isArray(contParsed.scenes)) {
          const extra = contParsed.scenes.filter(
            (s): s is Record<string, unknown> => Boolean(s && typeof s === 'object')
          );
          rawScenes = [...rawScenes, ...extra].slice(0, sceneCount);
        }
      } catch (contErr) {
        logGeminiHandlerError('handleShortsStory:continuation', contErr);
      }
    }

    const fallbackDemo = buildDemoAnimatedStory(rawTopic, language, mood, sceneCount);
    const usedVisualsForShort = new Set<VisualKey>();
    let prevVisual: VisualKey | null = null;

    const normalizedScenes = Array.from({ length: sceneCount }, (_, idx) => {
      const candidate = rawScenes[idx] || null;
      const demoScene = fallbackDemo.scenes[idx];

      let visualKey: VisualKey =
        candidate &&
        typeof candidate.visualKey === 'string' &&
        (VALID_VISUAL_KEYS as readonly string[]).includes(candidate.visualKey)
          ? (candidate.visualKey as VisualKey)
          : (demoScene.visualKey as VisualKey);

      // For <= 14 scenes, guarantee every scene has a unique visual; for > 14 scenes, guarantee no consecutive repeats
      if (sceneCount <= VALID_VISUAL_KEYS.length && usedVisualsForShort.has(visualKey)) {
        const nextUnused = VALID_VISUAL_KEYS.find((k) => !usedVisualsForShort.has(k));
        if (nextUnused) visualKey = nextUnused;
      } else if (visualKey === prevVisual) {
        const alt = VALID_VISUAL_KEYS.find((k) => k !== prevVisual);
        if (alt) visualKey = alt;
      }
      usedVisualsForShort.add(visualKey);
      prevVisual = visualKey;

      const cameraMotion =
        candidate &&
        typeof candidate.cameraMotion === 'string' &&
        (VALID_CAMERA_MOTIONS as readonly string[]).includes(candidate.cameraMotion)
          ? candidate.cameraMotion
          : VALID_CAMERA_MOTIONS[idx % VALID_CAMERA_MOTIONS.length];

      const transition =
        candidate &&
        typeof candidate.transition === 'string' &&
        (VALID_TRANSITIONS as readonly string[]).includes(candidate.transition)
          ? candidate.transition
          : VALID_TRANSITIONS[idx % VALID_TRANSITIONS.length];

      const ambientEffect =
        candidate &&
        typeof candidate.ambientEffect === 'string' &&
        (VALID_AMBIENT_EFFECTS as readonly string[]).includes(candidate.ambientEffect)
          ? candidate.ambientEffect
          : VALID_AMBIENT_EFFECTS[idx % VALID_AMBIENT_EFFECTS.length];

      const sfxCue =
        candidate &&
        typeof candidate.sfxCue === 'string' &&
        (VALID_SFX_CUES as readonly string[]).includes(candidate.sfxCue)
          ? candidate.sfxCue
          : VALID_SFX_CUES[idx % VALID_SFX_CUES.length];

      const narration =
        candidate && typeof candidate.narration === 'string' && candidate.narration.trim()
          ? candidate.narration.trim()
          : demoScene.narration;

      const rawLines =
        candidate && Array.isArray(candidate.captionLines)
          ? candidate.captionLines
              .map((l) => String(l || '').trim())
              .filter(Boolean)
              .slice(0, 2)
          : [];

      return {
        sceneNumber: idx + 1,
        durationSec: 5 as const,
        title:
          candidate && typeof candidate.title === 'string' && candidate.title.trim()
            ? candidate.title.trim()
            : demoScene.title,
        narration,
        captionLines: rawLines.length > 0 ? rawLines : demoScene.captionLines,
        visualKey,
        cameraMotion,
        transition,
        ambientEffect,
        sfxCue,
      };
    });

    const normalizedMood =
      typeof parsed.musicMood === 'string' &&
      (VALID_MUSIC_MOODS as readonly string[]).includes(parsed.musicMood)
        ? parsed.musicMood
        : mood;

    return {
      status: 200,
      body: {
        demoMode: false,
        topic: rawTopic,
        language,
        title:
          typeof parsed.title === 'string' && parsed.title.trim()
            ? parsed.title.trim()
            : fallbackDemo.title,
        sceneCount: normalizedScenes.length,
        totalDurationSec: normalizedScenes.length * 5,
        musicMood: normalizedMood,
        sourceNote:
          typeof parsed.sourceNote === 'string' && parsed.sourceNote.trim()
            ? parsed.sourceNote.trim()
            : fallbackDemo.sourceNote,
        unverifiedNote:
          typeof parsed.unverifiedNote === 'string' && parsed.unverifiedNote.trim()
            ? parsed.unverifiedNote.trim()
            : fallbackDemo.unverifiedNote,
        scenes: normalizedScenes,
      },
    };
  } catch (err) {
    logGeminiHandlerError('handleShortsStory', err);
    const formatted = formatGeminiError(err);
    return { status: formatted.status, body: { error: formatted.message } };
  }
}

export async function handleShortsVoice(payload: unknown): Promise<HandlerResult> {
  try {
    const body = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
    const rawScenes = Array.isArray(body.scenes) ? body.scenes : [];
    const language: OutputLangCode =
      body.language === 'hi' || body.language === 'ur' || body.language === 'hinglish'
        ? body.language
        : 'en';

    // Process up to 4 scenes per batch call so 20-30 scene stories stream cleanly without serverless timeouts
    const scenes = rawScenes
      .slice(0, 4)
      .map((item, idx) => {
        const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          sceneNumber: typeof obj.sceneNumber === 'number' ? obj.sceneNumber : idx + 1,
          narration: typeof obj.narration === 'string' ? obj.narration.trim().slice(0, 320) : '',
        };
      })
      .filter((s) => s.narration.length > 0);

    if (scenes.length === 0) {
      return {
        status: 400,
        body: { error: 'At least one scene narration is required to generate voice audio.' },
      };
    }

    const ttsAi = getGeminiTtsClient();
    if (!ttsAi) {
      return {
        status: 200,
        body: {
          voiceMode: 'demo',
          language,
          demoNotice:
            'Demo Voice Mode: Server GEMINI_API_KEY is not configured. Playing synchronized device voice narration (if supported) + synthesized ambient soundtrack.',
          clips: [],
        },
      };
    }

    const styleByLang: Record<OutputLangCode, string> = {
      hi: 'Calm, respectful, warm Indian Hindi documentary narrator with clear pronunciation, paced cleanly to finish within 4.5 seconds.',
      ur: 'Dignified, warm, articulate Urdu historical documentary narrator with refined Talaffuz, paced cleanly to finish within 4.5 seconds.',
      hinglish:
        'Warm, clear, respectful Hinglish documentary narrator, paced cleanly to finish within 4.5 seconds.',
      en: 'Calm, dignified, cinematic historical documentary narrator, paced cleanly to finish within 4.5 seconds.',
    };

    const voiceNameByLang: Record<OutputLangCode, string> = {
      hi: 'Charon',
      ur: 'Charon',
      hinglish: 'Kore',
      en: 'Charon',
    };

    const clipPromises = scenes.map(async (scene) => {
      try {
        const response = await ttsAi.models.generateContent({
          model: GEMINI_TTS_MODEL_NAME,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: scene.narration,
                  speechMetadata: {
                    style: styleByLang[language],
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: voiceNameByLang[language],
                },
              },
            },
          },
        });

        const base64Audio =
          response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
          return {
            sceneNumber: scene.sceneNumber,
            mimeType: 'audio/wav',
            audioBase64: base64Audio,
          };
        }
        return null;
      } catch (clipErr) {
        console.warn(`TTS generation failed for scene ${scene.sceneNumber}:`, clipErr);
        return null;
      }
    });

    const resolved = (await Promise.all(clipPromises)).filter(
      (c): c is { sceneNumber: number; mimeType: string; audioBase64: string } => c !== null
    );

    if (resolved.length === 0) {
      return {
        status: 200,
        body: {
          voiceMode: 'demo',
          language,
          demoNotice:
            'Demo Voice Mode: AI voice narration is temporarily unavailable right now. Playing synchronized device narration + synthesized soundtrack.',
          clips: [],
        },
      };
    }

    return {
      status: 200,
      body: {
        voiceMode: 'ai_tts',
        language,
        clips: resolved,
      },
    };
  } catch (err) {
    console.warn('handleShortsVoice fallback to demo:', err);
    return {
      status: 200,
      body: {
        voiceMode: 'demo',
        demoNotice:
          'Demo Voice Mode: Could not reach AI voice synthesis. Playing synchronized device voice + soundtrack.',
        clips: [],
      },
    };
  }
}
