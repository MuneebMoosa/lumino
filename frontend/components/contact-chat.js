'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { whatsappUrl } from '../lib/store';

export function ContactChat({ whatsappNumber, instagram = 'https://www.instagram.com/lumino._lights/' }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const toggle = useRef(null);

  useEffect(() => {
    function openFromLink() {
      if (window.location.hash === '#whatsapp-chat') setOpen(true);
    }
    const frame = requestAnimationFrame(openFromLink);
    window.addEventListener('hashchange', openFromLink);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', openFromLink);
    };
  }, []);

  function close() {
    if (window.location.hash === '#whatsapp-chat') {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
    setOpen(false);
    toggle.current?.focus();
  }

  function prepare(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = fields.get('name').trim();
    const message = fields.get('message').trim();
    if (!message) return;
    const text = name ? `Hi Lumino! I’m ${name}.\n${message}` : `Hi Lumino!\n${message}`;
    const url = whatsappUrl(text, whatsappNumber);
    if (url) window.location.assign(url);
    else setDraft(text);
  }

  return <aside id="whatsapp-chat" className="chat-widget" aria-label="Contact Lumino" onKeyDown={event => {
    if (event.key === 'Escape' && open) close();
  }}>
    {open && <div className="chat-panel" id="chat-panel">
      <div className="chat-header"><div><strong>Lumino</strong><br />Chat with us on WhatsApp</div>
        <button type="button" aria-label="Close chat" onClick={close}><X aria-hidden="true" className="mx-auto" /></button>
      </div>
      <form className="chat-form" onSubmit={prepare} onInput={() => setDraft('')}>
        <p className="bubble">Hi! How can we help you with your lights?</p>
        <label>Your name<input name="name" autoComplete="name" maxLength={100} /></label>
        <label>Message<textarea name="message" rows={3} maxLength={500} required /></label>
        <button className="btn" type="submit">{whatsappNumber ? 'Send on WhatsApp' : 'Prepare chat message'}</button>
        {draft && <label>Chat message<textarea readOnly value={draft} rows={3} /></label>}
        {!whatsappNumber && <p className="muted">You can also <a className="underline" href={instagram}>message us on Instagram</a>.</p>}
      </form>
    </div>}
    <button ref={toggle} type="button" className="chat-toggle" aria-label={open ? 'Close contact chat' : 'Open contact chat'}
      aria-expanded={open} aria-controls={open ? 'chat-panel' : undefined} onClick={() => open ? close() : setOpen(true)}>
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1.2-1.4-2-1-.9.8c-1.2-.5-2.3-1.6-2.8-2.8l.8-.9-1-2L9 8.5Z" fill="currentColor" />
      </svg>
    </button>
  </aside>;
}

