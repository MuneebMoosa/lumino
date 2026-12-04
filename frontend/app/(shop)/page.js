import { getSiteSettings } from '../../lib/api-server.js';
import Link from 'next/link';
import { ContactChat } from '../../components/contact-chat';
import { Hero } from '../../components/hero';
import { ContactBanner, ProductGrid } from '../../components/storefront';
import { getCatalog } from '../../lib/catalog-server.js';
import { customiseWhatsAppUrl, whatsappUrl } from '../../lib/store.js';
import { Palette, Smartphone, Sparkles, Star } from 'lucide-react';

const highlights = [
  [Palette, 'Vibrant colours'],
  [Sparkles, 'Dynamic effects'],
  [Smartphone, 'Smart controls'],
];

const steps = [
  ['Pick your lights', 'Add to cart, or buy one product directly.'],
  ['Send on WhatsApp', 'Your order opens as a ready message.'],
  ['We confirm', 'We reply and arrange delivery.'],
];
const reviews = [
  ['Joseph R.', 'Kunnamkulam, Kerala', 5, 'Superb colours and dynamic lighting effects. Creates a beautiful festive atmosphere and adds a special charm to our home. Loved it'],
  ['Angel Maria.', 'Pala, Kerala', 5, 'Great value for money! Impressive lighting effects, excellent build quality, and a premium feel at an affordable price. Definitely worth it'],
  ['Jeswin James', 'Thrissur, Kerala', 4, 'Nice packaging and premium presentatio. The lights are well-made, easy to set up, and look absolutely beautiful when switched on.'],
];

export default async function Home() {
  const [{ theme, content, whatsapp, contact }, catalog] = await Promise.all([getSiteSettings(), getCatalog()]);
  const themeContent = content[theme];
  const starfall = catalog.find(product => product.slug === 'starfall-mini');
  const { number } = whatsapp;
  const orderLink = starfall?.customisable
    ? customiseWhatsAppUrl(starfall, number) ?? '/products/starfall-mini'
    : starfall?.stock ? '/cart?buy=starfall-mini'
      : whatsappUrl('Hi Lumino! I’d like to ask about your lights.', number) ?? '/#whatsapp-chat';
  const orderLabel = starfall?.customisable ? (number ? 'Customise on WhatsApp' : 'Explore custom options') : undefined;
  return <>
    <ContactChat whatsappNumber={number} instagram={contact.instagram} />
    <Hero theme={theme} themeContent={themeContent} orderLink={orderLink} orderLabel={orderLabel} />
    <div className="wrap"><ul className="stats" aria-label="Lighting features">
      {highlights.map(([Icon, label]) => <li key={label}>
        <Icon aria-hidden="true" />
        <span>{label}</span>
      </li>)}
    </ul></div>
    <section className="featured"><div className="wrap section">
      <div className="section-heading"><div><p className="eyebrow">{themeContent.featuredLabel}</p><h2>{themeContent.featuredHeading}</h2></div>
        <Link href="/products" className="btn outline small">View all products →</Link>
      </div>
      <ProductGrid products={catalog.filter(product => product.featured)} />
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

