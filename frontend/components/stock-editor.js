'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { parseStock } from '../lib/stock-settings.js';
import { clientApi } from '../lib/api-client.js';

export function StockEditor({ id, stock }) {
  const router = useRouter();
  const [status, setStatus] = useState('');

  async function save(event) {
    event.preventDefault();
    const amount = parseStock(new FormData(event.currentTarget).get('stock'));
    if (amount === undefined) {
      setStatus('Unable to save stock. Enter a whole number from 0 to 999999.');
      return;
    }
    try { await clientApi(`/admin/products/${id}/stock`, { method: 'PATCH', body: { stock: amount } }); }
    catch (error) { setStatus(error.message); return; }
    setStatus('Stock saved.');
    router.refresh();
  }

  return <form className="panel admin-panel" onSubmit={save}>
    <label>Stock<input name="stock" type="number" min="0" max="999999" step="1" required defaultValue={stock} /></label>
    <button type="submit" className="btn">Save stock</button>
    {status && <p role="status">{status}</p>}
  </form>;
}

