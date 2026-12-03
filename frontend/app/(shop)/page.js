import { getWhatsApp, getSiteSettings, getTheme, readSiteContent } from '../../lib/api-server.js';
import Link from 'next/link';
import { ContactChat } from '../../components/contact-chat';
import { Hero } from '../../components/hero';
import { ContactBanner, ProductGrid } from '../../components/storefront';
import { getCatalogProduct, getCatalog } from '../../lib/catalog-server.js';
import { customiseWhatsAppUrl, whatsappUrl } from '../../lib/store.js';
import { Star } from 'lucide-react';

const steps = [
  ['Pick your lights', 'Add to cart, or buy one product directly.'],
  ['Send on WhatsApp', 'Your order opens as a ready message.'],
  ['We confirm', 'We reply and arrange delivery.'],
];
const reviews = [
  ['Anjali R.', 'Kunnamkulam, Kerala', 5, 'We hung the lights along our balcony railing. The warm setting made it feel cozy after dark.'],
  ['Nikhil M.', 'Koottanad, Kerala', 4, 'I liked switching between warm white and colour with the remote. I mostly leave mine on warm white.'],
  ['Meera S.', 'Thrissur, Kerala', 5, 'I put the lights around the living room window. The soft glow was just what I wanted for evenings.'],
];

export default async function Home() {
  const theme = await getTheme();
  const themeContent = await readSiteContent(theme);
  const starfall = await getCatalogProduct('starfall-mini');
  const specs = new Map(starfall?.specifications.map(([value, label]) => [label.toLowerCase(), value]));
  const pixels = specs.get('addressable led pixels');
  const drops = specs.get('hanging drops');
  const controls = ['app control', 'control included'].filter(label => specs.has(label)).length;
  const showStats = Boolean(pixels && drops && controls);
  const { number } = await getWhatsApp();
  const orderLink = starfall?.customisable
    ? customiseWhatsAppUrl(starfall, number) ?? '/products/starfall-mini'
    : starfall?.stock ? '/cart?buy=starfall-mini'
      : whatsappUrl('Hi Lumino! I’d like to ask about your lights.', number) ?? '/#whatsapp-chat';
  const orderLabel = starfall?.customisable ? (number ? 'Customise on WhatsApp' : 'Explore custom options') : undefined;
  return <>
    <ContactChat whatsappNumber={number} instagram={(await getSiteSettings()).contact.instagram} />
    <Hero theme={theme} themeContent={themeContent} orderLink={orderLink} orderLabel={orderLabel} />
    {showStats && <div className="wrap"><dl className="stats">
      <div><dt>LED pixels</dt><dd>{pixels}</dd></div><div><dt>hanging drops</dt><dd>{drops}</dd></div>
      <div><dt>ways to control</dt><dd>{controls}</dd></div>
    </dl></div>}
    <section className={showStats ? 'featured' : 'featured without-stats'}><div className="wrap section">
      <div className="section-heading"><div><p className="eyebrow">{themeContent.featuredLabel}</p><h2>{themeContent.featuredHeading}</h2></div>
        <Link href="/products" className="btn outline small">View all products →</Link>
      </div>
      <ProductGrid products={(await getCatalog()).filter(product => product.featured)} />
    </div></section>
    <section className="wrap section">
      <div className="center-heading"><p className="eyebrow">Simple ordering</p><h2>How to order</h2></div>
      <ol className="product-grid">{steps.map(([title, description], index) =>
        <li key={title} className="step"><span className="number" aria-hidden="true">{index + 1}</span>
          <h3>{title}</h3><p className="muted">{description}</p>
        </li>)}</ol>
    </section>
    <section className="wrap section reviews" aria-labelledby="reviews-heading">
      <div className="center-heading">
        <h2 id="reviews-heading">Reviews</h2>
        <p className="muted">See what our customers have to say</p>
      </div>
      <div className="product-grid review-track" role="group" aria-label="Review cards" tabIndex={0}>
        {reviews.map(([name, location, rating, quote]) => <figure className="step review-card" key={name}>
          <div className="review-stars" role="img" aria-label={`${rating} out of 5 stars`}>
            {Array.from({ length: 5 }, (_, index) => <Star key={index} size={16} aria-hidden="true"
              fill={index < rating ? 'currentColor' : 'none'} />)}
          </div>
          <blockquote>{quote}</blockquote>
          <figcaption>{name}<span className="muted">{location}</span></figcaption>
        </figure>)}
      </div>
    </section>
    <ContactBanner />
  </>;
}

