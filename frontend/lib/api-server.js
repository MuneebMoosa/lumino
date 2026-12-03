import { cache } from 'react';
import { cookies } from 'next/headers';
import { connection } from 'next/server';

const base = process.env.LUMINO_API_URL || 'http://127.0.0.1:4000';

export async function serverApi(path, { admin = false, missing = false } = {}) {
  await connection();
  const headers = {};
  if (admin) {
    const session = (await cookies()).get('lumino.sid');
    if (session) headers.Cookie = `${session.name}=${encodeURIComponent(session.value)}`;
  }
  const endpoint = new URL(`/api/v1${path}`, base);
  const response = await fetch(endpoint, {
    cache: 'no-store', headers, signal: AbortSignal.timeout(5000),
  }).catch(cause => {
    throw new Error('Lumino API is unreachable. Start the Express server and check LUMINO_API_URL and /api/v1/health.', { cause });
  });
  if (missing && [401, 403, 404].includes(response.status)) return null;
  if (!response.ok) throw new Error(`Lumino API returned ${response.status}`);
  return response.json();
}

export const getSiteSettings = cache(() => serverApi('/settings'));
export const getTheme = async () => (await getSiteSettings()).theme;
export const getWhatsApp = async () => (await getSiteSettings()).whatsapp;
export const readSiteContent = async theme => (await getSiteSettings()).content[theme];
export const readOffer = async () => (await getSiteSettings()).offer;
