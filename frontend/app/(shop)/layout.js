import { CartProvider } from '../../components/cart-provider';
import { Header, Footer } from '../../components/storefront';
import { ChristmasGutters } from '../../components/christmas-decorations';
import { FestivePlayback } from '../../components/festive-motion';
import { getCatalog } from '../../lib/catalog-server.js';
import { getTheme } from '../../lib/api-server.js';

export default async function ShopLayout({ children }) {
  const [catalog, theme] = await Promise.all([getCatalog(), getTheme()]);
  return <CartProvider catalog={catalog}>
    <Header /><main id="main">{children}</main><Footer />
    {theme === 'christmas' && <><ChristmasGutters /><FestivePlayback /></>}
  </CartProvider>;
}

