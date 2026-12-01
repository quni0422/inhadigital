import React, { useMemo, useState } from 'react';
import { MapPin, ShieldCheck, ChevronRight } from 'lucide-react';
import { CAMPUS_ZONES } from '../data/seedData';
import { formatKrw } from '../lib/supabase';
import { Listing } from '../types/market';
import { ProductVisual } from './ProductVisual';

interface CampusMapScreenProps {
  listings: Listing[];
  onSelectListing: (listing: Listing) => void;
}

export const CampusMapScreen: React.FC<CampusMapScreenProps> = ({
  listings,
  onSelectListing,
}) => {
  const [selectedZoneId, setSelectedZoneId] = useState<string>('7호관 중심');

  const selectedZone = useMemo(
    () => CAMPUS_ZONES.find((z) => z.id === selectedZoneId) || CAMPUS_ZONES[0],
    [selectedZoneId]
  );

  const zoneListings = useMemo(() => {
    const keyword = selectedZoneId.replace(' 중심', '');
    const matched = listings.filter(
      (l) => l.campus_zone.includes(keyword) || l.description.includes(keyword)
    );
    return matched.length > 0 ? matched : listings.slice(0, 2);
  }, [listings, selectedZoneId]);

  return (
    <div className="min-h-dvh bg-[#F6F7FB] pb-24">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <h1 className="text-[17px] font-bold text-slate-900">인하공전 캠퍼스 안심존 지도</h1>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5]">
            <ShieldCheck className="w-4 h-4" />
            CCTV Safe Zone
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-4 space-y-4">
        {/* Interactive Campus Map Canvas */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xs p-4">
          <div className="relative w-full h-72 rounded-2xl bg-[#EEF2FA] overflow-hidden border border-slate-200/70">
            {/* Campus walkways & grid */}
            <svg viewBox="0 0 400 240" className="w-full h-full" aria-hidden="true">
              <rect width="400" height="240" fill="#EDF1F9" />
              <path d="M 40 120 Q 190 95 360 135" stroke="#FFFFFF" strokeWidth="16" fill="none" />
              <path d="M 185 20 L 175 220" stroke="#FFFFFF" strokeWidth="14" fill="none" />
              {/* Campus buildings */}
              <rect x="78" y="54" width="64" height="36" rx="8" fill="#DCE4F5" />
              <text x="110" y="76" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
                2호관
              </text>
              <rect x="178" y="82" width="76" height="44" rx="10" fill="#D5DDF5" />
              <text x="216" y="108" textAnchor="middle" fontSize="11" fontWeight="700" fill="#312E81">
                7호관 종합관
              </text>
              <rect x="148" y="150" width="66" height="34" rx="8" fill="#D1FAE5" />
              <text x="181" y="171" textAnchor="middle" fontSize="10" fontWeight="700" fill="#065F46">
                도서관 잔디
              </text>
              <rect x="255" y="132" width="68" height="36" rx="8" fill="#DCE4F5" />
              <text x="289" y="154" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">
                학생회관
              </text>
              <rect x="295" y="34" width="72" height="30" rx="8" fill="#FEE2E2" />
              <text x="331" y="53" textAnchor="middle" fontSize="10" fontWeight="700" fill="#991B1B">
                인하후문
              </text>
            </svg>

            {/* Interactive Zone Pins */}
            {CAMPUS_ZONES.map((zone) => {
              const active = zone.id === selectedZoneId;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => setSelectedZoneId(zone.id)}
                  style={{ left: `${zone.x}%`, top: `${zone.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-full flex items-center gap-1 text-[11px] font-bold shadow-md transition-transform cursor-pointer ${
                    active
                      ? 'bg-[#4F46E5] text-white scale-110 z-20 ring-4 ring-indigo-500/20'
                      : 'bg-white text-slate-700 hover:bg-indigo-50 z-10'
                  }`}
                >
                  <MapPin className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-[#4F46E5]'}`} />
                  <span className="whitespace-nowrap">{zone.id}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-3.5 flex items-start justify-between gap-3 bg-indigo-50/70 rounded-2xl p-3.5">
            <div>
              <p className="text-[14px] font-bold text-slate-900 mb-0.5">{selectedZone.shortName}</p>
              <p className="text-[12px] text-slate-600">{selectedZone.description}</p>
            </div>
            <span className="text-xs font-bold text-[#4F46E5] whitespace-nowrap shrink-0 tabular-nums">
              거래 가능 {zoneListings.length}건
            </span>
          </div>
        </div>

        {/* Listings in Selected Zone */}
        <div>
          <h2 className="text-[15px] font-bold text-slate-900 mb-3 px-1">
            {selectedZone.shortName} 근처 직거래 물품
          </h2>
          <div className="space-y-3">
            {zoneListings.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectListing(item)}
                className="w-full bg-white rounded-2xl p-3 border border-slate-100 shadow-xs flex items-center gap-3.5 text-left hover:border-indigo-200 transition-colors cursor-pointer"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                  <ProductVisual imageUrl={item.image_url} title={item.title} category={item.category} compact />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-bold text-slate-900 truncate mb-0.5">{item.title}</p>
                  <p className="text-[12px] text-slate-500 mb-1.5">
                    {item.campus_zone} · {item.seller_name}
                  </p>
                  <p className="text-[15px] font-extrabold text-[#4F46E5] tabular-nums">
                    {formatKrw(item.price_krw)}
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};
