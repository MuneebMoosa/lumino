'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { cartKey, validateCart } from '../lib/cart';
import { canBuyNow } from '../lib/products';

const CartContext = createContext(null);

export function CartProvider({ catalog, children }) {
  const [state, setState] = useState(null);

  useEffect(() => {
    function load() {
      let saved;
      try {
        saved = JSON.parse(localStorage.getItem(cartKey));
      } catch {
        saved = {};
      }
      setState(validateCart(saved, catalog));
    }
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [catalog]);

  useEffect(() => {
    if (!state) return;
    try {
      localStorage.setItem(cartKey, JSON.stringify(state.quantities));
    } catch {
      // Cart still works for the current visit if browser storage is blocked.
    }
  }, [state]);

  function change(product, update) {
    if (product.customisable) return;
    setState(current => {
      if (!current) return current;
      const quantities = { ...current.quantities };
      const requested = update(quantities[product.id] ?? 0);
      const quantity = Math.min(requested, product.stock);
      if (quantity > 0) quantities[product.id] = quantity;
      else delete quantities[product.id];
      const message = requested > product.stock
        ? `Only ${product.stock} available for ${product.name}.`
        : quantity > 0 ? `${product.name} quantity updated to ${quantity}.` : `${product.name} removed.`;
      return { ...current, quantities, notices: [message] };
    });
  }

  function reconcile(requested, { lines, changes }) {
    setState(current => {
      if (!current) return current;
      const quantities = { ...current.quantities };
      const products = { ...current.products };
      for (const { id, quantity } of requested) {
        const line = lines.find(item => item.product.id === id);
        if (!line) delete quantities[id];
        else {
          if (quantities[id] === quantity) quantities[id] = line.quantity;
          products[id] = line.product;
        }
      }
      return { quantities, products, notices: changes.map(change => change.message) };
    });
  }

  const lines = catalog.flatMap(original => {
    const product = state?.products?.[original.id] ?? original;
    const quantity = state?.quantities[product.id];
    return quantity && canBuyNow(original) ? [{ product, quantity }] : [];
  });
  const count = lines.reduce((total, line) => total + line.quantity, 0);

  return <CartContext.Provider value={{ ready: state !== null, lines, count, change, reconcile }}>
    <div className={state?.notices.length ? 'cart-notice' : 'sr-only'}>
      <p role="status">{state?.notices.join(' ')}</p>
      {Boolean(state?.notices.length) && <button type="button" aria-label="Dismiss cart notification"
        onClick={() => setState(current => ({ ...current, notices: [] }))}><X aria-hidden="true" className="mx-auto" size={18} /></button>}
    </div>
    {children}
  </CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);

