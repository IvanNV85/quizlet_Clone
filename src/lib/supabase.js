import { createClient } from '@supabase/supabase-js';

const rawUrl = (
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  ''
).trim();

const rawKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();

let client = null;
let configError = '';

if (rawUrl || rawKey) {
  try {
    if (!rawUrl || !rawKey) {
      throw new Error('Thiếu URL hoặc Anon/Publishable Key của Supabase.');
    }
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Supabase URL phải bắt đầu bằng https://');
    }
    client = createClient(rawUrl, rawKey);
  } catch (err) {
    configError = `Cấu hình Supabase chưa hợp lệ (${err?.message || 'URL không đúng'}). Đang chạy tạm bằng lưu trữ cục bộ.`;
    client = null;
  }
}

export const supabase = client;
export const isSupabaseConfigured = Boolean(client);
export const supabaseConfigError = configError;
