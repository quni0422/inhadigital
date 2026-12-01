import { useEffect, useMemo, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { CampusMapScreen } from './components/CampusMapScreen';
import { ChatScreen } from './components/ChatScreen';
import { EnrollItemScreen } from './components/EnrollItemScreen';
import { HomeMarketScreen } from './components/HomeMarketScreen';
import { ItemDetailScreen } from './components/ItemDetailScreen';
import { MyInhaScreen } from './components/MyInhaScreen';
import { OnboardingScreen } from './components/OnboardingScreen';
import {
  INITIAL_CHAT_ROOMS,
  INITIAL_DRAFTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_USER_PROFILE,
  SEED_LISTINGS,
} from './data/seedData';
import {
  createMarketSupabaseClient,
  fetchListingsWithFallback,
  loadLocalListings,
  saveLocalListings,
  syncListingUpdate,
} from './lib/supabase';
import {
  CampusNotification,
  ChatRoom,
  DraftListing,
  Listing,
  TabId,
  UserProfile,
} from './types/market';

const SUPABASE_URL = 'https://oijeuttgpkabcrvhgmkk.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_odsUo8GAKILSycKCqj0q8w_0d_JoSN0';

const STORAGE_KEYS = {
  VERIFIED: 'inhatc_verified_v1',
  LIKED_IDS: 'inhatc_liked_ids_v1',
  CHAT_ROOMS: 'inhatc_chat_rooms_v1',
  DRAFTS: 'inhatc_drafts_v1',
  PROFILE: 'inhatc_profile_v1',
};

function loadJsonFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const supabaseClient = useMemo(
    () => createMarketSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY),
    []
  );

  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.VERIFIED) !== 'true';
    } catch {
      return true;
    }
  });

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [previousTab, setPreviousTab] = useState<TabId>('home');
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);

  const [listings, setListings] = useState<Listing[]>(() => {
    const initial = loadLocalListings();
    return initial.length > 0 ? initial : SEED_LISTINGS;
  });

  const [likedIds, setLikedIds] = useState<string[]>(() =>
    loadJsonFromStorage<string[]>(STORAGE_KEYS.LIKED_IDS, [])
  );

  const [chatRooms, setChatRooms] = useState<ChatRoom[]>(() =>
    loadJsonFromStorage<ChatRoom[]>(STORAGE_KEYS.CHAT_ROOMS, INITIAL_CHAT_ROOMS)
  );
  const [activeRoomId, setActiveRoomId] = useState<string>(
    INITIAL_CHAT_ROOMS[0].id
  );

  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    loadJsonFromStorage<UserProfile>(STORAGE_KEYS.PROFILE, INITIAL_USER_PROFILE)
  );

  const [drafts, setDrafts] = useState<DraftListing[]>(() =>
    loadJsonFromStorage<DraftListing[]>(STORAGE_KEYS.DRAFTS, INITIAL_DRAFTS)
  );

  const [notifications, setNotifications] = useState<CampusNotification[]>(
    INITIAL_NOTIFICATIONS
  );

  const [globalToast, setGlobalToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setGlobalToast(msg);
    window.setTimeout(() => setGlobalToast(null), 2600);
  };

  // Load listings from Supabase with automatic localStorage/seed fallback
  useEffect(() => {
    let active = true;
    fetchListingsWithFallback(supabaseClient).then(({ listings: fetched }) => {
      if (active && fetched.length > 0) {
        setListings(fetched);
      }
    });
    return () => {
      active = false;
    };
  }, [supabaseClient]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LIKED_IDS, JSON.stringify(likedIds));
    } catch {
      // ignore
    }
  }, [likedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CHAT_ROOMS, JSON.stringify(chatRooms));
    } catch {
      // ignore
    }
  }, [chatRooms]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(drafts));
    } catch {
      // ignore
    }
  }, [drafts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(userProfile));
    } catch {
      // ignore
    }
  }, [userProfile]);

  const selectedListing = useMemo(
    () => listings.find((item) => item.id === selectedListingId) || null,
    [listings, selectedListingId]
  );

  const handleOnboardingComplete = ({
    method,
    studentId,
    studentCardPreviewUrl,
  }: {
    method: 'webmail' | 'student_card';
    studentId: string;
    studentCardPreviewUrl?: string;
  }) => {
    const idPrefix = studentId.length >= 4 ? `${studentId.slice(2, 4)}학번` : '23학번';
    setUserProfile((prev) => ({
      ...prev,
      isVerified: true,
      verificationMethod: method,
      studentEmail: `${studentId}@itc.ac.kr`,
      studentIdPrefix: prev.studentIdPrefix || idPrefix,
      studentCardPreviewUrl: studentCardPreviewUrl || prev.studentCardPreviewUrl,
    }));
    try {
      localStorage.setItem(STORAGE_KEYS.VERIFIED, 'true');
    } catch {
      // ignore
    }
    setShowOnboarding(false);
    setActiveTab('home');
    showToast('인하공전 재학생 인증이 완료되었습니다!');
  };

  const handleSelectTab = (tab: TabId) => {
    setSelectedListingId(null);
    if (tab !== 'enroll' && tab !== 'chat') {
      setPreviousTab(tab);
    } else if (activeTab !== 'enroll' && activeTab !== 'chat') {
      setPreviousTab(activeTab);
    }
    setActiveTab(tab);
  };

  const handleOpenListing = (listing: Listing) => {
    setSelectedListingId(listing.id);
  };

  const handleToggleLike = (listingId: string) => {
    const alreadyLiked = likedIds.includes(listingId);
    const nextLikedIds = alreadyLiked
      ? likedIds.filter((id) => id !== listingId)
      : [...likedIds, listingId];
    setLikedIds(nextLikedIds);

    let nextCount = 0;
    setListings((prev) => {
      const updated = prev.map((item) => {
        if (item.id !== listingId) return item;
        nextCount = Math.max(0, item.like_count + (alreadyLiked ? -1 : 1));
        return { ...item, like_count: nextCount };
      });
      saveLocalListings(updated);
      return updated;
    });

    syncListingUpdate(supabaseClient, listingId, { like_count: nextCount });
  };

  const handleOpenChatFromListing = (listing: Listing, selectedZone: string) => {
    const existing = chatRooms.find((r) => r.listingId === listing.id);
    if (existing) {
      setActiveRoomId(existing.id);
    } else {
      const newRoom: ChatRoom = {
        id: `room-${listing.id}`,
        listingId: listing.id,
        listingTitle: listing.title,
        listingPriceKrw: listing.price_krw,
        listingImageUrl: listing.image_url,
        listingStatus: listing.status,
        partnerName: listing.seller_name,
        partnerDepartment: listing.target_department || '인하공전 학우',
        partnerManner: `${listing.seller_manner_score.toFixed(2)} A+`,
        partnerVerified: true,
        scheduleMatch: {
          slotLabel: listing.preferred_time || '오늘 화요일 13:15 ~ 13:40 (점심시간)',
          recommendedZone: selectedZone || listing.campus_zone,
          confirmed: false,
        },
        messages: [
          {
            id: `m-${Date.now()}-1`,
            sender: 'other',
            text: '안녕하세요 학우님! 오늘 혹시 캠퍼스 직거래 가능하신가요?',
            timestamp: '방금',
          },
          {
            id: `m-${Date.now()}-2`,
            sender: 'me',
            text: '네! 오늘 공강 시간에 직거래 가능합니다.',
            timestamp: '방금',
          },
        ],
      };
      setChatRooms((prev) => [newRoom, ...prev]);
      setActiveRoomId(newRoom.id);

      // Increment chat_count
      setListings((prev) => {
        const updated = prev.map((item) =>
          item.id === listing.id ? { ...item, chat_count: item.chat_count + 1 } : item
        );
        saveLocalListings(updated);
        return updated;
      });
      syncListingUpdate(supabaseClient, listing.id, { chat_count: listing.chat_count + 1 });
    }

    setSelectedListingId(null);
    setPreviousTab(activeTab);
    setActiveTab('chat');
  };

  const handleReserveItem = async (listingId: string, selectedZone: string) => {
    setListings((prev) => {
      const updated = prev.map((item) =>
        item.id === listingId
          ? { ...item, status: 'reserved' as const, campus_zone: selectedZone }
          : item
      );
      saveLocalListings(updated);
      return updated;
    });

    setChatRooms((prev) =>
      prev.map((room) =>
        room.listingId === listingId
          ? {
              ...room,
              listingStatus: 'reserved',
              scheduleMatch: { ...room.scheduleMatch, recommendedZone: selectedZone },
            }
          : room
      )
    );

    await syncListingUpdate(supabaseClient, listingId, {
      status: 'reserved',
      campus_zone: selectedZone,
    });
  };

  const handleSendMessage = (
    roomId: string,
    payload: { text?: string; imageUrl?: string }
  ) => {
    const now = new Date();
    const timestamp = `${now.getHours().toString().padStart(2, '0')}:${now
      .getMinutes()
      .toString()
      .padStart(2, '0')}`;

    setChatRooms((prev) =>
      prev.map((room) => {
        if (room.id !== roomId) return room;
        return {
          ...room,
          messages: [
            ...room.messages,
            {
              id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              sender: 'me',
              text: payload.text,
              imageUrl: payload.imageUrl,
              timestamp,
            },
          ],
        };
      })
    );
  };

  const handleConfirmSchedule = (roomId: string) => {
    setChatRooms((prev) =>
      prev.map((room) => {
        if (room.id !== roomId) return room;
        return {
          ...room,
          scheduleMatch: { ...room.scheduleMatch, confirmed: true },
          messages: [
            ...room.messages,
            {
              id: `sys-${Date.now()}`,
              sender: 'system',
              text: `${room.scheduleMatch.slotLabel} · ${room.scheduleMatch.recommendedZone} 약속이 확정되었습니다!`,
              timestamp: '방금',
            },
          ],
        };
      })
    );
    showToast('공강 직거래 약속이 확정되었습니다!');
  };

  const handleItemCreated = (created: Listing) => {
    setListings((prev) => {
      const updated = [created, ...prev.filter((item) => item.id !== created.id)];
      saveLocalListings(updated);
      return updated;
    });
    setActiveTab('home');
    setSelectedListingId(null);
    showToast('물품이 인하공전 마켓에 등록되었습니다!');
  };

  const handleSaveDraft = (draft: DraftListing) => {
    setDrafts((prev) => [draft, ...prev]);
    showToast('작성 중인 글이 임시저장되었습니다.');
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  if (showOnboarding) {
    return (
      <OnboardingScreen
        onComplete={handleOnboardingComplete}
        onBack={() => setShowOnboarding(false)}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-[#F6F7FB] text-slate-900">
      {globalToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-xl whitespace-nowrap">
          {globalToast}
        </div>
      )}

      {selectedListing ? (
        <ItemDetailScreen
          listing={selectedListing}
          isLiked={likedIds.includes(selectedListing.id)}
          onBack={() => setSelectedListingId(null)}
          onToggleLike={handleToggleLike}
          onOpenChat={handleOpenChatFromListing}
          onReserveItem={handleReserveItem}
        />
      ) : activeTab === 'enroll' ? (
        <EnrollItemScreen
          supabaseClient={supabaseClient}
          userProfile={userProfile}
          drafts={drafts}
          onClose={() => setActiveTab(previousTab || 'home')}
          onSaveDraft={handleSaveDraft}
          onItemCreated={handleItemCreated}
        />
      ) : activeTab === 'chat' ? (
        <ChatScreen
          rooms={chatRooms}
          activeRoomId={activeRoomId}
          onSelectRoom={setActiveRoomId}
          onBack={() => setActiveTab(previousTab || 'home')}
          onSendMessage={handleSendMessage}
          onConfirmSchedule={handleConfirmSchedule}
        />
      ) : activeTab === 'map' ? (
        <>
          <CampusMapScreen listings={listings} onSelectListing={handleOpenListing} />
          <BottomNav
            activeTab={activeTab}
            unreadChatCount={chatRooms.length}
            onSelectTab={handleSelectTab}
          />
        </>
      ) : activeTab === 'profile' ? (
        <>
          <MyInhaScreen
            userProfile={userProfile}
            listings={listings}
            onReopenOnboarding={() => setShowOnboarding(true)}
            onSelectListing={handleOpenListing}
          />
          <BottomNav
            activeTab={activeTab}
            unreadChatCount={chatRooms.length}
            onSelectTab={handleSelectTab}
          />
        </>
      ) : (
        <>
          <HomeMarketScreen
            listings={listings}
            notifications={notifications}
            onSelectListing={handleOpenListing}
            onOpenEnroll={() => handleSelectTab('enroll')}
            onMarkAllRead={handleMarkAllRead}
          />
          <BottomNav
            activeTab={activeTab}
            unreadChatCount={chatRooms.length}
            onSelectTab={handleSelectTab}
          />
        </>
      )}
    </div>
  );
}
