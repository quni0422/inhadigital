import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SEED_LISTINGS } from '../data/seedData';
import { Listing } from '../types/market';

const STORAGE_KEY_LISTINGS = 'inhatc_market_listings_v1';

export function createMarketSupabaseClient(url: string, anonKey: string): SupabaseClient | null {
  if (!url || !anonKey || url.includes('YOUR_SUPABASE_URL') || anonKey.includes('YOUR_SUPABASE_ANON_KEY')) {
    return null;
  }
  try {
    return createClient(url, anonKey, {
      auth: {
        persistSession: false,
      },
    });
  } catch {
    return null;
  }
}

export function loadLocalListings(): Listing[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LISTINGS);
    if (raw) {
      const parsed = JSON.parse(raw) as Listing[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  saveLocalListings(SEED_LISTINGS);
  return SEED_LISTINGS;
}

export function saveLocalListings(listings: Listing[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_LISTINGS, JSON.stringify(listings));
  } catch {
    // ignore quota errors
  }
}

function normalizeListingRow(row: Record<string, unknown>): Listing {
  return {
    id: String(row.id ?? `item-${Date.now()}`),
    title: String(row.title ?? '캠퍼스 물품'),
    price_krw: Number(row.price_krw ?? 0),
    original_price_krw: row.original_price_krw != null ? Number(row.original_price_krw) : null,
    category: String(row.category ?? '전공서적'),
    target_department: String(row.target_department ?? '전체 학과'),
    seller_name: String(row.seller_name ?? '인하학우'),
    seller_manner_score: Number(row.seller_manner_score ?? 4.35),
    campus_zone: String(row.campus_zone ?? '7호관 로비'),
    preferred_time: String(row.preferred_time ?? '공강 시간 협의'),
    urgency_badge: row.urgency_badge ? String(row.urgency_badge) : null,
    description: String(row.description ?? ''),
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    image_url: String(row.image_url ?? ''),
    like_count: Number(row.like_count ?? 0),
    chat_count: Number(row.chat_count ?? 0),
    status: (row.status as Listing['status']) || 'available',
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export async function fetchListingsWithFallback(client: SupabaseClient | null): Promise<{
  listings: Listing[];
  source: 'supabase' | 'local';
}> {
  const localListings = loadLocalListings();
  if (!client) {
    return { listings: localListings, source: 'local' };
  }

  try {
    const { data, error } = await client
      .from('listings')
      .select(
        'id, title, price_krw, original_price_krw, category, target_department, seller_name, seller_manner_score, campus_zone, preferred_time, urgency_badge, description, tags, image_url, like_count, chat_count, status, created_at'
      )
      .order('created_at', { ascending: false })
      .limit(50);

    if (error || !data) {
      return { listings: localListings, source: 'local' };
    }

    const remoteListings = data.map((row) => normalizeListingRow(row as Record<string, unknown>));
    if (remoteListings.length === 0) {
      return { listings: localListings, source: 'local' };
    }

    // Merge remote listings first, then any local-only seed/user items not yet in remote
    const remoteIds = new Set(remoteListings.map((item) => item.id));
    const merged = [...remoteListings, ...localListings.filter((item) => !remoteIds.has(item.id))];
    saveLocalListings(merged);
    return { listings: merged, source: 'supabase' };
  } catch {
    return { listings: localListings, source: 'local' };
  }
}

export async function compressImageFile(file: File, maxDimension = 960, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('파일을 읽지 못했습니다.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('이미지 형식이 올바르지 않습니다.'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        try {
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function uploadItemPhotoWithFallback(
  client: SupabaseClient | null,
  compressedDataUrl: string
): Promise<string> {
  if (!client || !compressedDataUrl.startsWith('data:')) {
    return compressedDataUrl;
  }

  try {
    const blob = dataUrlToBlob(compressedDataUrl);
    const filePath = `items/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const { error: uploadError } = await client.storage.from('item-photos').upload(filePath, blob, {
      contentType: 'image/jpeg',
      upsert: false,
    });

    if (uploadError) {
      return compressedDataUrl;
    }

    const { data } = client.storage.from('item-photos').getPublicUrl(filePath);
    if (data?.publicUrl) {
      return data.publicUrl;
    }
    return compressedDataUrl;
  } catch {
    return compressedDataUrl;
  }
}

export type NewListingInput = Omit<Listing, 'id' | 'like_count' | 'chat_count' | 'status' | 'created_at'>;

export async function insertListingWithFallback(
  client: SupabaseClient | null,
  input: NewListingInput
): Promise<Listing> {
  const localFallbackItem: Listing = {
    ...input,
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    like_count: 0,
    chat_count: 0,
    status: 'available',
    created_at: new Date().toISOString(),
  };

  let created = localFallbackItem;

  if (client) {
    try {
      const payload = {
        title: input.title,
        price_krw: input.price_krw,
        original_price_krw: input.original_price_krw,
        category: input.category,
        target_department: input.target_department,
        seller_name: input.seller_name,
        seller_manner_score: input.seller_manner_score,
        campus_zone: input.campus_zone,
        preferred_time: input.preferred_time,
        urgency_badge: input.urgency_badge,
        description: input.description,
        tags: input.tags,
        image_url: input.image_url,
        like_count: 0,
        chat_count: 0,
        status: 'available',
      };

      const { data, error } = await client
        .from('listings')
        .insert(payload)
        .select(
          'id, title, price_krw, original_price_krw, category, target_department, seller_name, seller_manner_score, campus_zone, preferred_time, urgency_badge, description, tags, image_url, like_count, chat_count, status, created_at'
        )
        .single();

      if (!error && data) {
        created = normalizeListingRow(data as Record<string, unknown>);
      }
    } catch {
      // keep localFallbackItem
    }
  }

  const existing = loadLocalListings();
  const updated = [created, ...existing.filter((item) => item.id !== created.id)];
  saveLocalListings(updated);
  return created;
}

export async function syncListingUpdate(
  client: SupabaseClient | null,
  id: string,
  patch: Partial<Pick<Listing, 'like_count' | 'chat_count' | 'status' | 'campus_zone'>>
): Promise<void> {
  const existing = loadLocalListings();
  const updated = existing.map((item) => (item.id === id ? { ...item, ...patch } : item));
  saveLocalListings(updated);

  if (client && !id.startsWith('seed-') && !id.startsWith('local-')) {
    try {
      await client.from('listings').update(patch).eq('id', id);
    } catch {
      // silent fallback
    }
  }
}

export function formatKrw(amount: number): string {
  return `₩${amount.toLocaleString('ko-KR')}`;
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}분 전`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  return `${days}일 전`;
}
