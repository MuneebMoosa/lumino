'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import { useCart } from './cart-provider';

export function CartLink() {
  const { count } = useCart();
  return <Link href="/cart" className="cart-link" aria-label={`Cart (${count})`}>
    <ShoppingCart size={19} aria-hidden="true" /><span className="cart-label">Cart ({count})</span>
    <span className="cart-count" aria-hidden="true">{count}</span>
  </Link>;
}

export function Quantity({ name, value, stock, onChange }) {
  return <div className="quantity" role="group" aria-label={`Quantity for ${name}`}>
    <button type="button" aria-label="Decrease quantity" disabled={value <= 1} onClick={() => onChange(value - 1)}>−</button>
    <span>{value}</span>
    <button type="button" aria-label="Increase quantity" disabled={value >= stock} onClick={() => onChange(value + 1)}>+</button>
  </div>;
}

export function AddButton({ product, quantity = 1 }) {
  const { ready, change } = useCart();
  return <button type="button" className="btn outline small" disabled={!ready || !product.stock}
    onClick={() => change(product, current => current + quantity)}>
    {product.stock ? 'Add to cart' : 'Out of stock'}
  </button>;
}

export function ProductActions({ product }) {
  const [quantity, setQuantity] = useState(1);

  if (!product.stock) return <p className="stock-label">Out of stock</p>;

  return <>
    <div className="actions">
      <Quantity name={product.name} value={quantity} stock={product.stock} onChange={setQuantity} />
      <AddButton product={product} quantity={quantity} />
      <Link href={`/cart?buy=${product.slug}&quantity=${quantity}`} className="btn gold">Buy now on WhatsApp</Link>
    </div>
    <p className="muted">You order and pay through WhatsApp.</p>
  </>;
}

