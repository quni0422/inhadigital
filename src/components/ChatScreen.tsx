import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  CalendarCheck,
  Camera,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Handshake,
  ImagePlus,
  Lock,
  MapPin,
  MoreVertical,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { compressImageFile, formatKrw } from '../lib/supabase';
import { ChatRoom } from '../types/market';
import { ProductVisual } from './ProductVisual';

interface ChatScreenProps {
  rooms: ChatRoom[];
  activeRoomId: string;
  onSelectRoom: (roomId: string) => void;
  onBack: () => void;
  onSendMessage: (roomId: string, payload: { text?: string; imageUrl?: string }) => void;
  onConfirmSchedule: (roomId: string) => void;
}

const QUICK_REPLIES = [
  '지금 7호관 앞이에요!',
  '도서관 로비에 도착했습니다',
  '5분 뒤 도착 예정입니다',
];

export const ChatScreen: React.FC<ChatScreenProps> = ({
  rooms,
  activeRoomId,
  onSelectRoom,
  onBack,
  onSendMessage,
  onConfirmSchedule,
}) => {
  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0];
  const [text, setText] = useState('');
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);
  const [roomSwitcherOpen, setRoomSwitcherOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isSendingPhoto, setIsSendingPhoto] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeRoom?.messages.length, activeRoom?.scheduleMatch.confirmed]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2400);
  };

  if (!activeRoom) {
    return null;
  }

  const handleSendText = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSendMessage(activeRoom.id, { text: trimmed });
    setText('');
  };

  const handleQuickReply = (msg: string) => {
    onSendMessage(activeRoom.id, { text: msg });
  };

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsSendingPhoto(true);
    try {
      const compressed = await compressImageFile(file, 900, 0.78);
      onSendMessage(activeRoom.id, { imageUrl: compressed });
      setPhotoSheetOpen(false);
    } catch {
      showToast('사진을 전송하지 못했습니다.');
    } finally {
      setIsSendingPhoto(false);
      e.target.value = '';
    }
  };

  return (
    <div className="min-h-dvh bg-[#F6F7FB] flex flex-col">
      {/* Top Partner Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-100">
        <div className="max-w-2xl mx-auto px-3 h-15 flex items-center justify-between gap-2 relative">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="뒤로 가기"
              className="min-w-[44px] min-h-[44px] -ml-1 flex items-center justify-center rounded-full text-slate-800 hover:bg-slate-100 shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-700 shrink-0">
              {activeRoom.partnerName.slice(0, 2)}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-[15px] font-bold text-slate-900 truncate">
                  {activeRoom.partnerName}
                </span>
                {activeRoom.partnerVerified && (
                  <ShieldCheck className="w-4 h-4 text-emerald-500 fill-emerald-500/15 shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-slate-500 truncate">{activeRoom.partnerDepartment}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span className="px-2.5 py-1 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[11px] font-bold tabular-nums">
              {activeRoom.partnerManner}
            </span>
            <button
              type="button"
              onClick={() => showToast('안심번호 캠퍼스 통화 기능은 직거래 약속 확정 후 활성화됩니다.')}
              aria-label="안심 통화"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Phone className="w-4.5 h-4.5" />
            </button>
            <button
              type="button"
              onClick={() => setRoomSwitcherOpen((prev) => !prev)}
              aria-label="채팅방 목록 및 메뉴"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <MoreVertical className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Room Switcher Popover */}
          {roomSwitcherOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setRoomSwitcherOpen(false)} />
              <div className="absolute right-3 top-14 z-40 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 p-2">
                <p className="px-2.5 py-1.5 text-[11px] font-bold text-slate-400">
                  진행 중인 캠퍼스 채팅 ({rooms.length})
                </p>
                {rooms.map((room) => (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => {
                      onSelectRoom(room.id);
                      setRoomSwitcherOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer ${
                      room.id === activeRoom.id ? 'bg-indigo-50 text-[#4F46E5]' : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold truncate">{room.partnerName}</p>
                      <p className="text-[11px] text-slate-500 truncate">{room.listingTitle}</p>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Listing Context Sub-Bar */}
        <div className="border-t border-slate-100 bg-white">
          <div className="max-w-2xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/70 shrink-0">
                <ProductVisual
                  imageUrl={activeRoom.listingImageUrl}
                  title={activeRoom.listingTitle}
                  compact
                />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-slate-700 truncate">
                  {activeRoom.listingTitle}
                </p>
                <p className="text-[15px] font-extrabold text-slate-950 tabular-nums">
                  {formatKrw(activeRoom.listingPriceKrw)}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#4F46E5] text-white text-[11px] font-bold whitespace-nowrap shrink-0">
              <Lock className="w-3 h-3" />
              {activeRoom.listingStatus === 'reserved'
                ? '예약중 (안심결제 보관완료)'
                : '거래 가능'}
            </span>
          </div>
        </div>

        {/* Cool-trade Info Strip */}
        <div className="bg-[#EEF0FF] border-t border-indigo-100/70">
          <div className="max-w-2xl mx-auto px-4 py-2.5 flex items-start gap-2 text-[12px] text-[#3730A3] leading-snug">
            <Handshake className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" />
            <p>
              인하공전 학우의 <span className="font-bold">95%</span>가 공강 10분을 활용해{' '}
              <span className="font-bold">3분</span> 만에 쿨거래를 완료합니다. 부담 없이 약속을 잡아보세요!
            </p>
          </div>
        </div>
      </header>

      {/* Chat Messages Area */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 pt-4 pb-36 space-y-4">
        {activeRoom.messages.map((msg, idx) => {
          const isMe = msg.sender === 'me';
          const isSystem = msg.sender === 'system';

          return (
            <React.Fragment key={msg.id}>
              {isSystem ? (
                <div className="flex justify-center">
                  <span className="px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[12px] font-semibold">
                    {msg.text}
                  </span>
                </div>
              ) : (
                <div className={`flex items-end gap-1.5 ${isMe ? 'justify-end' : 'justify-start'}`}>
                  {isMe && (
                    <span className="text-[11px] text-slate-400 tabular-nums shrink-0 mb-1">
                      {msg.timestamp}
                    </span>
                  )}

                  <div
                    className={`max-w-[76%] rounded-2xl overflow-hidden ${
                      msg.imageUrl
                        ? 'p-1.5 bg-white border border-slate-200 shadow-xs'
                        : isMe
                        ? 'bg-[#4F46E5] text-white rounded-br-sm px-4 py-3 shadow-xs'
                        : 'bg-white text-slate-800 border border-slate-100 rounded-bl-sm px-4 py-3 shadow-xs'
                    }`}
                  >
                    {msg.imageUrl ? (
                      <img
                        src={msg.imageUrl}
                        alt="전송된 물품 실물 사진"
                        className="max-h-64 w-auto rounded-xl object-cover"
                      />
                    ) : (
                      <p className="text-[14px] leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    )}
                  </div>

                  {!isMe && (
                    <span className="text-[11px] text-slate-400 tabular-nums shrink-0 mb-1">
                      {msg.timestamp}
                    </span>
                  )}
                </div>
              )}

              {/* Render Schedule Match Card right after the 2nd message matching 5.chat.png */}
              {idx === 1 && (
                <div className="bg-white rounded-3xl p-4 border border-indigo-100 shadow-sm">
                  <div className="flex items-center gap-2.5 mb-3.5">
                    <span className="w-8 h-8 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                      <Calendar className="w-4.5 h-4.5" />
                    </span>
                    <h2 className="text-[15px] font-bold text-slate-900">
                      두 학우님의 공강 시간표가 일치합니다!
                    </h2>
                  </div>

                  <div className="bg-[#EEF2FF]/75 rounded-2xl p-3.5 space-y-2 mb-3.5">
                    <div className="flex items-center gap-2 text-[13px] font-bold text-[#3730A3]">
                      <Clock className="w-4 h-4 text-[#4F46E5] shrink-0" />
                      <span className="tabular-nums">{activeRoom.scheduleMatch.slotLabel}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[12px] font-medium text-[#4338CA]">
                      <MapPin className="w-4 h-4 text-[#4F46E5] shrink-0" />
                      <span>추천 안심존: {activeRoom.scheduleMatch.recommendedZone}</span>
                    </div>
                  </div>

                  {activeRoom.scheduleMatch.confirmed ? (
                    <div className="w-full h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[14px] flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>직거래 약속 확정 완료! (캘린더 등록됨)</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onConfirmSchedule(activeRoom.id)}
                      className="w-full h-12 rounded-2xl bg-[#FF5A36] hover:bg-[#EA4B28] text-white font-bold text-[14px] shadow-md shadow-[#FF5A36]/20 flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <CalendarCheck className="w-4.5 h-4.5" />
                      <span>이 시간으로 직거래 약속 확정하기</span>
                    </button>
                  )}
                </div>
              )}
            </React.Fragment>
          );
        })}
        <div ref={messagesEndRef} />
      </main>

      {/* Hidden inputs for real camera & gallery photo sending */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handlePhotoFile}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoFile}
      />

      {/* Toast */}
      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* Bottom Composer Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 pb-safe">
        <div className="max-w-2xl mx-auto px-3 pt-2.5 pb-2.5">
          {/* Quick Reply Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2.5">
            {QUICK_REPLIES.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => handleQuickReply(reply)}
                className="min-h-[34px] px-3.5 rounded-full bg-slate-50 border border-slate-200 text-[12px] font-semibold text-slate-700 hover:bg-indigo-50 hover:text-[#4F46E5] hover:border-indigo-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                {reply}
              </button>
            ))}
          </div>

          {/* Input Row */}
          <form onSubmit={handleSendText} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPhotoSheetOpen(true)}
              aria-label="사진 촬영 또는 전송"
              className="w-11 h-11 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Plus className="w-5 h-5" />
            </button>

            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="메시지를 입력하세요..."
              className="flex-1 min-w-0 h-11 rounded-full bg-slate-100 px-4 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/30"
            />

            <button
              type="submit"
              aria-label="메시지 전송"
              className="w-11 h-11 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white flex items-center justify-center shrink-0 shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              <Send className="w-4.5 h-4.5 -ml-0.5" />
            </button>
          </form>
        </div>
      </div>

      {/* Photo Send Sheet */}
      {photoSheetOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[16px] font-bold text-slate-900">물품 실물 사진 전송</h3>
              <button
                type="button"
                onClick={() => setPhotoSheetOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isSendingPhoto}
                onClick={() => cameraInputRef.current?.click()}
                className="h-24 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-[#4F46E5] flex flex-col items-center justify-center gap-2 font-bold text-[13px] cursor-pointer"
              >
                <Camera className="w-6 h-6" />
                <span>카메라로 촬영</span>
              </button>
              <button
                type="button"
                disabled={isSendingPhoto}
                onClick={() => galleryInputRef.current?.click()}
                className="h-24 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex flex-col items-center justify-center gap-2 font-bold text-[13px] cursor-pointer"
              >
                <ImagePlus className="w-6 h-6" />
                <span>앨범에서 선택</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
