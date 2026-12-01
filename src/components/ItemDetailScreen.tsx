import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronLeft,
  Heart,
  Lock,
  MapPin,
  MoreVertical,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatKrw, formatRelativeTime } from '../lib/supabase';
import { Listing } from '../types/market';
import { ProductVisual } from './ProductVisual';

interface ItemDetailScreenProps {
  listing: Listing;
  isLiked: boolean;
  onBack: () => void;
  onToggleLike: (listingId: string) => void;
  onOpenChat: (listing: Listing, selectedZone: string) => void;
  onReserveItem: (listingId: string, selectedZone: string) => Promise<void>;
}

const SAFE_ZONES = [
  '7호관(종합관) 1층 로비',
  '도서관 앞 잔디',
  '학생회관 매점 앞',
  '인하후문 입구',
];

export const ItemDetailScreen: React.FC<ItemDetailScreenProps> = ({
  listing,
  isLiked,
  onBack,
  onToggleLike,
  onOpenChat,
  onReserveItem,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [selectedSafeZone, setSelectedSafeZone] = useState<string>(
    SAFE_ZONES.find((z) => z.includes(listing.campus_zone.replace(' 앞', ''))) || SAFE_ZONES[0]
  );
  const [sellerModalOpen, setSellerModalOpen] = useState(false);
  const [escrowModalOpen, setEscrowModalOpen] = useState(false);
  const [isReserving, setIsReserving] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2400);
  };

  const discountRate =
    listing.original_price_krw && listing.original_price_krw > listing.price_krw
      ? Math.round(((listing.original_price_krw - listing.price_krw) / listing.original_price_krw) * 100)
      : null;

  const handleShare = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
      }
      showToast('캠퍼스 물품 링크가 복사되었습니다.');
    } catch {
      showToast('공유 링크가 준비되었습니다.');
    }
  };

  const handleConfirmReserve = async () => {
    setIsReserving(true);
    try {
      await onReserveItem(listing.id, selectedSafeZone);
      setEscrowModalOpen(false);
      showToast('캠퍼스 안심 예약결제가 완료되었습니다!');
    } finally {
      setIsReserving(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F6F7FB] pb-32">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-2xl mx-auto px-3 h-14 flex items-center justify-between relative">
          <button
            type="button"
            onClick={onBack}
            aria-label="뒤로 가기"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleShare}
              aria-label="공유하기"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Share2 className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="더보기"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-3 top-13 z-40 w-44 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleLike(listing.id);
                  }}
                  className="w-full min-h-[44px] px-4 text-left text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {isLiked ? '관심 목록에서 제거' : '관심 목록에 저장'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    showToast('신고 접수가 완료되었습니다. 학생자치 보안팀이 확인합니다.');
                  }}
                  className="w-full min-h-[44px] px-4 text-left text-[13px] font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  허위 매물 신고하기
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto">
        {/* Image Gallery */}
        <div
          onClick={() => setActiveSlide((prev) => (prev + 1) % 4)}
          className="relative aspect-[4/3] bg-[#EAECEF] overflow-hidden cursor-pointer select-none"
        >
          <ProductVisual
            imageUrl={listing.image_url}
            title={listing.title}
            category={listing.category}
          />
          {listing.status === 'reserved' && (
            <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#4F46E5] text-white text-xs font-bold shadow-md">
              <Lock className="w-3.5 h-3.5" />
              예약중 (안심결제 보관완료)
            </span>
          )}
          <span className="absolute bottom-3.5 right-3.5 px-3 py-1 rounded-full bg-slate-900/75 text-white text-xs font-bold tabular-nums backdrop-blur-xs">
            {activeSlide + 1}/4
          </span>
        </div>

        {/* Live Viewer Strip */}
        <div className="bg-[#FFF4F2] border-b border-orange-100 px-4 py-2.5 flex items-center gap-2 text-[#D94826] text-[13px] font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0 fill-[#D94826] text-white" />
          <span>
            현재 <span className="font-bold">{listing.target_department || '컴퓨터정보과'}</span> 학우{' '}
            <span className="font-bold tabular-nums">4</span>명이 이 물품을 조회하고 있습니다!
          </span>
        </div>

        <div className="px-4 pt-4 space-y-3.5">
          {/* Seller Card */}
          <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-100 to-slate-100 border border-slate-200 flex items-center justify-center text-sm font-bold text-[#4F46E5] shrink-0">
                {listing.seller_name.slice(0, 2)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                  <span className="text-[15px] font-bold text-slate-900 truncate">
                    {listing.seller_name}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[11px] font-bold">
                    <Award className="w-3 h-3 text-amber-500" />
                    골드 인증
                  </span>
                </div>
                <p className="text-[12px] text-slate-500 tabular-nums">
                  매너학점 {listing.seller_manner_score.toFixed(2)} / 4.50 (A+)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSellerModalOpen(true)}
              className="min-h-[40px] px-3 text-[13px] font-bold text-[#4F46E5] hover:bg-indigo-50 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              프로필 보기
            </button>
          </div>

          {/* Item Detail Card */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs">
            <p className="text-[12px] font-medium text-slate-400 mb-2">
              {listing.category} · {formatRelativeTime(listing.created_at)}
            </p>
            <h1 className="text-[20px] font-extrabold text-slate-950 leading-snug mb-3 text-balance">
              {listing.title}
            </h1>

            <div className="flex items-center gap-2.5 flex-wrap mb-4">
              <span className="text-[22px] font-extrabold text-slate-950 tabular-nums">
                {formatKrw(listing.price_krw)}
              </span>
              {listing.original_price_krw && (
                <span className="text-[13px] text-slate-400 line-through tabular-nums">
                  정가 {formatKrw(listing.original_price_krw)}
                </span>
              )}
              {discountRate !== null && discountRate > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FFF1ED] text-[#EA580C] text-[12px] font-bold tabular-nums">
                  {discountRate}% 할인
                </span>
              )}
            </div>

            {listing.tags && listing.tags.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap mb-4">
                {listing.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-lg bg-[#EEF2FF] text-[#4F46E5] text-[12px] font-semibold"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <p className="text-[14px] leading-relaxed text-slate-600 whitespace-pre-line">
              {listing.description}
            </p>
          </div>

          {/* InhaTC Safe Zone Card */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#4F46E5]" />
                <h2 className="text-[15px] font-bold text-slate-900">
                  인하공전 캠퍼스 안심거래 구역
                </h2>
              </div>
              <span className="text-[12px] font-bold text-[#4F46E5]">Safe Zone</span>
            </div>

            {/* Mini Campus Map Preview */}
            <div className="relative h-32 rounded-2xl bg-[#ECEFF6] overflow-hidden border border-slate-200/60 mb-3.5 p-3 flex items-end">
              <svg
                viewBox="0 0 320 120"
                className="absolute inset-0 w-full h-full opacity-75"
                aria-hidden="true"
              >
                <path d="M0 70 Q150 50 320 82" stroke="#FFFFFF" strokeWidth="14" fill="none" />
                <path d="M140 0 L155 120" stroke="#FFFFFF" strokeWidth="10" fill="none" />
                <rect x="34" y="22" width="54" height="28" rx="6" fill="#DCE3F2" />
                <rect x="172" y="18" width="68" height="34" rx="6" fill="#D5DDF5" />
                <rect x="250" y="64" width="48" height="28" rx="6" fill="#DCE3F2" />
              </svg>
              <div className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white shadow-sm border border-slate-100 text-[12px] font-bold text-slate-800">
                <MapPin className="w-3.5 h-3.5 text-[#4F46E5]" />
                <span>{selectedSafeZone}</span>
              </div>
            </div>

            {/* Selectable Safe Zone Buttons */}
            <div className="flex flex-wrap gap-2">
              {SAFE_ZONES.map((zone) => {
                const active = selectedSafeZone === zone;
                return (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => setSelectedSafeZone(zone)}
                    className={`min-h-[38px] px-3.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#4F46E5] text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-indigo-200'
                    }`}
                  >
                    {active ? `선택됨: ${zone}` : zone}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-lg whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* Fixed Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 pb-safe">
        <div className="max-w-2xl mx-auto px-4 pt-2.5 pb-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onToggleLike(listing.id)}
              aria-label="찜하기"
              className="min-w-[48px] min-h-[48px] flex flex-col items-center justify-center rounded-xl hover:bg-slate-50 cursor-pointer shrink-0"
            >
              <Heart
                className={`w-5 h-5 transition-colors ${
                  isLiked ? 'fill-[#FF5A36] text-[#FF5A36]' : 'text-slate-400'
                }`}
              />
              <span className="text-[11px] font-bold text-slate-700 tabular-nums mt-0.5">
                {listing.like_count}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenChat(listing, selectedSafeZone)}
              className="h-12 px-4 rounded-2xl border-[1.5px] border-[#4F46E5] text-[#4F46E5] font-bold text-[14px] hover:bg-indigo-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              1:1 채팅
            </button>

            <button
              type="button"
              onClick={() => setEscrowModalOpen(true)}
              disabled={listing.status === 'reserved'}
              className={`flex-1 h-12 px-3 rounded-2xl font-bold text-[14px] text-white transition-all whitespace-nowrap truncate cursor-pointer ${
                listing.status === 'reserved'
                  ? 'bg-slate-400 cursor-not-allowed'
                  : 'bg-[#4F46E5] hover:bg-[#4338CA] shadow-md shadow-indigo-500/20 active:scale-[0.99]'
              }`}
            >
              {listing.status === 'reserved'
                ? '안심결제 예약 완료됨'
                : `캠퍼스 안심 예약결제 (${formatKrw(listing.price_krw)})`}
            </button>
          </div>
          <p className="text-center text-[10px] text-slate-400 mt-1.5">
            실물 확인 후 구매확정 전까지 결제 대금 100% 안전 보관 (노쇼 시 전액 환불)
          </p>
        </div>
      </div>

      {/* Seller Profile Modal */}
      {sellerModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[16px] font-bold text-slate-900">판매자 학우 프로필</h3>
              <button
                type="button"
                onClick={() => setSellerModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="flex items-center gap-3.5 mb-4">
              <div className="w-14 h-14 rounded-full bg-indigo-100 text-[#4F46E5] font-bold flex items-center justify-center text-lg">
                {listing.seller_name.slice(0, 2)}
              </div>
              <div>
                <p className="text-[16px] font-bold text-slate-900">{listing.seller_name}</p>
                <p className="text-[13px] text-slate-500">
                  @itc.ac.kr 재학생 인증 완료 · 골드 인증
                </p>
                <p className="text-[13px] font-bold text-[#4F46E5] tabular-nums mt-0.5">
                  매너학점 {listing.seller_manner_score.toFixed(2)} / 4.50 (A+)
                </p>
              </div>
            </div>
            <div className="bg-slate-50 rounded-2xl p-3.5 space-y-2 text-[13px] text-slate-700 mb-4">
              <p className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>캠퍼스 직거래 노쇼 0건 · 평균 응답 4분 이내</span>
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>주요 거래 장소: {selectedSafeZone}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSellerModalOpen(false);
                onOpenChat(listing, selectedSafeZone);
              }}
              className="w-full h-12 rounded-2xl bg-[#4F46E5] text-white font-bold text-[14px] cursor-pointer"
            >
              이 학우와 1:1 채팅하기
            </button>
          </div>
        </div>
      )}

      {/* Escrow Payment Confirmation Modal */}
      {escrowModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[17px] font-bold text-slate-900">캠퍼스 안심 예약결제</h3>
              <button
                type="button"
                onClick={() => setEscrowModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <p className="text-[13px] text-slate-600 mb-4 leading-relaxed">
              직거래로 실물을 확인한 뒤 구매확정을 누르시면 판매자 학우에게 결제 금액이 전달됩니다.
            </p>
            <div className="bg-indigo-50/70 rounded-2xl p-4 space-y-2 mb-5 text-[13px]">
              <div className="flex justify-between">
                <span className="text-slate-500">거래 물품</span>
                <span className="font-bold text-slate-900 truncate max-w-[200px]">{listing.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">안심 거래 구역</span>
                <span className="font-bold text-[#4F46E5]">{selectedSafeZone}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-indigo-100">
                <span className="font-bold text-slate-800">에스크로 보관 금액</span>
                <span className="font-extrabold text-[16px] text-slate-950 tabular-nums">
                  {formatKrw(listing.price_krw)}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setEscrowModalOpen(false)}
                className="h-12 rounded-2xl bg-slate-100 text-slate-700 font-bold text-[14px] cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isReserving}
                onClick={handleConfirmReserve}
                className="h-12 rounded-2xl bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold text-[14px] cursor-pointer disabled:opacity-60"
              >
                {isReserving ? '결제 보관 중...' : '안심 예약 확정'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
