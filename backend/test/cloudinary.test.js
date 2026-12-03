import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { cloudinaryStorage } from '../src/cloudinary.js';
import { createMediaStorage } from '../src/media.js';

test('configured media storage uploads an optimized image and retains existing local assets', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'lumino-cloudinary-'));
  const requests = [];
  const cloudinary = cloudinaryStorage('cloudinary://example-key:example-secret@test-cloud', 'lumino/products', async (url, options) => {
    requests.push({ url, ...options });
    if (url.endsWith('/destroy')) return Response.json({ result: 'ok' });
    const publicId = options.body.get('public_id');
    return Response.json({
      public_id: publicId, secure_url: `https://res.cloudinary.com/test-cloud/image/upload/${publicId}.webp`,
    });
  });
  try {
    const media = await createMediaStorage(directory, cloudinary);
    const localKey = '11111111-1111-1111-1111-111111111111.webp';
    const product = { name: 'Lights', images: [{ src: `/api/v1/media/${localKey}`, key: localKey }], async save() {} };
    const path = join(directory, 'fixture.png');
    const image = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#ffddaa' } }).png().toBuffer();
    await writeFile(path, image);
    await media.save(product, { manifest: JSON.stringify({ images: [localKey, 'file-0'], video: null }) },
      [{ path, size: image.length, mimetype: 'image/png' }]);
    assert.equal(product.images[0].key, localKey);
    assert.match(product.images[1].src, /^https:\/\/res\.cloudinary\.com\/test-cloud\/image\/upload\//);
    assert.equal(requests[0].body.get('asset_folder'), 'lumino/products');
    assert.equal(requests[0].body.get('file').type, 'image/webp');
    assert.match(requests[0].headers.Authorization, /^Basic /);
    const cloudId = product.images[1].cloudinaryId;
    await media.save(product, { manifest: JSON.stringify({ images: [localKey], video: null }) }, []);
    assert.equal(requests[1].body.get('public_id'), cloudId);
    assert.match(requests[1].url, /\/image\/destroy$/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('Cloudinary video uploads and deletion use the video endpoint', async () => {
  const urls = [];
  const cloudinary = cloudinaryStorage('cloudinary://example-key:example-secret@test-cloud', 'lumino/products', async (url, { body }) => {
    urls.push(url);
    return Response.json(url.endsWith('/upload')
      ? { public_id: body.get('public_id'), secure_url: 'https://res.cloudinary.com/test-cloud/video/upload/sample.mp4' }
      : { result: 'ok' });
  });
  const key = '11111111-1111-1111-1111-111111111111.mp4';
  const entry = await cloudinary.store(Buffer.from('fixture'), key, true);
  await cloudinary.remove({ ...entry, key });
  assert.deepEqual(urls.map(url => url.split('/').slice(-2).join('/')), ['video/upload', 'video/destroy']);
});
