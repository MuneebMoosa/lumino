import { getTheme, getWhatsApp, getSiteSettings } from '../lib/api-server.js';
import Image from 'next/image';
import Link from 'next/link';
import { ImageOff, Sparkles } from 'lucide-react';
import { AddButton, CartLink } from './cart-controls';
import { ShopNavigation } from './shop-navigation';
import { ChristmasPine, ChristmasSectionSnow } from './christmas-decorations';
import { hasOffer, money, unitPrice } from '../lib/products';
import { getCatalog } from '../lib/catalog-server.js';
import { customiseWhatsAppUrl, whatsappUrl } from '../lib/store';

import { ProductMediaPreview } from './product-media-preview';


const inquiryLink = number => whatsappUrl('Hi Lumino! I’d like to know more about your lights.', number);

export function Brand() {
  return <Link href="/" className="brand" aria-label="Lumino home">lum<span className="brand-i">ı</span>no</Link>;
}

export async function Header() {
  const [{ offer, theme }, catalog] = await Promise.all([getSiteSettings(), getCatalog()]);
  const product = offer.offerEnabled && offer.offerProduct !== 'all'
    ? catalog.find(item => item.slug === offer.offerProduct) : null;
  const showOffer = offer.offerEnabled && (product ? hasOffer(product) : catalog.some(hasOffer));
  return <>
    {showOffer && <div className="season-banner"><Sparkles size={17} aria-hidden="true" />
      <span>{offer.offerText}</span>
      <Link href={product ? `/products/${product.slug}` : '/offers'}>{offer.offerLinkLabel}</Link>
    </div>}
    <div className="masthead">
      {theme === 'christmas' && <><ChristmasPine /><ChristmasSectionSnow section="masthead" /></>}
      <header className="wrap nav">
        <Brand />
        <ShopNavigation />
        <CartLink />
      </header>
    </div>
  </>;
}

export async function Footer() {
  const { theme, whatsapp, contact: { instagram, location } } = await getSiteSettings();
  const inquiry = inquiryLink(whatsapp.number);
  return <footer className="footer">
    {theme === 'christmas' && <ChristmasSectionSnow section="footer" />}
    <div className="wrap">
      <div className="footer-grid">
        <div><Brand /><p>Let’s light your space.</p></div>
        <div><h2>Shop</h2><Link href="/products">All products</Link><Link href="/cart">Cart</Link></div>
        <div><h2>Contact</h2>{inquiry && <a href={inquiry}>WhatsApp</a>}
          <a href={instagram}>Instagram</a><p>{location}</p></div>
      </div>
      <p className="copyright">© Lumino. All rights reserved.</p>
    </div>
  </footer>;
}

export async function PageHeading({ label, children }) {
  const theme = await getTheme().catch(() => 'normal');
  return <div className="page-heading">
    {theme === 'christmas' && <ChristmasSectionSnow section="heading" />}
    <div className="wrap"><div className="eyebrow">{label}</div><h1>{children}</h1></div>
  </div>;
}

export async function ContactBanner() {
  const { whatsapp, contact: { instagram } } = await getSiteSettings();
  const inquiry = inquiryLink(whatsapp.number);
  return <section id="contact" className="wrap contact-section">
    <div className="contact-banner"><div><h2>Questions? Chat with us.</h2>
      <p>We can help you pick the right lights.</p></div>
      <div className="actions">
        <a href={instagram} className="btn hero-outline">Message on Instagram</a>
        <a href={inquiry ?? '/#whatsapp-chat'} className="btn whatsapp">Message on WhatsApp</a>
      </div>
    </div>
  </section>;
}

export async function ProductMedia({ product, variant = 'card', eager = variant === 'detail' }) {
  const christmas = await getTheme() === 'christmas';
  const photo = product.images[0];
  return <ProductMediaPreview key={product.id} name={product.name} variant={variant} photo={photo}
    images={variant === 'detail' ? product.images.slice(1) : []} video={variant === 'detail' ? product.video : null}
    tag={hasOffer(product) ? (christmas ? 'Christmas sale' : 'Offer') : null}>
    {photo ? <Image src={photo.src} alt={photo.alt} fill unoptimized={photo.src.startsWith('/api/') || photo.src.startsWith('https://res.cloudinary.com/')} loading={eager ? 'eager' : 'lazy'} sizes={variant === 'detail' ? '(max-width: 760px) 100vw, 50vw' : '(max-width: 520px) 100vw, (max-width: 900px) 50vw, 33vw'} />
      : <div className="media-placeholder"><ImageOff aria-hidden="true" size={24} />
        <span>Image unavailable</span></div>}
  </ProductMediaPreview>;
}

export function Price({ product }) {
  return <p className="price">{product.customisable && 'From '}{money(unitPrice(product))}
    {hasOffer(product) && <del>{money(product.originalPrice)}</del>}
  </p>;
}

export async function CustomiseButton({ product, small = false }) {
  const href = customiseWhatsAppUrl(product, (await getWhatsApp()).number);
  return <a href={href ?? '/#contact'} className={small ? 'btn gold small' : 'btn gold'}>
    {href ? 'Customise on WhatsApp' : 'Contact Lumino'}
  </a>;
}

export function ProductGrid({ products, eager = false }) {
  if (!products.length) return <p className="muted">No products to display yet.</p>;
  return <div className="product-grid">{products.map(product =>
    <article key={product.id} className="product-card">
      <ProductMedia product={product} eager={eager} />
      <div className="product-body"><h3>{product.name}</h3><Price product={product} />
        <div className="actions">
          <Link className="btn small" href={`/products/${product.slug}`} aria-label={`View ${product.name}`}>View</Link>
          {product.customisable ? <CustomiseButton product={product} small /> : <AddButton product={product} />}
        </div>
      </div>
    </article>)}</div>;
}

