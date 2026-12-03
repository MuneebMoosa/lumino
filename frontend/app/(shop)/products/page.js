import Link from 'next/link';
import { ContactBanner, PageHeading, ProductGrid } from '../../../components/storefront';
import { getCatalog } from '../../../lib/catalog-server.js';

export const metadata = { title: 'All products', description: 'Browse Lumino’s decorative LED lights.' };

export default async function ProductsPage() {
  const products = (await getCatalog());
  return <>
    <PageHeading label="Shop">All products</PageHeading>
    <section className="wrap catalog"><div className="section-heading catalog-count"><p className="muted">{products.length} products</p>
        <Link href="/offers" className="btn outline small">View offers</Link></div>
      <ProductGrid products={products} eager />
    </section>
    <ContactBanner />
  </>;
}

