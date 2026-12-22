import React, { useState } from 'react';
import type { Product } from '../types/commerce';

interface ProductVisualProps {
  name: string;
  imageUrl?: string;
  svgKey?: Product['svgKey'];
  className?: string;
  imgClassName?: string;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  name,
  imageUrl,
  svgKey,
  className = '',
  imgClassName = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (imageUrl && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[#F1F2F4] ${className}`}>
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.02] ${imgClassName}`}
        />
      </div>
    );
  }

  return (
    <div className={`relative flex items-center justify-center overflow-hidden bg-[#F1F2F4] ${className}`}>
      <StudioIllustration svgKey={svgKey} label={name} />
    </div>
  );
};

const StudioIllustration: React.FC<{ svgKey?: Product['svgKey']; label: string }> = ({ svgKey, label }) => {
  switch (svgKey) {
    case 'grinder':
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" role="img" aria-label={label}>
          <rect width="320" height="240" fill="#ECEEF1" />
          <rect x="64" y="196" width="192" height="10" rx="2" fill="#D1D5DB" />
          <ellipse cx="160" cy="196" rx="68" ry="8" fill="#111827" fillOpacity="0.12" />
          {/* Hopper */}
          <path d="M126 52 H194 L182 88 H138 Z" fill="#1F2937" />
          <rect x="122" y="46" width="76" height="8" rx="2" fill="#374151" />
          {/* Body cylinder */}
          <rect x="128" y="88" width="64" height="82" rx="4" fill="#18181B" />
          <rect x="132" y="96" width="56" height="12" rx="2" fill="#3F3F46" />
          <circle cx="160" cy="102" r="2.5" fill="#9CA3AF" />
          {/* Chute */}
          <path d="M148 134 L132 162 H146 L160 138 Z" fill="#9CA3AF" />
          {/* Dosing cup */}
          <rect x="120" y="164" width="32" height="28" rx="3" fill="#27272A" />
          <rect x="120" y="164" width="32" height="4" rx="1" fill="#52525B" />
          {/* Base plate */}
          <rect x="110" y="186" width="100" height="10" rx="2" fill="#27272A" />
          <circle cx="192" cy="191" r="2" fill="#D4D4D8" />
        </svg>
      );

    case 'tumbler':
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" role="img" aria-label={label}>
          <rect width="320" height="240" fill="#ECEEF1" />
          <rect x="64" y="196" width="192" height="10" rx="2" fill="#D1D5DB" />
          <ellipse cx="136" cy="194" rx="34" ry="6" fill="#111827" fillOpacity="0.12" />
          <ellipse cx="192" cy="194" rx="30" ry="6" fill="#111827" fillOpacity="0.1" />
          {/* Chalk tumbler */}
          <rect x="108" y="84" width="56" height="110" rx="8" fill="#F9FAFB" stroke="#D1D5DB" strokeWidth="1.5" />
          <rect x="108" y="72" width="56" height="16" rx="4" fill="#374151" />
          <line x1="108" y1="88" x2="164" y2="88" stroke="#D1D5DB" strokeWidth="1" />
          {/* Cobalt glaze tumbler */}
          <rect x="166" y="102" width="52" height="92" rx="8" fill="#1D4ED8" />
          <rect x="166" y="92" width="52" height="14" rx="4" fill="#1E293B" />
          <rect x="174" y="114" width="8" height="66" rx="4" fill="#FFFFFF" fillOpacity="0.18" />
        </svg>
      );

    case 'charger':
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" role="img" aria-label={label}>
          <rect width="320" height="240" fill="#ECEEF1" />
          <rect x="60" y="192" width="200" height="12" rx="2" fill="#D1D5DB" />
          <ellipse cx="160" cy="188" rx="82" ry="8" fill="#111827" fillOpacity="0.12" />
          {/* GaN block */}
          <rect x="86" y="104" width="148" height="78" rx="10" fill="#27272A" />
          <rect x="86" y="104" width="148" height="18" rx="8" fill="#3F3F46" />
          {/* Brushed aluminum rim */}
          <rect x="98" y="132" width="124" height="36" rx="5" fill="#18181B" stroke="#52525B" strokeWidth="1.2" />
          {/* 3x USB-C + 1x USB-A */}
          <rect x="114" y="147" width="16" height="6" rx="3" fill="#9CA3AF" />
          <rect x="140" y="147" width="16" height="6" rx="3" fill="#9CA3AF" />
          <rect x="166" y="147" width="16" height="6" rx="3" fill="#9CA3AF" />
          <rect x="192" y="146" width="18" height="8" rx="2" fill="#1D4ED8" />
          <circle cx="218" cy="113" r="2.2" fill="#D1D5DB" />
          {/* Cord */}
          <path d="M86 168 H68 Q56 168 56 154 V120" fill="none" stroke="#52525B" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'deskmat':
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" role="img" aria-label={label}>
          <rect width="320" height="240" fill="#ECEEF1" />
          {/* Isometric cork + felt layers */}
          <polygon points="48,142 160,96 272,142 160,188" fill="#B48A64" />
          <polygon points="48,136 160,90 272,136 160,182" fill="#64748B" />
          <polygon points="48,136 160,182 160,188 48,142" fill="#926A46" />
          <polygon points="272,136 160,182 160,188 272,142" fill="#7D5838" />
          {/* Subtle weave texture lines */}
          <line x1="88" y1="126" x2="198" y2="168" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1" />
          <line x1="118" y1="112" x2="228" y2="154" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1" />
          {/* Rolled secondary corner swatch */}
          <rect x="208" y="64" width="54" height="32" rx="16" fill="#334155" />
          <circle cx="250" cy="80" r="10" fill="#94A3B8" />
          <circle cx="250" cy="80" r="5" fill="#B48A64" />
        </svg>
      );

    case 'cablekit':
    default:
      return (
        <svg viewBox="0 0 320 240" className="h-full w-full" role="img" aria-label={label}>
          <rect width="320" height="240" fill="#ECEEF1" />
          <rect x="56" y="192" width="208" height="10" rx="2" fill="#D1D5DB" />
          {/* Folio base */}
          <rect x="78" y="66" width="164" height="114" rx="14" fill="#334155" />
          <rect x="92" y="80" width="136" height="86" rx="8" fill="#1E293B" />
          {/* Coiled braided USB4 cable */}
          <path d="M114 124 C114 96, 162 96, 162 124 C162 152, 114 152, 114 124 Z" fill="none" stroke="#94A3B8" strokeWidth="6" />
          <path d="M124 124 C124 106, 152 106, 152 124 C152 142, 124 142, 124 124 Z" fill="none" stroke="#1D4ED8" strokeWidth="5" />
          {/* Connectors */}
          <rect x="182" y="96" width="32" height="12" rx="3" fill="#CBD5E1" />
          <rect x="190" y="108" width="16" height="44" rx="4" fill="#1D4ED8" />
          <rect x="182" y="152" width="32" height="8" rx="2" fill="#CBD5E1" />
        </svg>
      );
  }
};
