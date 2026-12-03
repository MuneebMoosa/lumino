import { timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { catalogTag, settingsTag } from '../../../../lib/api-server.js';

export function POST(request) {
  const secret = process.env.REVALIDATION_SECRET;
  const authorization = Buffer.from(request.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret ?? ''}`);
  if (!secret || Buffer.byteLength(secret) < 32
    || authorization.length !== expected.length || !timingSafeEqual(authorization, expected)) {
    return new Response(null, { status: 401 });
  }

  const scope = request.nextUrl.searchParams.get('scope');
  if (scope !== 'catalog' && scope !== 'settings') return new Response(null, { status: 400 });

  revalidateTag(scope === 'catalog' ? catalogTag : settingsTag, { expire: 0 });
  // Settings and the shared cart/offer layout influence the rendered storefront.
  revalidatePath('/', 'layout');
  return new Response(null, { status: 204 });
}
