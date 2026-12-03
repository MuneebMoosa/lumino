'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { clientApi } from '../lib/api-client.js';

export function AdminLogin() {
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  async function login(event) {
    event.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    setStatus('');
    try {
      await clientApi('/admin/login', { method: 'POST', body: { email, password } });
      window.location.replace('/admin');
    } catch (error) {
      setStatus(error.message);
      setSaving(false);
    }
  }
  return <form className="admin-fields" onSubmit={login}>
    <label>Email<input name="email" type="email" autoComplete="username" required /></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
    <button className="btn" disabled={saving}>{saving ? 'Signing in…' : 'Sign in'}</button>
    {status && <p role="alert">{status}</p>}
  </form>;
}

export function LogoutButton() {
  const [status, setStatus] = useState('');
  async function logout() {
    try {
      await clientApi('/admin/logout', { method: 'POST' });
      window.location.replace('/admin/login');
    } catch (error) { setStatus(error.message); }
  }
  return <div><button type="button" className="btn hero-outline small" onClick={logout}>Sign out</button>
    {status && <p role="alert">{status}</p>}</div>;
}

export function DeleteProduct({ product }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function remove() {
    if (!window.confirm(`Delete ${product.name} from the catalog?`)) return;
    setBusy(true);
    try {
      await clientApi(`/admin/products/${product.id}`, { method: 'DELETE' });
      window.location.replace('/admin/products');
    } catch (error) {
      setStatus(error.message);
      setBusy(false);
      router.refresh();
    }
  }
  return <div><button className="btn outline small" type="button" onClick={remove} disabled={busy}>{product.deleting ? 'Retry deletion' : 'Delete product'}</button>
    {status && <p role="alert">{status}</p>}</div>;
}

export function ContactSettings({ contact }) {
  const [status, setStatus] = useState('');
  const router = useRouter();
  async function save(event) {
    event.preventDefault();
    try {
      await clientApi('/admin/settings', { method: 'PATCH', body: { contact: Object.fromEntries(new FormData(event.currentTarget)) } });
      setStatus('Contact settings saved.');
      router.refresh();
    } catch (error) { setStatus(error.message); }
  }
  return <form className="panel admin-panel" onSubmit={save}>
    <h2>Contact details</h2>
    <label>Instagram profile URL<input name="instagram" type="url" defaultValue={contact.instagram} required /></label>
    <label>Store location<input name="location" defaultValue={contact.location} maxLength={100} required /></label>
    <button className="btn">Save contact details</button>
    {status && <p role="status">{status}</p>}
  </form>;
}

