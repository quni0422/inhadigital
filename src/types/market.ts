export type TabId = 'home' | 'map' | 'enroll' | 'chat' | 'profile';

export type ListingStatus = 'available' | 'reserved' | 'sold';

export interface Listing {
  id: string;
  title: string;
  price_krw: number;
  original_price_krw: number | null;
  category: string;
  target_department: string;
  seller_name: string;
  seller_manner_score: number;
  campus_zone: string;
  preferred_time: string;
  urgency_badge: string | null;
  description: string;
  tags: string[];
  image_url: string;
  like_count: number;
  chat_count: number;
  status: ListingStatus;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'other' | 'system';
  text?: string;
  imageUrl?: string;
  timestamp: string;
}

export interface ScheduleMatch {
  slotLabel: string;
  recommendedZone: string;
  confirmed: boolean;
}

export interface ChatRoom {
  id: string;
  listingId: string;
  listingTitle: string;
  listingPriceKrw: number;
  listingImageUrl: string;
  listingStatus: ListingStatus;
  partnerName: string;
  partnerDepartment: string;
  partnerManner: string;
  partnerVerified: boolean;
  scheduleMatch: ScheduleMatch;
  messages: ChatMessage[];
}

export interface UserProfile {
  nickname: string;
  maskedName: string;
  department: string;
  studentIdPrefix: string;
  studentEmail: string;
  verifiedDate: string;
  mannerScore: number;
  mannerGrade: string;
  topPercentile: string;
  salesCount: number;
  purchaseCount: number;
  reviewCount: number;
  isVerified: boolean;
  verificationMethod: 'webmail' | 'student_card';
  studentCardPreviewUrl?: string;
}

export interface DraftListing {
  id: string;
  title: string;
  category: string;
  targetDepartment: string;
  price: string;
  negotiable: boolean;
  description: string;
  zones: string[];
  times: string[];
  images: string[];
  savedAt: string;
}

export interface CampusNotification {
  id: string;
  title: string;
  body: string;
  timeAgo: string;
  unread: boolean;
}
