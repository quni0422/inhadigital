import React, { useState } from 'react';
import {
  BookOpen,
  Box,
  CheckCircle2,
  GraduationCap,
  Settings,
  Shield,
  ShieldCheck,
  Smile,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import { formatKrw } from '../lib/supabase';
import { Listing, UserProfile } from '../types/market';

interface MyInhaScreenProps {
  userProfile: UserProfile;
  listings: Listing[];
  onReopenOnboarding: () => void;
  onSelectListing: (listing: Listing) => void;
}

export const MyInhaScreen: React.FC<MyInhaScreenProps> = ({
  userProfile,
  listings,
  onReopenOnboarding,
  onSelectListing,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeStatModal, setActiveStatModal] = useState<'sales' | 'purchases' | 'reviews' | null>(null);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [timetableSync, setTimetableSync] = useState(true);

  const myPostedItems = listings.filter((l) => l.id.startsWith('local-'));
  const myReservedItems = listings.filter((l) => l.status === 'reserved');

  const totalSalesCount = userProfile.salesCount + myPostedItems.length;
  const totalPurchaseCount = userProfile.purchaseCount + Math.max(0, myReservedItems.length - 1);

  const gpaPercentage = Math.min(100, Math.round((userProfile.mannerScore / 4.5) * 100));

  return (
    <div className="min-h-dvh bg-[#F6F7FB] pb-24">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="w-11" />
          <h1 className="text-[17px] font-bold text-slate-900">마이 캠퍼스 프로필</h1>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="설정"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Gradient-Bordered Profile Card */}
        <div className="p-[2px] rounded-3xl bg-gradient-to-br from-[#6366F1] via-[#818CF8] to-[#4F46E5] shadow-md shadow-indigo-500/10">
          <div className="bg-white rounded-[22px] p-5">
            <div className="flex items-center gap-4 mb-4">
              <div className="relative w-16 h-16 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                <span className="text-lg font-extrabold text-[#4F46E5]">
                  {userProfile.maskedName.slice(0, 1)}
                </span>
                <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center shadow-xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <h2 className="text-[19px] font-extrabold text-slate-950 truncate">
                    {userProfile.nickname}
                  </h2>
                  <span className="text-[13px] font-medium text-slate-400">
                    ({userProfile.maskedName})
                  </span>
                </div>
                <p className="text-[13px] text-slate-500 mt-0.5 truncate">
                  {userProfile.department} {userProfile.studentIdPrefix}
                </p>
              </div>
            </div>

            <div className="pt-3.5 border-t border-slate-100 flex items-center gap-2 text-[12px] font-semibold text-[#4F46E5]">
              <Shield className="w-4 h-4 fill-[#4F46E5]/15 shrink-0" />
              <span>
                재학생 인증 완료 (@itc.ac.kr · {userProfile.verifiedDate})
              </span>
            </div>
          </div>
        </div>

        {/* Campus Manner GPA Card */}
        <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs">
          <div className="flex items-baseline justify-between mb-3">
            <div className="flex items-baseline gap-2">
              <span className="text-[15px] font-bold text-slate-900">캠퍼스 매너학점</span>
              <span className="text-[17px] font-extrabold text-slate-950 tabular-nums">
                {userProfile.mannerScore.toFixed(2)} / 4.50
              </span>
            </div>
            <span className="text-[16px] font-extrabold text-[#4F46E5]">
              ({userProfile.mannerGrade})
            </span>
          </div>

          <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden mb-3">
            <div
              style={{ width: `${gpaPercentage}%` }}
              className="h-full rounded-full bg-gradient-to-r from-[#6366F1] to-[#4F46E5]"
            />
          </div>

          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#4F46E5] mb-4">
            <GraduationCap className="w-4.5 h-4.5 shrink-0" />
            <span>{userProfile.topPercentile}</span>
          </div>

          <div className="space-y-2.5">
            <div className="bg-[#F7F8FC] rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Zap className="w-4 h-4 text-[#EA580C] fill-[#EA580C] shrink-0" />
                <span className="text-[13px] font-medium text-slate-800 truncate">
                  공강 약속 시간을 칼같이 지켜요
                </span>
              </div>
              <span className="text-[13px] font-bold text-[#4F46E5] tabular-nums shrink-0">
                28명
              </span>
            </div>

            <div className="bg-[#F7F8FC] rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Box className="w-4 h-4 text-[#4F46E5] shrink-0" />
                <span className="text-[13px] font-medium text-slate-800 truncate">
                  교재/실습도구 상태가 설명과 같아요
                </span>
              </div>
              <span className="text-[13px] font-bold text-[#4F46E5] tabular-nums shrink-0">
                24명
              </span>
            </div>

            <div className="bg-[#F7F8FC] rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Smile className="w-4 h-4 text-[#EA580C] shrink-0" />
                <span className="text-[13px] font-medium text-slate-800 truncate">
                  친절하고 매너가 넘쳐요
                </span>
              </div>
              <span className="text-[13px] font-bold text-[#4F46E5] tabular-nums shrink-0">
                31명
              </span>
            </div>
          </div>
        </section>

        {/* 3-Column Stats Card */}
        <section className="bg-white rounded-3xl p-4 border border-slate-100 shadow-xs grid grid-cols-3 divide-x divide-slate-100">
          <button
            type="button"
            onClick={() => setActiveStatModal('sales')}
            className="min-h-[56px] flex flex-col items-center justify-center hover:bg-slate-50 rounded-l-2xl transition-colors cursor-pointer"
          >
            <span className="text-[12px] text-slate-500 mb-1">판매 물품</span>
            <span className="text-[20px] font-extrabold text-slate-950 tabular-nums">
              {totalSalesCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveStatModal('purchases')}
            className="min-h-[56px] flex flex-col items-center justify-center hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span className="text-[12px] text-slate-500 mb-1">구매 완료</span>
            <span className="text-[20px] font-extrabold text-slate-950 tabular-nums">
              {totalPurchaseCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveStatModal('reviews')}
            className="min-h-[56px] flex flex-col items-center justify-center hover:bg-slate-50 rounded-r-2xl transition-colors cursor-pointer"
          >
            <span className="text-[12px] text-slate-500 mb-1">학우 후기</span>
            <span className="text-[20px] font-extrabold text-slate-950 tabular-nums">
              {userProfile.reviewCount}
            </span>
          </button>
        </section>

        {/* Earned Badge Collection */}
        <section>
          <h3 className="text-[15px] font-bold text-slate-900 mb-3 px-1">보유 배지 컬렉션</h3>
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-2">
            <div className="bg-white rounded-2xl px-4 py-3.5 border border-slate-100 shadow-xs flex items-center gap-2.5 shrink-0">
              <span className="w-8 h-8 rounded-full bg-indigo-50 text-[#4F46E5] flex items-center justify-center">
                <ShieldCheck className="w-4.5 h-4.5" />
              </span>
              <span className="text-[13px] font-bold text-slate-800 whitespace-nowrap">
                안심존 거래 마스터
              </span>
            </div>

            <div className="bg-white rounded-2xl px-4 py-3.5 border border-slate-100 shadow-xs flex items-center gap-2.5 shrink-0">
              <span className="w-8 h-8 rounded-full bg-orange-50 text-[#EA580C] flex items-center justify-center">
                <Timer className="w-4.5 h-4.5" />
              </span>
              <span className="text-[13px] font-bold text-slate-800 whitespace-nowrap">
                5분 퀵거래 달인
              </span>
            </div>

            <div className="bg-white rounded-2xl px-4 py-3.5 border border-slate-100 shadow-xs flex items-center gap-2.5 shrink-0">
              <span className="w-8 h-8 rounded-full bg-indigo-50 text-[#4F46E5] flex items-center justify-center">
                <BookOpen className="w-4.5 h-4.5" />
              </span>
              <span className="text-[13px] font-bold text-slate-800 whitespace-nowrap">
                전공서적 나눔왕
              </span>
            </div>
          </div>
        </section>
      </main>

      {/* Settings Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[16px] font-bold text-slate-900">캠퍼스 계정 설정</h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="space-y-3 mb-5">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50">
                <span className="text-[14px] font-semibold text-slate-800">공강 시간표 자동 매칭</span>
                <button
                  type="button"
                  onClick={() => setTimetableSync((p) => !p)}
                  className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors cursor-pointer ${
                    timetableSync ? 'bg-[#4F46E5] justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </button>
              </div>
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50">
                <span className="text-[14px] font-semibold text-slate-800">안심존 채팅 푸시 알림</span>
                <button
                  type="button"
                  onClick={() => setPushEnabled((p) => !p)}
                  className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors cursor-pointer ${
                    pushEnabled ? 'bg-[#4F46E5] justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                onReopenOnboarding();
              }}
              className="w-full h-12 rounded-2xl border border-[#4F46E5] text-[#4F46E5] font-bold text-[14px] hover:bg-indigo-50 cursor-pointer"
            >
              재학생 인증 화면 다시 보기
            </button>
          </div>
        </div>
      )}

      {/* Stat Detail Modal */}
      {activeStatModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[16px] font-bold text-slate-900">
                {activeStatModal === 'sales'
                  ? '내가 등록한 판매 물품'
                  : activeStatModal === 'purchases'
                  ? '안심 예약 및 구매 내역'
                  : '인하공전 학우 거래 후기'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveStatModal(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            {activeStatModal === 'sales' && (
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {(myPostedItems.length > 0 ? myPostedItems : listings.slice(0, 2)).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveStatModal(null);
                      onSelectListing(item);
                    }}
                    className="w-full p-3 rounded-2xl bg-slate-50 hover:bg-indigo-50 text-left flex items-center justify-between cursor-pointer"
                  >
                    <span className="text-[13px] font-bold text-slate-800 truncate pr-2">
                      {item.title}
                    </span>
                    <span className="text-[13px] font-extrabold text-[#4F46E5] tabular-nums shrink-0">
                      {formatKrw(item.price_krw)}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {activeStatModal === 'purchases' && (
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {myReservedItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveStatModal(null);
                      onSelectListing(item);
                    }}
                    className="w-full p-3 rounded-2xl bg-slate-50 hover:bg-indigo-50 text-left flex items-center justify-between cursor-pointer"
                  >
                    <span className="text-[13px] font-bold text-slate-800 truncate pr-2">
                      {item.title}
                    </span>
                    <span className="text-[12px] font-bold text-emerald-600 shrink-0">예약중</span>
                  </button>
                ))}
              </div>
            )}

            {activeStatModal === 'reviews' && (
              <div className="space-y-2.5 max-h-64 overflow-y-auto text-[13px]">
                <div className="p-3.5 rounded-2xl bg-slate-50">
                  <p className="font-bold text-slate-800 mb-1">항공기계 23학번</p>
                  <p className="text-slate-600">
                    &ldquo;7호관 로비에서 공강 시간에 딱 맞춰 나와주셨어요. 책 상태도 최상입니다!&rdquo;
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50">
                  <p className="font-bold text-slate-800 mb-1">컴정 22학번</p>
                  <p className="text-slate-600">
                    &ldquo;설명보다 훨씬 깨끗한 전공서적을 저렴하게 구해서 감사해요!&rdquo;
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
