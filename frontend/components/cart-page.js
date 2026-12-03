'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { orderMessage, subtotal } from '../lib/cart';
import { money, unitPrice } from '../lib/products';
import { useCart } from './cart-provider';
import { Quantity } from './cart-controls';
import { clientApi } from '../lib/api-client.js';
import { isOrderPhone } from '../lib/order-contact.js';

function readDelivery(form) {
  const fields = new FormData(form);
  return {
    name: fields.get('name').trim(),
    phone: fields.get('phone').trim(),
    address: fields.get('address').trim(),
    message: fields.get('message').trim(),
  };
}

function Checkout({ lines, whatsapp, onChanges }) {
  const [delivery, setDelivery] = useState(null);
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const [errors, setErrors] = useState({});
  const draft = delivery?.name && delivery.address && isOrderPhone(delivery.phone)
    ? orderMessage(lines, { Name: delivery.name, Phone: delivery.phone, 'Delivery address': delivery.address, Note: delivery.message }, whatsapp)
    : null;

  async function prepare(form) {
    if (pending) return;
    setStatus('');
    const delivery = readDelivery(form);
    setDelivery(delivery);
    const invalid = {};
    if (!delivery.name) invalid.name = 'Enter your name.';
    if (!delivery.phone) invalid.phone = 'Enter your phone number.';
    else if (!isOrderPhone(delivery.phone)) invalid.phone = 'Enter a valid phone number with 7 to 15 digits.';
    if (!delivery.address) invalid.address = 'Enter your delivery address.';
    setErrors(invalid);
    const firstInvalid = Object.keys(invalid)[0];
    if (firstInvalid) {
      form.elements.namedItem(firstInvalid)?.focus();
      return;
    }
    const items = lines.map(({ product, quantity }) => ({ id: product.id, quantity, expectedPrice: unitPrice(product) }));
    setPending(true);
    function changed(result) {
      onChanges(items, result);
      setStatus(result.lines.length ? `${result.changes.map(change => change.message).join(' ')} Review the updated order and confirm to continue.`
        : 'These items are unavailable. Add another product to continue.');
      setConfirmation(result.lines.length > 0);
    }
    try {
      const result = await clientApi('/checkout/validate', { method: 'POST', body: { items, delivery } });
      if (result.changes.length || !result.lines.length) changed(result);
      else if (result.whatsappUrl) window.location.assign(result.whatsappUrl);
    } catch (error) {
      if (error.status === 409 && error.result?.changes) changed(error.result);
      else setStatus(error.message);
    } finally { setPending(false); }
  }

  function onInput(event) {
    setDelivery(readDelivery(event.currentTarget));
    const { name } = event.target;
    if (errors[name]) setErrors(current => ({ ...current, [name]: undefined }));
  }

  return <form className="panel checkout" noValidate onSubmit={event => {
    event.preventDefault();
    prepare(event.currentTarget);
  }} onInput={onInput}>
    <h2>Order on WhatsApp</h2>
    <div className="checkout-total"><span>Subtotal</span><strong>{money(subtotal(lines))}</strong></div>
    <div className="checkout-field">
      <label htmlFor="checkout-name">Your name</label>
      <input id="checkout-name" name="name" autoComplete="name" maxLength={100}
        required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'checkout-name-error' : undefined} />
      {errors.name && <span id="checkout-name-error" className="checkout-error" role="alert">{errors.name}</span>}
    </div>
    <div className="checkout-field">
      <label htmlFor="checkout-phone">Phone number</label>
      <input id="checkout-phone" name="phone" type="tel" autoComplete="tel" maxLength={30}
        required aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'checkout-phone-error checkout-phone-help' : 'checkout-phone-help'} />
      {errors.phone && <span id="checkout-phone-error" className="checkout-error" role="alert">{errors.phone}</span>}
      <span id="checkout-phone-help" className="muted checkout-help">Use your own number so Lumino can reach you about delivery.</span>
    </div>
    <div className="checkout-field">
      <label htmlFor="checkout-address">Delivery address</label>
      <textarea id="checkout-address" name="address" autoComplete="street-address" rows={3} maxLength={400}
        required aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? 'checkout-address-error' : undefined} />
      {errors.address && <span id="checkout-address-error" className="checkout-error" role="alert">{errors.address}</span>}
    </div>
    <label>Order note (optional)<textarea name="message" rows={2} maxLength={500} /></label>
    {draft && <label>Order message<textarea readOnly value={draft} rows={7} /></label>}
    <button type="submit" className="btn" disabled={pending}>
      {pending ? 'Checking order…' : confirmation && whatsapp.number ? 'Confirm and open WhatsApp'
        : whatsapp.number ? 'Continue to WhatsApp' : 'Prepare order message'}
    </button>
    {status && <p role="status">{status}</p>}
    <p className="muted">{whatsapp.number
      ? 'Review your order in Lumino’s WhatsApp chat, then tap Send to share it from your account.'
      : 'WhatsApp checkout is awaiting Lumino’s business number. You can preview your order message here.'}</p>
  </form>;
}

export function CartPage({ directOrder, unavailable, whatsapp }) {
  const { ready, lines, change, reconcile } = useCart();
  const [directResult, setDirectResult] = useState(null);
  const orderLines = directOrder ? directResult ?? [directOrder] : lines;

  function updateOrder(requested, result) {
    if (directOrder) setDirectResult(result.lines);
    else reconcile(requested, result);
  }

  return <section className="wrap catalog">
    {(unavailable || directResult?.length === 0) && <p role="status" className="inline-notice">That product is unavailable. You can still shop or check out with your cart.</p>}
    {(!ready && !directOrder) ? <p role="status" className="muted">Loading your cart…</p> :
      orderLines.length ? <div className="cart-grid">
        <div className="panel cart-items">
          <div className="cart-row cart-columns" aria-hidden="true"><span>Product</span><span>Quantity</span><span>Price</span></div>
          <ul>{orderLines.map(({ product, quantity }) => {
            const photo = product.images[0];
            return <li key={product.id} className="cart-row">
              <Link className="cart-product" href={`/products/${product.slug}`}>
                <div className="cart-thumbnail">{photo && <Image src={photo.src} alt="" fill sizes="64px" unoptimized={photo.src.startsWith('/api/') || photo.src.startsWith('https://res.cloudinary.com/')} />}</div>
                <strong>{product.name}</strong>
              </Link>
              {directOrder ? <span>× {quantity}</span> : <Quantity name={product.name} value={quantity}
                stock={product.stock} onChange={value => change(product, () => value)} />}
              <div className="cart-line-price"><strong>{money(unitPrice(product) * quantity)}</strong>
                {!directOrder && <button type="button" className="remove"
                  aria-label={`Remove ${product.name}`} onClick={() => change(product, () => 0)}>Remove</button>}
              </div>
            </li>;
          })}</ul>
          <Link href={directOrder ? '/cart' : '/products'} className="continue">{directOrder ? 'Back to cart' : '← Continue shopping'}</Link>
        </div>
        <Checkout key={directOrder?.product.id ?? 'cart'} lines={orderLines} whatsapp={whatsapp} onChanges={updateOrder} />
      </div> : <div className="panel empty-cart">
        <ShoppingBag aria-hidden="true" size={36} /><h2>Your cart is empty</h2>
        <Link className="btn" href="/products">Browse products</Link>
      </div>}
  </section>;
}

