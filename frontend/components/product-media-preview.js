'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Maximize, Play, X } from 'lucide-react';

export function ProductMediaPreview({ name, variant, tag, photo, images, video, children }) {
  const detail = variant === 'detail';
  const dialog = useRef(null);
  const [selected, setSelected] = useState(0);

  const items = [
    ...(photo ? [{ ...photo, label: 'Main image' }] : []),
    ...images.map((entry, index) => ({ ...entry, label: `Image ${index + 2}`, alt: entry.alt ?? `${name} · product image ${index + 2}` })),
    ...(video?.src ? [{ src: video.src, label: 'Video', video: true }] : []),
  ];
  const item = items[selected];
  const move = direction => setSelected(index => (index + direction + items.length) % items.length);

  function arrows() {
    return items.length > 1 && <>
      <button type="button" className="gallery-prev" aria-label="Previous media" onClick={() => move(-1)}><ChevronLeft aria-hidden="true" /></button>
      <button type="button" className="gallery-next" aria-label="Next media" onClick={() => move(1)}><ChevronRight aria-hidden="true" /></button>
    </>;
  }

  return <div className="product-gallery">
    <div className={`product-media ${variant}`}>
      {item?.video ? <video className="gallery-video" src={item.src} controls preload="metadata" aria-label={`${name} video`} />
        : selected > 0
          ? <Image src={item.src} alt={item.alt} fill unoptimized sizes={detail ? '50vw' : '33vw'} />
          : children}
      {tag && <span className="tag">{tag}</span>}
      {detail && arrows()}
      {detail && item && !item.video && <button type="button" className="gallery-expand" aria-label="Enlarge image" onClick={() => dialog.current.showModal()}><Maximize aria-hidden="true" size={18} /></button>}
    </div>
    {detail && (items.length > 1 || item?.video) && <div className="media-gallery-controls">
      {items.map((entry, index) => <button type="button" key={entry.src} aria-label={entry.label} aria-pressed={selected === index}
        onClick={() => setSelected(index)}>{entry.video ? <><Play aria-hidden="true" size={18} /> Video</>
          : <Image src={entry.src} alt="" fill unoptimized sizes="72px" />}</button>)}
    </div>}
    {detail && <dialog ref={dialog} className="gallery-dialog" aria-label="Enlarged product image"
      onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          move(event.key === 'ArrowLeft' ? -1 : 1);
        }
      }}>
      <button type="button" className="gallery-close" aria-label="Close enlarged view" onClick={() => dialog.current.close()}><X aria-hidden="true" /></button>
      {item?.video ? null : item && <Image src={item.src} alt={item.alt} fill unoptimized sizes="90vw" />}
      {item?.video && <button className="btn gallery-view-video" onClick={() => dialog.current.close()}>View video on product page</button>}
      {arrows()}
    </dialog>}
  </div>;
}

