import React from 'react';
import { Home, Map, PlusSquare, MessageSquare, User } from 'lucide-react';
import { TabId } from '../types/market';

interface BottomNavProps {
  activeTab: TabId;
  unreadChatCount?: number;
  onSelectTab: (tab: TabId) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  unreadChatCount = 0,
  onSelectTab,
}) => {
  const items: Array<{ id: TabId; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'home', label: '홈', icon: Home },
    { id: 'map', label: '캠퍼스 지도', icon: Map },
    { id: 'enroll', label: '물품 등록', icon: PlusSquare },
    { id: 'chat', label: '채팅', icon: MessageSquare },
    { id: 'profile', label: '내 정보', icon: User },
  ];

  return (
    <nav
      aria-label="하단 주 메뉴"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 pb-safe"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-5 items-center h-16">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                isActive ? 'text-[#4F46E5]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div className="relative">
                <Icon className={`w-[22px] h-[22px] ${isActive ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                {item.id === 'chat' && unreadChatCount > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#FF5A36] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadChatCount}
                  </span>
                )}
              </div>
              <span className={`text-[11px] leading-none whitespace-nowrap ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
