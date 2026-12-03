import Link from 'next/link';
import { PageHeading, ProductGrid } from '../../../components/storefront';
import { getCatalog } from '../../../lib/catalog-server.js';
import { hasOffer } from '../../../lib/products.js';

export const metadata = { title: 'Offers', description: 'Shop current offers on Lumino decorative lights.' };

export default async function OffersPage() {
  const products = (await getCatalog()).filter(hasOffer);

  return <>
    <PageHeading label="Shop">Offers</PageHeading>
    <section className="wrap catalog">
      {products.length ? <ProductGrid products={products} eager /> : <>
        <p className="muted catalog-count">There are no active offers right now.</p>
        <Link href="/products" className="btn">Browse products</Link>
      </>}
    </section>
  </>;
}
