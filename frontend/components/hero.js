import Image from 'next/image';
import Link from 'next/link';
import { ChristmasHeroDecorations, ChristmasHeroSnow, ChristmasLightString } from './christmas-decorations';
import { FestiveMotion } from './festive-motion';

// The cover crop draws a wider image than the viewport on narrow screens.
const christmasImageSizes = '(max-width: 520px) 144vw, (max-width: 760px) 119vw, (max-width: 900px) max(100vw, 782px), max(100vw, 1116px, calc(92.4vw + 156px))';
const christmasImageSources = '/images/hero/hero-christmas-768.webp 768w, /images/hero/hero-christmas-1200.webp 1200w, /images/hero/hero-christmas.webp 1670w';

export function Hero({ theme, themeContent, orderLink, orderLabel = 'Order on WhatsApp' }) {
  const christmas = theme === 'christmas';
  const artwork = <Image className="hero-image" src={christmas ? '/images/hero/hero-christmas.jpg' : themeContent.hero}
    alt="Lumino packaging with hanging and colorful fairy lights"
    fill sizes="100vw" loading="eager" fetchPriority="high" unoptimized />;

  return <section className="hero">
    <div className="hero-art">
      {christmas ? <picture>
        <source type="image/webp" srcSet={christmasImageSources} sizes={christmasImageSizes} />
        {artwork}
      </picture> : artwork}
      {christmas && <ChristmasHeroDecorations />}
    </div>
    {christmas && <><ChristmasHeroSnow /><ChristmasLightString /><FestiveMotion /></>}
    <div className="wrap hero-inner">
      <div className="hero-copy">
        {christmas && <p className="eyebrow">Christmas collection</p>}
        <h1>Let’s light<br />{themeContent.headline}</h1>
        <p className="hero-caption">{themeContent.caption}</p>
        <div className="actions">
          <Link href="/products" className={christmas ? 'btn gold' : 'btn'}>{themeContent.shopLabel}</Link>
          <Link href={orderLink} className={`btn ${christmas ? 'hero-outline' : 'outline'}`}>
            {orderLabel}
          </Link>
        </div>
      </div>
    </div>
  </section>;
}

