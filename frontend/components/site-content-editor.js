'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { contentLimits, offerLimits } from '../lib/content-settings.js';
import { clientApi } from '../lib/api-client.js';

const labels = {
  headline: 'Hero headline ending', caption: 'Hero caption', shopLabel: 'Shop button',
  featuredLabel: 'Featured label', featuredHeading: 'Featured heading',
  offerText: 'Banner text', offerLinkLabel: 'Banner link label',
};

export function SiteContentEditor({ theme, initialContent, products }) {
  const router = useRouter();
  const [status, setStatus] = useState('');
  const offer = !theme;
  const limits = offer ? offerLimits : contentLimits;
  const fields = Object.keys(limits);

  async function save(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const changes = Object.fromEntries(fields.map(name => [name, values.get(name).trim()]));
    if (offer) {
      changes.offerEnabled = values.has('offerEnabled');
      changes.offerProduct = values.get('offerProduct');
    }
    try {
      await clientApi('/admin/settings', { method: 'PATCH', body: offer ? { offer: changes } : { content: { [theme]: changes } } });
    } catch (error) { setStatus(error.message); return; }
    setStatus(offer ? 'Offer saved for both themes.' : 'Homepage content saved.');
    router.refresh();
  }

  function field(name) {
    const props = { name, defaultValue: initialContent[name], maxLength: limits[name], required: true };
    return <label key={name}>{labels[name]}{name === 'caption' ? <textarea {...props} rows={3} /> : <input {...props} />}</label>;
  }

  return <form className="panel admin-panel" onSubmit={save} onInput={() => setStatus('')}>
    {offer ? <>
      <label className="offer-toggle"><input type="checkbox" name="offerEnabled" defaultChecked={initialContent.offerEnabled} /> Show offer banner</label>
      {fields.map(field)}
      <label>Promoted product<span className="select-field"><select name="offerProduct" defaultValue={initialContent.offerProduct}>
        <option value="all">All products on offer</option>
        {products.map(product => <option key={product.id} value={product.slug}>{product.name}</option>)}
      </select><ChevronDown size={16} aria-hidden="true" /></span></label>
      <p className="muted">Set the offer price for each item under Products.</p>
    </> : <>
      <p className="muted">Edit the copy for the {theme === 'christmas' ? 'Christmas' : 'Normal'} homepage.</p>
      {fields.slice(0, 2).map(field)}
      <details className="more-content"><summary>Button and featured section</summary>{fields.slice(2).map(field)}</details>
    </>}
    <button className="btn" type="submit">{offer ? 'Save offer' : 'Save content'}</button>
    {status && <p role="status">{status}</p>}
  </form>;
}

