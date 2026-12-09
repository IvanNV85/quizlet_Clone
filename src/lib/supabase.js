import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

let client = null;
let configError = '';

if (rawUrl || rawKey) {
  try {
    if (!rawUrl || !rawKey) {
      throw new Error('Thiếu VITE_SUPABASE_URL hoặc VITE_SUPABASE_ANON_KEY trong file .env.');
    }
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('VITE_SUPABASE_URL phải bắt đầu bằng https://');
    }
    client = createClient(rawUrl, rawKey);
  } catch (err) {
    configError = `Cấu hình Supabase trong .env chưa hợp lệ (${err?.message || 'URL không đúng'}). Đang chạy tạm bằng lưu trữ cục bộ.`;
    client = null;
  }
}

export const supabase = client;
export const isSupabaseConfigured = Boolean(client);
export const supabaseConfigError = configError;
