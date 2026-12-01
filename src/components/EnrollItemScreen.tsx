import React, { useMemo, useRef, useState } from 'react';
import { Camera, Check, ChevronDown, Lightbulb, X } from 'lucide-react';
import { SupabaseClient } from '@supabase/supabase-js';
import {
  compressImageFile,
  insertListingWithFallback,
  uploadItemPhotoWithFallback,
} from '../lib/supabase';
import { DraftListing, Listing, UserProfile } from '../types/market';

interface EnrollItemScreenProps {
  supabaseClient: SupabaseClient | null;
  userProfile: UserProfile;
  drafts: DraftListing[];
  onClose: () => void;
  onSaveDraft: (draft: DraftListing) => void;
  onItemCreated: (created: Listing) => void;
}

const DEPARTMENTS = [
  '항공기계공학과',
  '컴퓨터정보과',
  '항공운항과',
  '디지털마케팅공학과',
  '경영학과',
  '전체 학과',
];

const CATEGORIES = [
  '실습 기자재 / 공구',
  '전공서적',
  '실습 기자재/노트북',
  '자취/생활',
];

const CAMPUS_ZONE_CHIPS = [
  '7호관 로비',
  '학생회관 앞',
  '도서관 정문',
  '인하후문 문화의거리',
];

const TIME_CHIPS = [
  '12:00~13:00 점심시간',
  '화/목 오후 3시 이후 공강',
  '월/수 오전 공강',
];

export const EnrollItemScreen: React.FC<EnrollItemScreenProps> = ({
  supabaseClient,
  userProfile,
  drafts,
  onClose,
  onSaveDraft,
  onItemCreated,
}) => {
  const [photos, setPhotos] = useState<string[]>([]);
  const [targetDept, setTargetDept] = useState<string>('항공기계공학과');
  const [category, setCategory] = useState<string>('실습 기자재 / 공구');
  const [title, setTitle] = useState<string>('');
  const [priceInput, setPriceInput] = useState<string>('35,000');
  const [negotiable, setNegotiable] = useState<boolean>(true);
  const [description, setDescription] = useState<string>('');
  const [selectedZones, setSelectedZones] = useState<string[]>(['7호관 로비', '학생회관 앞']);
  const [selectedTimes, setSelectedTimes] = useState<string[]>([
    '12:00~13:00 점심시간',
    '화/목 오후 3시 이후 공강',
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draftDrawerOpen, setDraftDrawerOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const priceTipText = useMemo(() => {
    if (category === '전공서적') {
      return '인하공전 최근 동일 전공서적 평균 거래가: ₩14,000 ~ ₩20,000';
    }
    if (category === '자취/생활') {
      return '인하공전 최근 동일 자취용품 평균 거래가: ₩10,000 ~ ₩24,000';
    }
    return '인하공전 최근 동일 공구 평균 거래가: ₩32,000 ~ ₩36,000';
  }, [category]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsCompressing(true);
    setErrorMsg(null);
    try {
      const remainingSlots = Math.max(0, 10 - photos.length);
      const selectedFiles = Array.from(files).slice(0, remainingSlots);
      const compressedList = await Promise.all(
        selectedFiles.map((file) => compressImageFile(file, 900, 0.78))
      );
      setPhotos((prev) => [...prev, ...compressedList].slice(0, 10));
    } catch {
      setErrorMsg('사진을 불러오는 중 오류가 발생했습니다. 다시 시도해 주세요.');
    } finally {
      setIsCompressing(false);
      e.target.value = '';
    }
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handlePriceChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) {
      setPriceInput('');
      return;
    }
    setPriceInput(Number(digits).toLocaleString('ko-KR'));
  };

  const toggleMultiChip = (
    item: string,
    current: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    if (current.includes(item)) {
      if (current.length > 1) {
        setter(current.filter((v) => v !== item));
      }
    } else {
      setter([...current, item]);
    }
  };

  const handleSaveCurrentDraft = () => {
    const draft: DraftListing = {
      id: `draft-${Date.now()}`,
      title: title.trim() || '제목 미입력 물품',
      category,
      targetDepartment: targetDept,
      price: priceInput.replace(/\D/g, '') || '0',
      negotiable,
      description,
      zones: selectedZones,
      times: selectedTimes,
      images: photos.slice(0, 2),
      savedAt: '방금 전',
    };
    onSaveDraft(draft);
    setDraftDrawerOpen(false);
  };

  const handleLoadDraft = (draft: DraftListing) => {
    setTitle(draft.title);
    setCategory(draft.category);
    setTargetDept(draft.targetDepartment);
    setPriceInput(draft.price ? Number(draft.price).toLocaleString('ko-KR') : '');
    setNegotiable(draft.negotiable);
    setDescription(draft.description);
    if (draft.zones.length > 0) setSelectedZones(draft.zones);
    if (draft.times.length > 0) setSelectedTimes(draft.times);
    if (draft.images.length > 0) setPhotos(draft.images);
    setDraftDrawerOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const finalTitle = title.trim();
    if (!finalTitle) {
      setErrorMsg('물품 제목을 입력해 주세요.');
      return;
    }

    const numericPrice = Number(priceInput.replace(/\D/g, '') || '0');
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setErrorMsg('올바른 판매 가격을 입력해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      let primaryImageUrl = '';
      if (photos.length > 0) {
        primaryImageUrl = await uploadItemPhotoWithFallback(supabaseClient, photos[0]);
      }

      const normalizedCategory =
        category === '실습 기자재 / 공구' ? '실습 기자재/노트북' : category;

      const tags: string[] = [];
      if (negotiable) tags.push('가격 제안 가능');
      if (selectedTimes.some((t) => t.includes('점심') || t.includes('공강'))) {
        tags.push('오늘 공강 가능');
      }
      if (targetDept !== '전체 학과') {
        tags.push(`${targetDept} 추천`);
      }

      const created = await insertListingWithFallback(supabaseClient, {
        title: finalTitle,
        price_krw: numericPrice,
        original_price_krw: Math.round(numericPrice * 1.45),
        category: normalizedCategory,
        target_department: targetDept,
        seller_name: `${userProfile.department.replace('인하공업전문대학 ', '')} ${userProfile.studentIdPrefix}`,
        seller_manner_score: userProfile.mannerScore,
        campus_zone: selectedZones[0] || '7호관 로비',
        preferred_time: selectedTimes.join(' · '),
        urgency_badge: '안심존 직거래',
        description:
          description.trim() ||
          `${selectedZones.join(', ')}에서 ${selectedTimes.join(' / ')}에 직거래 희망합니다.`,
        tags,
        image_url: primaryImageUrl,
      });

      onItemCreated(created);
    } catch {
      setErrorMsg('물품 등록 중 문제가 발생했습니다. 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F6F7FB] pb-28">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-full text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <h1 className="text-[16px] font-bold text-slate-900">내 물건 판매하기</h1>
          <button
            type="button"
            onClick={() => setDraftDrawerOpen(true)}
            className="min-h-[44px] px-2 text-[13px] font-bold text-[#4F46E5] hover:bg-indigo-50 rounded-xl tabular-nums cursor-pointer"
          >
            임시저장({drafts.length})
          </button>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Photo Upload Row */}
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            multiple
            className="hidden"
            onChange={handlePhotoSelect}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={photos.length >= 10 || isCompressing}
            className="w-[86px] h-[86px] rounded-2xl border-2 border-dashed border-slate-300 bg-white hover:border-[#4F46E5] hover:bg-indigo-50/40 flex flex-col items-center justify-center gap-1 shrink-0 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Camera className="w-6 h-6 text-slate-500" />
            <span className="text-[12px] font-semibold text-slate-500 tabular-nums">
              {isCompressing ? '처리중...' : `${photos.length}/10`}
            </span>
          </button>

          {photos.length === 0 ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="relative w-[86px] h-[86px] rounded-2xl bg-white border border-slate-200/80 overflow-hidden flex items-center justify-center shrink-0 cursor-pointer"
            >
              <span className="text-[11px] text-slate-400 text-center px-2 leading-tight">
                사진 촬영/선택
              </span>
              <span className="absolute bottom-0 inset-x-0 h-5 bg-[#4F46E5] text-white text-[10px] font-bold flex items-center justify-center">
                대표 사진
              </span>
            </div>
          ) : (
            photos.map((imgSrc, idx) => (
              <div
                key={`${idx}-${imgSrc.slice(0, 24)}`}
                className="relative w-[86px] h-[86px] rounded-2xl bg-white border border-slate-200 overflow-hidden shrink-0"
              >
                <img
                  src={imgSrc}
                  alt={`등록 사진 ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(idx)}
                  aria-label="사진 삭제"
                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-slate-900/75 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                {idx === 0 && (
                  <span className="absolute bottom-0 inset-x-0 h-5 bg-[#4F46E5] text-white text-[10px] font-bold flex items-center justify-center">
                    대표 사진
                  </span>
                )}
              </div>
            ))
          )}
        </div>

        {/* Department & Category Card */}
        <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-xs space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="dept-select" className="text-[13px] font-bold text-slate-900">
                우리 학과 학우에게 우선 노출
              </label>
              <span className="text-[11px] font-semibold text-[#4F46E5]">학과 타깃팅</span>
            </div>
            <div className="relative">
              <select
                id="dept-select"
                value={targetDept}
                onChange={(e) => setTargetDept(e.target.value)}
                className="w-full h-12 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 pr-10 text-[14px] font-medium text-slate-900 appearance-none focus:outline-none focus:border-[#4F46E5] focus:bg-white cursor-pointer"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div>
            <label htmlFor="cat-select" className="block text-[13px] font-bold text-slate-900 mb-2">
              카테고리
            </label>
            <div className="relative">
              <select
                id="cat-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-12 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 pr-10 text-[14px] font-medium text-slate-900 appearance-none focus:outline-none focus:border-[#4F46E5] focus:bg-white cursor-pointer"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Title, Price & Description Card */}
        <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-xs space-y-4">
          <div>
            <label htmlFor="item-title" className="block text-[13px] font-bold text-slate-900 mb-2">
              제목
            </label>
            <input
              id="item-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="항공기계 실습 버니어 캘리퍼스 + 공구함 일체"
              className="w-full h-12 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#4F46E5] focus:bg-white"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="item-price" className="text-[13px] font-bold text-slate-900">
                판매 가격
              </label>
              <button
                type="button"
                role="switch"
                aria-checked={negotiable}
                onClick={() => setNegotiable((prev) => !prev)}
                className="inline-flex items-center gap-2 cursor-pointer"
              >
                <span className="text-[12px] font-medium text-slate-500">가격 제안 받기</span>
                <span
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                    negotiable ? 'bg-[#4F46E5] justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </span>
              </button>
            </div>

            <div className="flex items-center h-12 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 focus-within:border-[#4F46E5] focus-within:bg-white mb-2.5">
              <span className="text-[15px] font-bold text-slate-500 mr-2">₩</span>
              <input
                id="item-price"
                type="text"
                inputMode="numeric"
                value={priceInput}
                onChange={(e) => handlePriceChange(e.target.value)}
                placeholder="35,000"
                className="flex-1 min-w-0 bg-transparent text-[16px] font-extrabold text-slate-900 tabular-nums focus:outline-none"
              />
            </div>

            <div className="bg-[#EEF0FF] rounded-2xl px-3.5 py-3 flex items-start gap-2 text-[12px] font-medium text-[#4338CA]">
              <Lightbulb className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" />
              <span className="tabular-nums leading-snug">{priceTipText}</span>
            </div>
          </div>

          <div>
            <label htmlFor="item-desc" className="block text-[13px] font-bold text-slate-900 mb-2">
              상세 설명
            </label>
            <textarea
              id="item-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="기자재 상태, 사용 학기, 직거래 가능한 요일을 적어주세요."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#4F46E5] focus:bg-white resize-none"
            />
          </div>
        </div>

        {/* Campus Zone & Time Multi-Select Card */}
        <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-xs space-y-4">
          <div>
            <p className="text-[13px] font-bold text-slate-900 mb-2.5">
              캠퍼스 안심 거래 장소 (다중 선택)
            </p>
            <div className="flex flex-wrap gap-2">
              {CAMPUS_ZONE_CHIPS.map((zone) => {
                const active = selectedZones.includes(zone);
                return (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => toggleMultiChip(zone, selectedZones, setSelectedZones)}
                    className={`min-h-[38px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12px] font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#4F46E5] text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-indigo-200'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{zone}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[13px] font-bold text-slate-900 mb-2.5">
              희망 거래 시간대 (공강 시간)
            </p>
            <div className="flex flex-wrap gap-2">
              {TIME_CHIPS.map((time) => {
                const active = selectedTimes.includes(time);
                return (
                  <button
                    key={time}
                    type="button"
                    onClick={() => toggleMultiChip(time, selectedTimes, setSelectedTimes)}
                    className={`min-h-[38px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12px] font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#EEF2FF] text-[#4F46E5] border border-indigo-200'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-indigo-200'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{time}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs font-semibold text-rose-600 bg-rose-50 rounded-2xl px-4 py-3">
            {errorMsg}
          </p>
        )}

        {/* Fixed Submit Button */}
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-4 py-3 pb-safe">
          <div className="max-w-2xl mx-auto">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-13 rounded-2xl bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold text-[15px] shadow-md shadow-indigo-500/20 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? '캠퍼스 마켓에 등록 중...' : '인하공전 학우들에게 등록하기'}
            </button>
          </div>
        </div>
      </form>

      {/* Drafts Modal */}
      {draftDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[16px] font-bold text-slate-900">임시저장 목록</h2>
              <button
                type="button"
                onClick={() => setDraftDrawerOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="space-y-2.5 max-h-64 overflow-y-auto mb-4">
              {drafts.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleLoadDraft(d)}
                  className="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-indigo-50/70 text-left transition-colors cursor-pointer"
                >
                  <p className="text-[14px] font-bold text-slate-900 truncate">{d.title}</p>
                  <p className="text-[12px] text-slate-500 mt-0.5">
                    {d.category} · {d.savedAt}
                  </p>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleSaveCurrentDraft}
              className="w-full h-12 rounded-2xl bg-[#4F46E5] text-white font-bold text-[14px] cursor-pointer"
            >
              현재 작성 중인 내용 임시저장하기
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
