import { getWhatsApp } from '../../../lib/api-server.js';
import { CartPage } from '../../../components/cart-page';
import { PageHeading } from '../../../components/storefront';
import { getCatalogProduct } from '../../../lib/catalog-server.js';
import { canBuyNow } from '../../../lib/products';
import { redirect } from 'next/navigation';

export const metadata = {
  title: 'Your cart',
  description: 'Review your Lumino order and prepare WhatsApp checkout.',
  robots: { index: false },
};

export default async function CartRoute({ searchParams }) {
  const { buy, quantity } = await searchParams;
  const [whatsapp, product] = await Promise.all([getWhatsApp(), typeof buy === 'string' ? getCatalogProduct(buy) : null]);
  if (product?.customisable) redirect(`/products/${product.slug}`);
  const count = typeof quantity === 'string' && /^[1-9]\d*$/.test(quantity) ? Number(quantity) : 1;
  const directOrder = canBuyNow(product) ? { product, quantity: Math.min(count, product.stock) } : null;

  return <>
    <PageHeading label="Step 1 of 2 · Then WhatsApp">{directOrder ? 'Buy now' : 'Your cart'}</PageHeading>
    <CartPage key={directOrder?.product.id ?? 'cart'} whatsapp={whatsapp} directOrder={directOrder} unavailable={Boolean(buy && !directOrder)} />
  </>;
}

