'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

export function ShopNavigation() {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const close = () => setOpen(false);

  useEffect(() => {
    const masthead = toggle.current.closest('.masthead');
    function updateBackground() {
      masthead.toggleAttribute('data-scrolled', window.scrollY > 0);
    }
    updateBackground();
    window.addEventListener('scroll', updateBackground, { passive: true });
    return () => window.removeEventListener('scroll', updateBackground);
  }, []);

  return <div className="shop-navigation" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) close();
  }} onKeyDown={event => {
    if (open && event.key === 'Escape') {
      close();
      toggle.current.focus();
    }
  }}>
    <button ref={toggle} type="button" className="menu-toggle" aria-label="Menu"
      aria-expanded={open} aria-controls="shop-menu" onClick={() => setOpen(!open)}>
      <span aria-hidden="true"><i /><i /><i /></span>
    </button>
    <nav id="shop-menu" aria-label="Main navigation">
      <Link href="/" onNavigate={close}>Home</Link>
      <Link href="/products" onNavigate={close}>Products</Link>
      <Link href="/#contact" onNavigate={close}>Contact</Link>
    </nav>
  </div>;
}
