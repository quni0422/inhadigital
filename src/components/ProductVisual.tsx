import React, { useState } from 'react';
import { BookOpen, Calculator, Award, Package } from 'lucide-react';

interface ProductVisualProps {
  imageUrl?: string;
  title: string;
  category?: string;
  className?: string;
  compact?: boolean;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  imageUrl,
  title,
  category,
  className = '',
  compact = false,
}) => {
  const [imgError, setImgError] = useState(false);

  const isRealImage =
    Boolean(imageUrl) &&
    !imageUrl!.startsWith('seed:') &&
    !imgError;

  if (isRealImage) {
    return (
      <img
        src={imageUrl}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`object-cover w-full h-full ${className}`}
      />
    );
  }

  // Crisp domain-authentic studio vector artwork for seeded items or fallback
  if (imageUrl === 'seed:calculator') {
    return (
      <div className={`w-full h-full bg-gradient-to-br from-[#F0F2F8] via-[#E8ECF5] to-[#DFE5F2] flex items-center justify-center relative overflow-hidden ${className}`}>
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_30%_25%,#ffffff_0%,transparent_60%)]" />
        <svg viewBox="0 0 180 140" className={compact ? 'w-10 h-10' : 'w-40 h-32 drop-shadow-md'} aria-hidden="true">
          <rect x="44" y="12" width="92" height="116" rx="12" fill="#1E293B" />
          <rect x="48" y="16" width="84" height="108" rx="9" fill="#334155" />
          <rect x="56" y="24" width="68" height="26" rx="4" fill="#CBD5E1" />
          <text x="118" y="42" textAnchor="end" fontSize="11" fontWeight="700" fill="#0F172A" fontFamily="monospace">
            sin(45°)
          </text>
          <text x="60" y="34" fontSize="7" fontWeight="600" fill="#475569">
            CASIO fx-570EX
          </text>
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={56 + col * 18}
                y={60 + row * 14}
                width="13"
                height="9"
                rx="2.5"
                fill={row === 3 && col === 3 ? '#4F46E5' : row === 0 && col === 3 ? '#F97316' : '#E2E8F0'}
              />
            ))
          )}
        </svg>
      </div>
    );
  }

  if (imageUrl === 'seed:javabook') {
    return (
      <div className={`w-full h-full bg-gradient-to-br from-[#EEF2FF] via-[#E4E9FF] to-[#D8E0FE] flex items-center justify-center relative overflow-hidden ${className}`}>
        <svg viewBox="0 0 180 140" className={compact ? 'w-10 h-10' : 'w-44 h-36 drop-shadow-md'} aria-hidden="true">
          <rect x="44" y="18" width="92" height="104" rx="8" fill="#4338CA" />
          <rect x="52" y="18" width="84" height="104" rx="7" fill="#FFFFFF" stroke="#C7D2FE" strokeWidth="2" />
          <rect x="52" y="18" width="12" height="104" fill="#4F46E5" />
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <circle key={idx} cx="52" cy={30 + idx * 16} r="3" fill="#94A3B8" />
          ))}
          <rect x="74" y="34" width="50" height="10" rx="3" fill="#EEF2FF" />
          <text x="99" y="59" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1E1B4B">
            JAVA의 정석
          </text>
          <text x="99" y="73" textAnchor="middle" fontSize="7.5" fontWeight="600" fill="#4F46E5">
            컴정 1학년 전공필수
          </text>
          <rect x="76" y="84" width="46" height="22" rx="4" fill="#F8FAFC" stroke="#E2E8F0" />
          <text x="99" y="98" textAnchor="middle" fontSize="7" fontFamily="monospace" fill="#334155">
            public class
          </text>
        </svg>
      </div>
    );
  }

  if (imageUrl === 'seed:toeic') {
    return (
      <div className={`w-full h-full bg-gradient-to-br from-[#F1F5F9] via-[#E9EEF5] to-[#DDE5F0] flex items-center justify-center relative overflow-hidden ${className}`}>
        <svg viewBox="0 0 180 140" className={compact ? 'w-10 h-10' : 'w-44 h-36 drop-shadow-md'} aria-hidden="true">
          <rect x="34" y="24" width="64" height="92" rx="6" fill="#1D4ED8" />
          <rect x="38" y="28" width="56" height="84" rx="4" fill="#2563EB" />
          <text x="66" y="54" textAnchor="middle" fontSize="10" fontWeight="800" fill="#FFFFFF">
            TOEIC
          </text>
          <text x="66" y="69" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FDE047">
            RC 1000
          </text>
          <rect x="82" y="20" width="64" height="92" rx="6" fill="#0F172A" />
          <rect x="86" y="24" width="56" height="84" rx="4" fill="#1E293B" />
          <text x="114" y="50" textAnchor="middle" fontSize="10" fontWeight="800" fill="#FFFFFF">
            TOEIC
          </text>
          <text x="114" y="65" textAnchor="middle" fontSize="11" fontWeight="800" fill="#38BDF8">
            LC 1000
          </text>
          <rect x="96" y="78" width="36" height="14" rx="7" fill="#FFFFFF" fillOpacity="0.16" />
          <text x="114" y="88" textAnchor="middle" fontSize="6.5" fontWeight="600" fill="#E2E8F0">
            필기 없음
          </text>
        </svg>
      </div>
    );
  }

  if (imageUrl === 'seed:wingbadge') {
    return (
      <div className={`w-full h-full bg-gradient-to-br from-[#EEF2FF] via-[#E0E7FF] to-[#DBEAFE] flex items-center justify-center relative overflow-hidden ${className}`}>
        <svg viewBox="0 0 180 140" className={compact ? 'w-10 h-10' : 'w-40 h-32 drop-shadow-sm'} aria-hidden="true">
          <rect x="36" y="34" width="108" height="72" rx="12" fill="#1E293B" />
          <rect x="42" y="40" width="96" height="60" rx="8" fill="#0F172A" />
          <path d="M52 70 L78 62 L85 70 L78 76 Z" fill="#FBBF24" />
          <path d="M128 70 L102 62 L95 70 L102 76 Z" fill="#FBBF24" />
          <circle cx="90" cy="70" r="11" fill="#F59E0B" stroke="#FDE68A" strokeWidth="2" />
          <text x="90" y="73" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#1E293B">
            INHA
          </text>
        </svg>
      </div>
    );
  }

  // Generic crisp fallback container
  const FallbackIcon =
    category?.includes('서적') ? BookOpen : category?.includes('계산기') ? Calculator : category?.includes('뱃지') ? Award : Package;

  return (
    <div className={`w-full h-full bg-gradient-to-br from-slate-100 to-indigo-50 flex flex-col items-center justify-center text-slate-400 p-2 ${className}`}>
      <FallbackIcon className={compact ? 'w-5 h-5 text-indigo-500' : 'w-10 h-10 text-indigo-400 mb-1.5'} />
      {!compact && <span className="text-xs font-medium text-slate-500 truncate max-w-[85%]">{title}</span>}
    </div>
  );
};
