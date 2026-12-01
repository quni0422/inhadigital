import React, { useMemo, useState } from 'react';
import {
  Armchair,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  Flame,
  Gift,
  Laptop,
  LayoutGrid,
  Plus,
  Search,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { CAMPUS_ZONES } from '../data/seedData';
import { formatKrw, formatRelativeTime } from '../lib/supabase';
import { CampusNotification, Listing } from '../types/market';
import { ProductVisual } from './ProductVisual';

interface HomeMarketScreenProps {
  listings: Listing[];
  notifications: CampusNotification[];
  onSelectListing: (listing: Listing) => void;
  onOpenEnroll: () => void;
  onMarkAllRead: () => void;
}

const CATEGORIES = [
  { id: '전공서적', label: '전공서적', icon: BookOpen },
  { id: '실습 기자재/노트북', label: '실습 기자재/노트북', icon: Laptop },
  { id: '자취/생활', label: '자취/생활', icon: Armchair },
  { id: '전체', label: '전체', icon: LayoutGrid },
];

export const HomeMarketScreen: React.FC<HomeMarketScreenProps> = ({
  listings,
  notifications,
  onSelectListing,
  onOpenEnroll,
  onMarkAllRead,
}) => {
  const [selectedCampusScope, setSelectedCampusScope] = useState<string>('7호관 중심');
  const [campusDropdownOpen, setCampusDropdownOpen] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<string>('전체');
  const [filterTodayTime, setFilterTodayTime] = useState(false);
  const [filterSafeZone, setFilterSafeZone] = useState(false);
  const [filterBargain, setFilterBargain] = useState(false);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const currentCampusLabel = useMemo(() => {
    if (selectedCampusScope === '전체 캠퍼스') return '인하공전 캠퍼스 전체';
    const found = CAMPUS_ZONES.find((z) => z.id === selectedCampusScope);
    return found ? found.label : '인하공전 캠퍼스 (7호관 중심)';
  }, [selectedCampusScope]);

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      // Category filter
      if (selectedCategory !== '전체') {
        const normalizedItemCat = item.category.replace(/\s+/g, '');
        const normalizedSelected = selectedCategory.replace(/\s+/g, '');
        if (
          selectedCategory === '실습 기자재/노트북' &&
          !normalizedItemCat.includes('실습기자재') &&
          !normalizedItemCat.includes('노트북') &&
          !normalizedItemCat.includes('공구')
        ) {
          return false;
        } else if (selectedCategory !== '실습 기자재/노트북' && item.category !== selectedCategory) {
          return false;
        }
      }

      // Secondary filters
      if (filterTodayTime) {
        const hasToday =
          item.preferred_time.includes('오늘') ||
          item.preferred_time.includes('점심') ||
          item.preferred_time.includes('공강') ||
          item.tags.some((t) => t.includes('오늘') || t.includes('공강'));
        if (!hasToday) return false;
      }

      if (filterSafeZone) {
        const isSafe =
          Boolean(item.urgency_badge?.includes('안심존')) ||
          item.campus_zone.includes('7호관') ||
          item.campus_zone.includes('학생회관') ||
          item.campus_zone.includes('도서관') ||
          item.campus_zone.includes('로비');
        if (!isSafe) return false;
      }

      if (filterBargain) {
        const isBargain =
          item.price_krw === 0 ||
          item.price_krw <= 15000 ||
          item.tags.some((t) => t.includes('급처') || t.includes('무료'));
        if (!isBargain) return false;
      }

      // Campus zone dropdown filter (only narrow if user picked a non-default specific building, or show matching when filtered)
      if (selectedCampusScope !== '전체 캠퍼스' && selectedCampusScope !== '7호관 중심') {
        const zoneKey = selectedCampusScope.replace(' 중심', '');
        const matchesZone =
          item.campus_zone.includes(zoneKey) || item.description.includes(zoneKey);
        if (!matchesZone) return false;
      }

      // Live search query
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const haystack = [
          item.title,
          item.description,
          item.category,
          item.target_department,
          item.seller_name,
          item.campus_zone,
          ...item.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    listings,
    selectedCategory,
    filterTodayTime,
    filterSafeZone,
    filterBargain,
    selectedCampusScope,
    searchQuery,
  ]);

  return (
    <div className="min-h-dvh bg-[#F6F7FB] pb-28">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-2 relative">
          <button
            type="button"
            onClick={() => setCampusDropdownOpen((prev) => !prev)}
            className="min-h-[44px] flex items-center gap-1.5 text-[18px] font-bold text-slate-900 tracking-tight truncate cursor-pointer"
          >
            <span className="truncate">{currentCampusLabel}</span>
            <ChevronDown
              className={`w-5 h-5 text-slate-600 shrink-0 transition-transform ${
                campusDropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="물품 검색"
              className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                searchOpen ? 'bg-indigo-50 text-[#4F46E5]' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                if (!notifOpen && unreadCount > 0) {
                  onMarkAllRead();
                }
              }}
              aria-label="알림 보기"
              className="relative min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#FF5A36] ring-2 ring-white" />
              )}
            </button>
          </div>

          {/* Campus Scope Dropdown */}
          {campusDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setCampusDropdownOpen(false)}
              />
              <div className="absolute left-4 top-13 z-40 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5">
                {['7호관 중심', '2호관', '학생회관', '도서관', '인하후문', '전체 캠퍼스'].map(
                  (scope) => (
                    <button
                      key={scope}
                      type="button"
                      onClick={() => {
                        setSelectedCampusScope(scope);
                        setCampusDropdownOpen(false);
                      }}
                      className="w-full min-h-[44px] px-4 flex items-center justify-between text-left text-[14px] hover:bg-slate-50 cursor-pointer"
                    >
                      <span
                        className={
                          selectedCampusScope === scope
                            ? 'font-bold text-[#4F46E5]'
                            : 'font-medium text-slate-700'
                        }
                      >
                        {scope === '전체 캠퍼스' ? '전체 캠퍼스 보기' : `인하공전 (${scope})`}
                      </span>
                      {selectedCampusScope === scope && (
                        <Check className="w-4 h-4 text-[#4F46E5]" />
                      )}
                    </button>
                  )
                )}
              </div>
            </>
          )}

          {/* Notification Popover */}
          {notifOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setNotifOpen(false)}
              />
              <div className="absolute right-4 top-13 z-40 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-xl border border-slate-100 p-3">
                <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-100">
                  <span className="text-[14px] font-bold text-slate-900">캠퍼스 알림</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    닫기
                  </button>
                </div>
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className="py-2.5 px-1">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-[13px] font-semibold text-slate-800">{n.title}</span>
                        <span className="text-[11px] text-slate-400 shrink-0">{n.timeAgo}</span>
                      </div>
                      <p className="text-[12px] text-slate-500 leading-snug">{n.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Collapsible Live Search Bar */}
        {searchOpen && (
          <div className="max-w-5xl mx-auto px-4 pb-3">
            <div className="flex items-center h-11 rounded-2xl bg-slate-100 px-3.5 gap-2">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="전공서적, 공학용 계산기, 학과명 검색..."
                className="flex-1 min-w-0 bg-transparent text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="검색어 지우기"
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Top Campus Strip Banner */}
      <div className="bg-[#EEF0FF] border-b border-indigo-100/70">
        <div className="max-w-5xl mx-auto px-4 py-2.5 flex items-center gap-2 text-[13px] font-medium text-[#4338CA]">
          <Flame className="w-4 h-4 text-[#FF5A36] shrink-0 fill-[#FF5A36]" />
          <p className="truncate">
            오늘 하루 인하공전 학우 <span className="font-bold tabular-nums">318</span>명이 직거래를 완료했습니다!
          </p>
        </div>
      </div>

      {/* Filter Rows & Feed */}
      <main className="max-w-5xl mx-auto px-4 pt-3.5">
        {/* Primary Category Chips */}
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-2.5">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`min-h-[44px] pl-2 pr-4 py-1.5 rounded-full flex items-center gap-2 text-[13px] font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/20'
                    : 'bg-white text-slate-700 border border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Secondary Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4">
          <button
            type="button"
            onClick={() => setFilterTodayTime((prev) => !prev)}
            className={`min-h-[38px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12px] font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              filterTodayTime
                ? 'bg-orange-50 text-[#EA580C] border border-orange-300'
                : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-50'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-[#FF5A36] fill-[#FF5A36]" />
            오늘 공강 거래 가능
          </button>

          <button
            type="button"
            onClick={() => setFilterSafeZone((prev) => !prev)}
            className={`min-h-[38px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12px] font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              filterSafeZone
                ? 'bg-indigo-50 text-[#4F46E5] border border-indigo-300'
                : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-50'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#4F46E5]" />
            캠퍼스 안심존 직거래
          </button>

          <button
            type="button"
            onClick={() => setFilterBargain((prev) => !prev)}
            className={`min-h-[38px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12px] font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              filterBargain
                ? 'bg-rose-50 text-rose-600 border border-rose-300'
                : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-50'
            }`}
          >
            <Gift className="w-3.5 h-3.5 text-[#FF5A36]" />
            무료나눔 / 급처
          </button>
        </div>

        {/* Listings Grid */}
        {filteredListings.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-10 text-center">
            <p className="text-[15px] font-bold text-slate-800 mb-1.5">
              조건에 맞는 캠퍼스 물품이 없어요
            </p>
            <p className="text-[13px] text-slate-500 mb-4">
              필터를 초기화하거나 직접 물품을 등록해 보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('전체');
                setFilterTodayTime(false);
                setFilterSafeZone(false);
                setFilterBargain(false);
                setSelectedCampusScope('7호관 중심');
                setSearchQuery('');
              }}
              className="min-h-[44px] px-5 rounded-xl bg-indigo-50 text-[#4F46E5] text-[13px] font-bold hover:bg-indigo-100 cursor-pointer"
            >
              전체 물품 다시 보기
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredListings.map((item) => (
              <article
                key={item.id}
                onClick={() => onSelectListing(item)}
                className="bg-white rounded-3xl p-3.5 border border-slate-100 shadow-xs hover:shadow-md hover:border-indigo-100 transition-all cursor-pointer active:scale-[0.99]"
              >
                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#EAECEF] mb-3.5">
                  <ProductVisual
                    imageUrl={item.image_url}
                    title={item.title}
                    category={item.category}
                  />
                  {item.urgency_badge && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#4F46E5] text-white text-[12px] font-semibold shadow-sm">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {item.urgency_badge}
                    </span>
                  )}
                  {item.status === 'reserved' && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-900/80 text-white text-[11px] font-semibold backdrop-blur-xs">
                      예약중
                    </span>
                  )}
                </div>

                <h2 className="text-[16px] font-bold text-slate-900 leading-snug mb-1 truncate">
                  {item.title}
                </h2>

                <div className="flex items-center gap-1.5 text-[13px] text-slate-500 mb-2.5">
                  <span className="truncate">{item.seller_name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums shrink-0">매너 {item.seller_manner_score.toFixed(1)}</span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[19px] font-extrabold text-slate-950 tabular-nums shrink-0">
                    {formatKrw(item.price_krw)}
                  </span>
                  <span className="text-[12px] text-slate-400 truncate tabular-nums">
                    {item.campus_zone} · {formatRelativeTime(item.created_at)} · 찜 {item.like_count} · 채팅 {item.chat_count}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* Floating Action Button */}
      <button
        type="button"
        onClick={onOpenEnroll}
        className="fixed right-4 bottom-20 z-30 h-12 px-5 rounded-full bg-[#FF5A36] hover:bg-[#EA4B28] text-white font-bold text-[14px] shadow-lg shadow-[#FF5A36]/30 flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
      >
        <Plus className="w-5 h-5 stroke-[2.5]" />
        물품 등록
      </button>
    </div>
  );
};
