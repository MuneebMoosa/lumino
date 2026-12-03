'use client';

import { useState } from 'react';
import { clientApi } from '../lib/api-client.js';

export function ThemePicker({ theme }) {
  const [status, setStatus] = useState('');
  async function save(event) {
    event.preventDefault();
    const selected = new FormData(event.currentTarget).get('theme');
    if (selected !== 'normal' && selected !== 'christmas') return;
    try { await clientApi('/admin/settings', { method: 'PATCH', body: { theme: selected } }); }
    catch (error) { setStatus(error.message); return; }
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign('/');
  }

  return <form className="panel admin-panel" onSubmit={save}>
    <h2>Website theme</h2>
    <fieldset className="theme-options">
      <legend className="sr-only">Storefront theme</legend>
      <label><input type="radio" name="theme" value="normal" defaultChecked={theme === 'normal'} /> Normal · Cream and burgundy</label>
      <label><input type="radio" name="theme" value="christmas" defaultChecked={theme === 'christmas'} /> Christmas · Forest green and gold</label>
    </fieldset>
    <button type="submit" className="btn">Save theme and view storefront</button>
    {status && <p role="status">{status}</p>}
  </form>;
}

