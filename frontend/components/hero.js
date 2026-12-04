import Image from 'next/image';
import Link from 'next/link';
import { ChristmasHeroDecorations, ChristmasHeroSnow, ChristmasLightString } from './christmas-decorations';
import { FestiveMotion } from './festive-motion';

export function Hero({ theme, themeContent, orderLink, orderLabel = 'Order on WhatsApp' }) {
  const christmas = theme === 'christmas';

  return <section className="hero">
    <div className="hero-art">
      <Image className="hero-image" src={themeContent.hero} alt="Lumino packaging with hanging and colorful fairy lights"
        fill sizes="100vw" loading="eager" fetchPriority="high" unoptimized />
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

