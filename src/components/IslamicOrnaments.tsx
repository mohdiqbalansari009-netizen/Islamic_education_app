import React, { useState } from 'react';

export const GeometricDivider: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div
    className={`flex items-center justify-center gap-4 my-6 ${className}`}
    aria-hidden="true"
  >
    <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#D4AF37]/30 to-[#D4AF37]/40" />
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      className="text-[#D4AF37] shrink-0"
    >
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        transform="rotate(45 12 12)"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    </svg>
    <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#D4AF37]/30 to-[#D4AF37]/40" />
  </div>
);

export const BrandEmblem: React.FC<{ size?: number; className?: string }> = ({
  size = 28,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <rect
      x="9"
      y="9"
      width="22"
      height="22"
      rx="2"
      stroke="#D4AF37"
      strokeWidth="1.5"
    />
    <rect
      x="9"
      y="9"
      width="22"
      height="22"
      rx="2"
      transform="rotate(45 20 20)"
      stroke="#D4AF37"
      strokeWidth="1.5"
    />
    <path
      d="M22.5 14.5a6 6 0 1 0 0 11 4.6 4.6 0 1 1 0-11z"
      fill="#D4AF37"
    />
  </svg>
);

export const BismillahCalligraphy: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <p
    lang="ar"
    dir="rtl"
    className={`font-arabic text-xl sm:text-2xl text-[#E8CC75] tracking-normal select-none ${className}`}
  >
    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
  </p>
);

interface MediaFrameProps {
  src?: string;
  alt: string;
  aspectClass?: string;
  className?: string;
  children?: React.ReactNode;
}

export const MediaFrame: React.FC<MediaFrameProps> = ({
  src,
  alt,
  aspectClass = 'aspect-[16/9]',
  className = '',
  children,
}) => {
  const [errored, setErrored] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-[#08241D] islamic-geo-pattern ${aspectClass} ${className}`}
    >
      {src && !errored ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setErrored(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#0A2C23] via-[#061F19] to-[#041410]">
          <BrandEmblem size={44} className="mb-3 opacity-80" />
          <p className="font-arabic text-lg text-[#E8CC75]/80">
            التاريخ الإسلامي
          </p>
        </div>
      )}
      {children}
    </div>
  );
};
