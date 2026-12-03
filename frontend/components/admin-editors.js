'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { orderMessage } from '../lib/cart.js';
import { featureLimits, parseProductDetails, validNumber } from '../lib/editor-settings.js';
import { parseStock } from '../lib/stock-settings.js';
import { clientApi } from '../lib/api-client.js';

export function ProductDetailsEditor({ product }) {
  const router = useRouter();
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [customisable, setCustomisable] = useState(Boolean(product?.customisable));
  const [features, setFeatures] = useState(() =>
    (product?.specifications ?? []).map(([value, label], id) => ({ id, label, value })));
  const nextFeatureId = useRef(features.length);
  const featureToFocus = useRef(null);

  function addFeature() {
    const id = nextFeatureId.current++;
    featureToFocus.current = id;
    setFeatures(rows => [...rows, { id, label: '', value: '' }]);
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const values = form.getAll('feature-value');
    const fields = {
      name: form.get('name'),
      originalPrice: form.get('originalPrice'),
      discountedPrice: customisable ? '' : form.get('discountedPrice'),
      description: form.get('description'),
      specifications: form.getAll('feature-label').map((label, index) => [values[index], label]),
    };
    const details = parseProductDetails(fields);
    if (!details) {
      setStatus('Use whole-rupee prices and set any offer below the regular price. Each feature needs a unique label and a value.');
      return;
    }
    const stock = product ? product.stock : parseStock(form.get('stock'));
    if (stock === undefined) {
      setStatus('Enter a whole stock quantity from 0 to 999999.');
      return;
    }
    setSaving(true);
    try {
      const saved = await clientApi(`/admin/products${product ? '/' + product.id : ''}`, {
        method: product ? 'PUT' : 'POST',
        body: {
          ...details, ...(product ? {} : { stock }), shortDescription: form.get('shortDescription'),
          published: form.has('published'), featured: form.has('featured'), customisable,
        },
      });
      if (!product) {
        window.location.replace(`/admin/products/${saved.slug}`);
        return;
      }
      setStatus('Product details saved.');
      router.refresh();
    } catch (error) { setStatus(error.message); }
    finally { setSaving(false); }
  }

  return <form className="panel admin-panel" onSubmit={save}>
    <h2>Details</h2>
    <label>Product name<input name="name" defaultValue={product?.name} maxLength={90} required /></label>
    <label className="offer-toggle"><input type="checkbox" checked={customisable}
      onChange={event => setCustomisable(event.target.checked)} /> Customisable product</label>
    <label>{customisable ? 'Base price (₹)' : 'Price (₹)'}<input name="originalPrice" type="number" min="1" max="9999999"
      defaultValue={product?.originalPrice} required /></label>
    <label hidden={customisable}>Offer price (₹)<input name="discountedPrice" type="number" min="1" max="9999999"
      defaultValue={product?.discountedPrice ?? ''} disabled={customisable} /></label>
    {customisable && <p className="muted">Customers see the base price and request their final quote on WhatsApp.</p>}
    {!product && <label>Stock<input name="stock" type="number" min="0" max="999999" defaultValue={0} required /></label>}
    <label>Description<textarea name="description" defaultValue={product?.description} maxLength={400} rows={4} required /></label>
    <label>Short description<input name="shortDescription" defaultValue={product?.shortDescription} maxLength={160} /></label>
    <label className="offer-toggle"><input type="checkbox" name="published" defaultChecked={product?.published ?? true} /> Publish to storefront</label>
    <label className="offer-toggle"><input type="checkbox" name="featured" defaultChecked={product?.featured} /> Feature on homepage</label>
    <fieldset className="feature-fields">
      <legend>Product features</legend>
      {features.map(({ id, label, value }, index) =>
        <div key={id} className="feature-row" role="group" aria-label={`Feature ${index + 1}`}>
          <label>Feature label<input name="feature-label" defaultValue={label} placeholder="e.g. Cable length"
            maxLength={featureLimits.label} required ref={input => {
              if (input && featureToFocus.current === id) {
                input.focus();
                featureToFocus.current = null;
              }
            }} /></label>
          <label>Feature value<input name="feature-value" defaultValue={value} placeholder="e.g. 5 metres"
            maxLength={featureLimits.value} required /></label>
          <button type="button" className="feature-remove" aria-label={`Remove feature ${index + 1}`}
            onClick={() => setFeatures(rows => rows.filter(row => row.id !== id))}>
            <Trash2 size={18} aria-hidden="true" />
          </button>
        </div>)}
      <button type="button" className="btn outline small feature-add" onClick={addFeature} disabled={features.length >= featureLimits.count}>
        <Plus size={18} aria-hidden="true" /> Add feature
      </button>
    </fieldset>
    {!product && <p className="muted">You can upload photos and video after saving.</p>}
    <button className="btn" type="submit" disabled={saving}>{product ? 'Save product details' : 'Create product'}</button>
    {status && <p role="status">{status}</p>}
  </form>;
}

export function WhatsAppEditor({ settings, product }) {
  const router = useRouter();
  const [intro, setIntro] = useState(settings.intro);
  const [closing, setClosing] = useState(settings.closing);
  const [status, setStatus] = useState('');

  async function save(event) {
    event.preventDefault();
    const number = new FormData(event.currentTarget).get('number').trim();
    if (number && !validNumber(number)) {
      setStatus('Enter the country code and number using digits only.');
      return;
    }
    try {
      await clientApi('/admin/settings', { method: 'PATCH', body: { whatsapp: { number, intro, closing } } });
    } catch (error) { setStatus(error.message); return; }
    setStatus('WhatsApp settings saved.');
    router.refresh();
  }

  return <form className="panel admin-panel" onSubmit={save}>
    <label>WhatsApp Business number<input name="number" type="tel" defaultValue={settings.number}
      placeholder="Country code and number" maxLength={15} /></label>
    <label>Message introduction<textarea value={intro} onChange={event => setIntro(event.target.value)}
      placeholder="Hi Lumino! I’d like to order:" maxLength={180} rows={2} /></label>
    <label>Message closing<textarea value={closing} onChange={event => setClosing(event.target.value)}
      placeholder="Please confirm delivery and payment options." maxLength={240} rows={3} /></label>
    <div><h2>Order preview</h2><p className="muted">Items, quantities, prices, and delivery details are filled in at checkout.</p>
      {product && <p className="whitespace-pre-wrap">{orderMessage([{ product, quantity: 2 }], { Name: 'Sample customer' }, { intro, closing })}</p>}</div>
    <button className="btn" type="submit">Save WhatsApp settings</button>
    {status && <p role="status">{status}</p>}
  </form>;
}

