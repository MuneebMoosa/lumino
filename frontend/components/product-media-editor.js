'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, LoaderCircle, X } from 'lucide-react';
import { clientApi } from '../lib/api-client.js';
import { useRouter } from 'next/navigation';

const types = [
  { key: 'main', label: 'Main image', accept: 'image/*', mime: /^image\//, max: 1, size: 8 },
  { key: 'secondary', label: 'Secondary images', accept: 'image/*', mime: /^image\//, max: 3, size: 8 },
  { key: 'video', label: 'Product video', accept: 'video/mp4,video/webm', mime: /^video\/(mp4|webm)$/, max: 1, size: 50 },
];

function savedMedia(product) {
  const images = product.images.map((image, index) => ({
    ...image, key: image.key ?? `seed-${index}`, name: image.alt || `Image ${index + 1}`,
  }));
  return { main: images.slice(0, 1), secondary: images.slice(1),
    video: product.video ? [{ ...product.video, name: 'Product video' }] : [] };
}

function ImageCropPreview({ file, main }) {
  const previews = useRef(null);

  useEffect(() => {
    const src = URL.createObjectURL(file);
    for (const image of previews.current.querySelectorAll('img')) image.src = src;
    return () => URL.revokeObjectURL(src);
  }, [file]);

  const views = [
    ['full', 'Full photo'],
    ...(main ? [['card', 'Product card crop']] : []),
    ['detail', 'Product page crop'],
  ];
  return <div ref={previews} className="media-crop-previews" role="group" aria-label={`Crop preview for ${file.name}`}>
    {views.map(([view, caption]) => <figure key={view}>
      <div className={`media-crop-frame ${view}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- The source is a local object URL. */}
        <img alt="" />
      </div>
      <figcaption>{caption}</figcaption>
    </figure>)}
  </div>;
}

export function ProductMediaEditor({ productId, product }) {
  const router = useRouter();
  const [media, setMedia] = useState(() => savedMedia(product));
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  function add(event, { key, label, max, size, mime }) {
    const files = Array.from(event.target.files);
    event.target.value = '';
    if (!files.length) return;
    const next = max === 1 ? files : [...(media[key] ?? []), ...files];
    if (next.length > max || files.some(file => !mime.test(file.type) || file.size > size * 1024 * 1024)) {
      setStatus(`${label}: up to ${max} supported files, ${size} MB each.`);
      return;
    }
    setMedia({ ...media, [key]: next });
    setStatus('');
  }

  function edit(key, index, direction) {
    const files = [...media[key]];
    if (direction) [files[index], files[index + direction]] = [files[index + direction], files[index]];
    else files.splice(index, 1);
    setMedia({ ...media, [key]: files });
    setStatus('');
  }

  async function save(event) {
    event.preventDefault();
    if (media.secondary?.length > 3) {
      setStatus('Remove extra secondary images before saving. The limit is three.');
      return;
    }
    setBusy(true);
    setStatus('');
    try {
      const body = new FormData();
      let index = 0;
      const reference = file => {
        if (!(file instanceof File)) return file.key;
        body.append('files', file);
        return `file-${index++}`;
      };
      body.set('manifest', JSON.stringify({
        images: [...media.main, ...media.secondary].map(reference),
        video: media.video[0] ? reference(media.video[0]) : null,
      }));
      setMedia(savedMedia(await clientApi(`/admin/products/${productId}/media`, { method: 'PUT', body })));
      router.refresh();
      setStatus('Product media saved.');
    } catch (error) {
      setStatus(error.message);
    } finally {
      setBusy(false);
    }
  }

  return <form className="panel admin-panel" onSubmit={save}>
    <h2>Product media</h2>
    <p className="muted">One main image, up to three secondary images, and one MP4 or WebM video.</p>
    <p className="muted">Compare the full photo with typical storefront crops before saving. The crop can vary by screen size.</p>
    <fieldset disabled={busy} className="admin-media-fields">
      {types.map(type => <div key={type.key}>
        <label>{type.label}<input type="file" accept={type.accept} multiple={type.max > 1} onChange={event => add(event, type)} /></label>
        <ol className="admin-file-list">{media[type.key].map((file, index, files) =>
          <li key={index}>
            <div className="admin-file-row">
              <span>{type.key === 'secondary' && `${index + 1}. `}{file.name}</span>
              {type.key === 'secondary' && <>
                <button type="button" aria-label={`Move ${file.name} earlier`} disabled={index === 0} onClick={() => edit(type.key, index, -1)}><ChevronUp aria-hidden="true" size={18} /></button>
                <button type="button" aria-label={`Move ${file.name} later`} disabled={index === files.length - 1} onClick={() => edit(type.key, index, 1)}><ChevronDown aria-hidden="true" size={18} /></button>
              </>}
              <button type="button" aria-label={`Remove ${file.name}`} onClick={() => edit(type.key, index, 0)}><X aria-hidden="true" size={18} /></button>
            </div>
            {type.key !== 'video' && file instanceof File && <ImageCropPreview file={file} main={type.key === 'main'} />}
          </li>)}</ol>
      </div>)}
      <button type="submit" className="btn media-save" aria-busy={busy}>
        {busy && <LoaderCircle className="media-save-spinner" size={18} aria-hidden="true" />}
        {busy ? 'Saving media…' : 'Save media'}
      </button>
    </fieldset>
    {(busy || status) && <p role="status">
      {busy ? 'Saving photos and videos. Keep this page open.' : status}
    </p>}
  </form>;
}

