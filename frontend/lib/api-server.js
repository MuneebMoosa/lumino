import { cache } from 'react';
import { cookies } from 'next/headers';
import { connection } from 'next/server';

const base = process.env.LUMINO_API_URL || 'http://127.0.0.1:4000';
export const catalogTag = 'lumino:catalog';
export const settingsTag = 'lumino:settings';

export async function serverApi(path, { admin = false, missing = false, tag } = {}) {
  const cached = !admin && tag && process.env.NODE_ENV === 'production' && process.env.LUMINO_SKIP_PRERENDER !== '1';
  if (!cached) await connection();
  const headers = {};
  if (admin) {
    const session = (await cookies()).get('lumino.sid');
    if (session) headers.Cookie = `${session.name}=${encodeURIComponent(session.value)}`;
  }
  const endpoint = new URL(`/api/v1${path}`, base);
  const response = await fetch(endpoint, {
    ...(cached ? { next: { revalidate: 3600, tags: [tag] } } : { cache: 'no-store' }),
    headers, signal: AbortSignal.timeout(5000),
  }).catch(cause => {
    throw new Error('Lumino API is unreachable. Start the Express server and check LUMINO_API_URL and /api/v1/health.', { cause });
  });
  if (missing && [401, 403, 404].includes(response.status)) return null;
  if (!response.ok) throw new Error(`Lumino API returned ${response.status}`);
  return response.json();
}

export const getSiteSettings = cache(() => serverApi('/settings', { tag: settingsTag }));
export const getTheme = async () => (await getSiteSettings()).theme;
export const getWhatsApp = async () => (await getSiteSettings()).whatsapp;
