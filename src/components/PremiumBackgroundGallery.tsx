import React, { useRef, useState } from 'react';
import {
  Check,
  Film,
  Image as ImageIcon,
  Layers,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ANIMATED_VISUAL_LIST,
  GOLDEN_LIGHT_PRESETS,
  ISLAMIC_GALLERY_CATEGORIES,
} from '../data/animatedShortsCatalog';
import {
  AnimatedVisualKey,
  GoldenLightPreset,
  IslamicGalleryCategory,
  UILanguage,
  UserUploadedMedia,
} from '../types';

interface PremiumBackgroundGalleryProps {
  uiLang: UILanguage;
  hasStory: boolean;
  activeVisualKey?: AnimatedVisualKey;
  activeCustomMediaId?: string;
  currentSceneNumber: number;
  goldenLightPreset: GoldenLightPreset;
  onChangeGoldenLight: (preset: GoldenLightPreset) => void;
  userUploads: UserUploadedMedia[];
  onUploadFiles: (files: FileList) => void;
  onRemoveUpload: (id: string) => void;
  onApplyCatalogToCurrent: (key: AnimatedVisualKey) => void;
  onApplyCatalogToAll: (key: AnimatedVisualKey) => void;
  onApplyCustomToCurrent: (media: UserUploadedMedia) => void;
  onApplyCustomToAll: (media: UserUploadedMedia) => void;
  onAutoSacredRotation: () => void;
}

export const PremiumBackgroundGallery: React.FC<PremiumBackgroundGalleryProps> = ({
  uiLang,
  hasStory,
  activeVisualKey,
  activeCustomMediaId,
  currentSceneNumber,
  goldenLightPreset,
  onChangeGoldenLight,
  userUploads,
  onUploadFiles,
  onRemoveUpload,
  onApplyCatalogToCurrent,
  onApplyCatalogToAll,
  onApplyCustomToCurrent,
  onApplyCustomToAll,
  onAutoSacredRotation,
}) => {
  const [category, setCategory] = useState<IslamicGalleryCategory>('all');
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const flashApplied = (id: string) => {
    setAppliedNotice(id);
    window.setTimeout(() => {
      setAppliedNotice((curr) => (curr === id ? null : curr));
    }, 1600);
  };

  const filteredCatalog = ANIMATED_VISUAL_LIST.filter((item) => {
    if (category === 'uploads') return false;
    if (category === 'all') return true;
    if (category === 'videos') return item.mediaType === 'video';
    if (category === 'makkah') {
      return (
        item.category === 'makkah' ||
        item.key === 'makkah_kaaba_video' ||
        item.key === 'makkah_sunrise_video'
      );
    }
    if (category === 'madinah') {
      return (
        item.category === 'madinah' ||
        item.key === 'madinah_nabawi_video' ||
        item.key === 'green_dome_video'
      );
    }
    if (category === 'aqsa') {
      return item.category === 'aqsa' || item.key === 'masjid_aqsa_video';
    }
    if (category === 'ramadan') {
      return item.category === 'ramadan' || item.key === 'quran_sunbeams_video';
    }
    if (category === 'nature') {
      return item.category === 'nature' || item.key === 'rain_courtyard_video';
    }
    if (category === 'architecture') {
      return item.category === 'architecture' || item.key === 'ancient_city_video';
    }
    return item.category === category;
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUploadFiles(e.target.files);
      setCategory('uploads');
      e.target.value = '';
    }
  };

  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-[#F5F5F5] p-4 sm:p-6 space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#666666]">
            <span className="font-semibold text-[#16834A]">
              {uiLang === 'hi'
                ? 'प्रीमियम सिनेमा इस्लामिक विज़ुअल लाइब्रेरी'
                : 'Premium Cinematic Islamic Visual Library'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              {ANIMATED_VISUAL_LIST.length + userUploads.length}{' '}
              {uiLang === 'hi'
                ? 'वास्तविक 4K फ़ोटो व 1080p क्लिप्स'
                : 'Real 4K DSLR Photos & 1080p Clips'}
            </span>
          </div>
          <h4 className="mt-1 font-display text-base sm:text-lg font-bold text-[#111111]">
            {uiLang === 'hi'
              ? 'वास्तविक मक्का, मदीना, ग्रीन डोम, अल-अक़्सा, क़ुरआन शरीफ़ व ऐतिहासिक मस्जिदें'
              : 'Real Photography: Makkah, Madinah, Green Dome, Al-Aqsa, Holy Quran & Historic Mosques'}
          </h4>
        </div>

        {/* Upload From Gallery + Auto Sacred Rotation */}
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#D62828] px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-[#B91C1C] whitespace-nowrap cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>
              {uiLang === 'hi'
                ? 'गैलरी से फ़ोटो / वीडियो अपलोड'
                : 'Upload Photo / Video'}
            </span>
          </button>

          {hasStory && (
            <button
              type="button"
              onClick={() => {
                onAutoSacredRotation();
                flashApplied('auto_sacred');
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#16834A]/40 bg-[#FFFFFF] shadow-xs px-3.5 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#16834A] hover:text-[#16834A] whitespace-nowrap cursor-pointer"
            >
              {appliedNotice === 'auto_sacred' ? (
                <Check className="h-3.5 w-3.5 text-[#16834A]" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-[#16834A]" />
              )}
              <span>
                {uiLang === 'hi'
                  ? 'ऑटो मक्का-मदीना मिक्स लगाएँ'
                  : 'Auto Sacred Mix'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Golden Light Effect Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-3.5 py-2.5">
        <span className="text-xs font-semibold text-[#16834A] whitespace-nowrap">
          {uiLang === 'hi' ? 'गोल्डन लाइट इफ़ेक्ट:' : 'Golden Light Effect:'}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {GOLDEN_LIGHT_PRESETS.map((preset) => {
            const active = goldenLightPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangeGoldenLight(preset.id)}
                className={`min-h-[34px] rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                    : 'border-[#E5E7EB] bg-[#F5F5F5] text-[#666666] hover:text-[#111111]'
                }`}
              >
                {preset.label[uiLang]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {ISLAMIC_GALLERY_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          const uploadSuffix =
            cat.id === 'uploads' && userUploads.length > 0 ? ` (${userUploads.length})` : '';
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`min-h-[38px] rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'border-[#16834A] bg-[#ECFDF3] text-[#16834A]'
                  : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs text-[#666666] hover:border-[#16834A]/35 hover:text-[#111111]'
              }`}
            >
              {cat.label[uiLang]}
              {uploadSuffix}
            </button>
          );
        })}
      </div>

      {/* User Uploaded Photos & Videos Section (shown in 'uploads' or 'all' when non-empty) */}
      {(category === 'uploads' || (category === 'all' && userUploads.length > 0)) && (
        <div className="space-y-3">
          {category === 'uploads' && userUploads.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E5E7EB] bg-[#FFFFFF] shadow-xs px-6 py-10 text-center">
              <Upload className="h-7 w-7 text-[#16834A]" />
              <p className="mt-3 text-sm font-semibold text-[#111111]">
                {uiLang === 'hi'
                  ? 'अपनी गैलरी से फ़ोटो या HD वीडियो जोड़ें'
                  : 'Upload Photos or Videos from Your Device Gallery'}
              </p>
              <p className="mt-1 max-w-md text-xs text-[#666666]">
                {uiLang === 'hi'
                  ? 'JPG, PNG, WEBP फ़ोटो या MP4/WebM वीडियो चुनें — ये सीधे एनिमेटेड कोट्स व कैप्शन के बैकग्राउंड में चलेंगे और MP4 में एक्सपोर्ट होंगे।'
                  : 'Select JPG, PNG, WEBP photos or MP4/WebM videos — they animate directly behind your golden quotes/captions and export into final HD MP4.'}
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#16834A] px-5 text-xs font-bold text-white hover:bg-[#147040] cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                <span>{uiLang === 'hi' ? 'फ़ोटो / वीडियो चुनें' : 'Choose Photo or Video'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {userUploads.map((item) => {
                const isSelected = activeCustomMediaId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`overflow-hidden rounded-xl border transition-colors ${
                      isSelected
                        ? 'border-[#16834A] bg-[#ECFDF3]'
                        : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs'
                    }`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-black">
                      {item.mediaType === 'video' ? (
                        <video
                          src={item.src}
                          muted
                          loop
                          autoPlay
                          playsInline
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <img
                          src={item.src}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-2.5 flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] font-semibold text-white">
                          {item.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveUpload(item.id)}
                          aria-label="Remove uploaded media"
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-black/70 text-rose-300 hover:bg-[#FEF2F2] hover:text-rose-200 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1.5 p-2.5">
                      <span className="text-[11px] font-mono-num text-[#666666]">
                        {item.resolutionBadge || (item.mediaType === 'video' ? 'MY VIDEO' : 'MY PHOTO')}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onApplyCustomToCurrent(item);
                            flashApplied(`${item.id}_cur`);
                          }}
                          className="min-h-[32px] rounded-lg border border-[#16834A]/35 bg-[#ECFDF3] px-2.5 text-[11px] font-semibold text-[#16834A] hover:border-[#16834A] whitespace-nowrap cursor-pointer"
                        >
                          {appliedNotice === `${item.id}_cur`
                            ? uiLang === 'hi'
                              ? 'लगा दिया'
                              : 'Applied'
                            : hasStory
                              ? uiLang === 'hi'
                                ? `सीन ${currentSceneNumber}`
                                : `Slide ${currentSceneNumber}`
                              : uiLang === 'hi'
                                ? 'चुनें'
                                : 'Use'}
                        </button>
                        {hasStory && (
                          <button
                            type="button"
                            onClick={() => {
                              onApplyCustomToAll(item);
                              flashApplied(`${item.id}_all`);
                            }}
                            className="min-h-[32px] rounded-lg bg-[#16834A] px-2.5 text-[11px] font-semibold text-white hover:bg-[#147040] whitespace-nowrap cursor-pointer"
                          >
                            {appliedNotice === `${item.id}_all`
                              ? uiLang === 'hi'
                                ? 'सभी पर लगा'
                                : 'All Set'
                              : uiLang === 'hi'
                                ? 'सभी सीन'
                                : 'All'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Curated 24 HD/4K Sacred Images & Makkah/Madinah Cinematic MP4 Videos */}
      {category !== 'uploads' && (
        <div className="grid max-h-[460px] grid-cols-1 gap-3 overflow-y-auto pe-1 sm:grid-cols-2 lg:grid-cols-4">
          {filteredCatalog.map((item) => {
            const isSelected = !activeCustomMediaId && activeVisualKey === item.key;
            return (
              <div
                key={item.key}
                className={`group flex flex-col justify-between overflow-hidden rounded-xl border transition-colors ${
                  isSelected
                    ? 'border-[#16834A] bg-[#ECFDF3]'
                    : 'border-[#E5E7EB] bg-[#FFFFFF] shadow-xs hover:border-[#16834A]/35'
                }`}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-black">
                  {item.mediaType === 'video' ? (
                    <video
                      src={item.src}
                      poster={item.posterSrc}
                      crossOrigin="anonymous"
                      muted
                      loop
                      autoPlay
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={item.src}
                      alt={item.label[uiLang]}
                      crossOrigin="anonymous"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                  <div className="pointer-events-none absolute bottom-2 inset-x-2.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="truncate font-semibold text-white">
                      {item.label[uiLang]}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono-num text-[10px] font-semibold text-white">
                      {item.mediaType === 'video' ? (
                        <Film className="h-3 w-3" />
                      ) : (
                        <ImageIcon className="h-3 w-3" />
                      )}
                      {item.resolutionLabel}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1.5 p-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onApplyCatalogToCurrent(item.key);
                      flashApplied(`${item.key}_cur`);
                    }}
                    className="flex-1 min-h-[34px] rounded-lg border border-[#16834A]/35 bg-[#F5F5F5] px-2.5 text-[11px] font-semibold text-[#16834A] transition-colors hover:border-[#16834A] hover:bg-[#ECFDF3] whitespace-nowrap cursor-pointer"
                  >
                    {appliedNotice === `${item.key}_cur`
                      ? uiLang === 'hi'
                        ? 'लग गया'
                        : 'Applied'
                      : hasStory
                        ? uiLang === 'hi'
                          ? `स्लाइड ${currentSceneNumber} पर`
                          : `Slide ${currentSceneNumber}`
                        : uiLang === 'hi'
                          ? 'बैकग्राउंड चुनें'
                          : 'Select'}
                  </button>

                  {hasStory && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyCatalogToAll(item.key);
                        flashApplied(`${item.key}_all`);
                      }}
                      title={uiLang === 'hi' ? 'सभी सीन पर लगाएँ' : 'Apply to all scenes'}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#16834A] px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#147040] whitespace-nowrap cursor-pointer"
                    >
                      <Layers className="h-3 w-3" />
                      <span>
                        {appliedNotice === `${item.key}_all`
                          ? uiLang === 'hi'
                            ? 'सभी पर'
                            : 'All Set'
                          : uiLang === 'hi'
                            ? 'सभी'
                            : 'All'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
