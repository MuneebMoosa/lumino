import { fail } from './http.js';

export function cloudinaryStorage(connection, folder, send = fetch) {
  if (!connection) return null;
  const config = new URL(connection);
  const account = config.hostname;
  const authorization = 'Basic ' + Buffer.from(
    `${decodeURIComponent(config.username)}:${decodeURIComponent(config.password)}`,
  ).toString('base64');
  const deliveryPrefix = `https://res.cloudinary.com/${account}/`;

  async function request(type, action, body) {
    try {
      const response = await send(`https://api.cloudinary.com/v1_1/${account}/${type}/${action}`, {
        method: 'POST', body, headers: { Authorization: authorization },
        signal: AbortSignal.timeout(action === 'upload' ? 90000 : 10000), redirect: 'error',
      });
      if (!response.ok) fail(502, 'Cloudinary could not save the media. Check your credentials and upload limits.');
      return await response.json();
    } catch (error) {
      if (error.publicMessage) throw error;
      fail(502, 'Could not reach Cloudinary. Try again.');
    }
  }

  async function remove(entry) {
    if (!entry.cloudinaryId || !entry.src.startsWith(deliveryPrefix)) {
      throw new Error('Cloudinary cleanup requires the original product environment.');
    }
    const type = entry.key.endsWith('.webp') ? 'image' : 'video';
    const result = await request(type, 'destroy', new URLSearchParams({
      public_id: entry.cloudinaryId, invalidate: 'true',
    }));
    if (!['ok', 'not found'].includes(result.result)) throw new Error('Cloudinary cleanup failed.');
  }

  async function store(contents, key, video) {
    const body = new FormData();
    const type = video ? 'video' : 'image';
    const format = key.split('.').at(-1);
    body.set('file', new Blob([contents], { type: `${type}/${format}` }), key);
    body.set('public_id', key.slice(0, key.lastIndexOf('.')));
    body.set('asset_folder', folder);
    body.set('overwrite', 'false');
    const result = await request(type, 'upload', body);
    if (typeof result.secure_url !== 'string' || !result.secure_url.startsWith(`${deliveryPrefix}${type}/upload/`)
      || typeof result.public_id !== 'string' || !result.public_id) {
      fail(502, 'Cloudinary returned an unexpected media response.');
    }
    return { src: result.secure_url, cloudinaryId: result.public_id };
  }

  return { store, remove };
}
