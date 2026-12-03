import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import multer from 'multer';
import sharp from 'sharp';
import { z } from 'zod';
import { fail, validate } from './http.js';

const MB = 1024 * 1024;
const keyPattern = /^[a-f0-9-]{36}\.(webp|mp4|webm)$/;
const uploadRef = z.string().regex(/^(?:file-[0-4]|[a-f0-9-]{36}\.(?:webp|mp4|webm)|seed-[0-3])$/);
const manifestSchema = z.strictObject({ images: z.array(uploadRef).max(4), video: uploadRef.nullable() });

export async function createMediaStorage(directory, cloudinary = null) {
  const temporary = join(directory, '.incoming');
  await mkdir(temporary, { recursive: true });
  const upload = multer({
    dest: temporary, limits: { files: 5, fields: 1, parts: 7, fileSize: 50 * MB, fieldSize: 2048 },
  }).array('files', 5);
  const remove = async entries => {
    const results = await Promise.allSettled(entries.filter(entry => keyPattern.test(entry?.key ?? ''))
      .map(async entry => {
        if (!entry.cloudinaryId) return rm(join(directory, entry.key), { force: true });
        if (!cloudinary) throw new Error('Cloudinary storage is not configured.');
        return cloudinary.remove(entry);
      }));
    const complete = results.every(result => result.status === 'fulfilled');
    if (!complete) console.error('An unused product media file could not be removed.');
    return complete;
  };

  async function store(file, video, alt) {
    if (!file || file.size > (video ? 50 : 8) * MB) fail(400, 'Choose an image up to 8 MB or a video up to 50 MB.');
    let contents;
    let extension;
    if (video) {
      contents = await readFile(file.path);
      if (file.mimetype === 'video/mp4' && contents.length > 24 && contents.toString('ascii', 4, 8) === 'ftyp') extension = 'mp4';
      if (file.mimetype === 'video/webm' && contents.length > 24 && contents.readUInt32BE(0) === 0x1a45dfa3
        && contents.subarray(0, 128).includes(Buffer.from('webm'))) extension = 'webm';
      if (!extension) fail(400, 'Choose a valid MP4 or WebM video.');
    } else {
      const formats = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'heif' };
      try {
        const image = sharp(file.path, { limitInputPixels: 24000000, animated: false });
        const metadata = await image.metadata();
        if (formats[file.mimetype] !== metadata.format) fail(400, 'The image format does not match its file type.');
        contents = await image.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
      } catch {
        fail(400, 'Choose a valid JPEG, PNG, WebP, GIF, or AVIF image.');
      }
      extension = 'webp';
    }
    const key = `${randomUUID()}.${extension}`;
    let location;
    if (cloudinary) location = await cloudinary.store(contents, key, video);
    else {
      await writeFile(join(directory, key), contents, { flag: 'wx' });
      location = { src: `/api/v1/media/${key}` };
    }
    return { ...location, key, ...(video ? {} : { alt }) };
  }

  async function save(product, body, files) {
    const created = [];
    try {
      let raw;
      try { raw = JSON.parse(body?.manifest); } catch { fail(400, 'Invalid product media list.'); }
      const { images, video } = validate(manifestSchema, raw);
      const references = images.concat(video ?? []);
      if (new Set(references).size !== references.length || references.filter(key => key.startsWith('file-')).length !== files.length) {
        fail(400, 'Each upload must appear once in the media list.');
      }
      const previous = [...product.images, ...(product.video ? [product.video] : [])];
      async function entry(key, isVideo, index) {
        if (!key.startsWith('file-')) {
          const matches = isVideo ? [product.video] : product.images;
          const existing = matches.find((item, i) => item && (item.key || `seed-${i}`) === key);
          if (!existing) fail(400, 'This product no longer has the selected media.');
          return existing;
        }
        const item = await store(files[Number(key.slice(5))], isVideo, `${product.name} · product image ${index + 1}`);
        created.push(item);
        return item;
      }
      const next = [];
      for (const key of images) next.push(await entry(key, false, next.length));
      product.images = next;
      product.video = video ? await entry(video, true, 0) : undefined;
      await product.save();
      await remove(previous.filter(item => !references.includes(item.key)));
    } catch (error) {
      await remove(created);
      throw error;
    } finally {
      await Promise.allSettled(files.map(file => rm(file.path, { force: true })));
    }
  }
  return { upload, save, remove };
}
