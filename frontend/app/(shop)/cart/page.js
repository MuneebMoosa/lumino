import { getWhatsApp } from '../../../lib/api-server.js';
import { CartPage } from '../../../components/cart-page';
import { PageHeading } from '../../../components/storefront';
import { getCatalogProduct } from '../../../lib/catalog-server.js';

export const metadata = {
  title: 'Your cart',
  description: 'Review your Lumino order and prepare WhatsApp checkout.',
  robots: { index: false },
};

export default async function CartRoute({ searchParams }) {
  const { buy, quantity } = await searchParams;
  const product = typeof buy === 'string' ? await getCatalogProduct(buy) : null;
  const count = typeof quantity === 'string' && /^[1-9]\d*$/.test(quantity) ? Number(quantity) : 1;
  const directOrder = product?.stock ? { product, quantity: Math.min(count, product.stock) } : null;

  return <>
    <PageHeading label="Step 1 of 2 · Then WhatsApp">{directOrder ? 'Buy now' : 'Your cart'}</PageHeading>
    <CartPage key={directOrder?.product.id ?? 'cart'} whatsapp={await getWhatsApp()} directOrder={directOrder} unavailable={Boolean(buy && !directOrder)} />
  </>;
}

