import { CartProvider } from '../../components/cart-provider';
import { Header, Footer } from '../../components/storefront';
import { getCatalog } from '../../lib/catalog-server.js';

export default async function ShopLayout({ children }) {
  return <CartProvider catalog={(await getCatalog())}>
    <Header /><main id="main">{children}</main><Footer />
  </CartProvider>;
}

