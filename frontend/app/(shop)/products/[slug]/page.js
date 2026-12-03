import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeading, Price, ProductGrid, ProductMedia } from '../../../../components/storefront';
import { ProductActions } from '../../../../components/cart-controls';
import { getCatalogProduct, getCatalog } from '../../../../lib/catalog-server.js';

export async function generateMetadata({ params }) {
  const product = await getCatalogProduct((await params).slug);
  if (!product) notFound();
  return { title: product.name, description: product.description };
}

export default async function ProductPage({ params }) {
  const product = await getCatalogProduct((await params).slug);
  if (!product) notFound();

  return <>
    <PageHeading label={<><Link href="/">Home</Link> / <Link href="/products">Products</Link></>}>{product.name}</PageHeading>
    <section className="wrap detail-grid catalog">
      <ProductMedia product={product} variant="detail" />
      <div className="detail-copy">
        <Price product={product} />
        <p className="description">{product.description}</p>
        {product.specifications.length > 0 && <dl className="spec-grid">{product.specifications.map(([value, label]) =>
          <div className="step" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>}
        <ProductActions product={product} />
      </div>
    </section>
    <section className="wrap catalog related"><h2>More products</h2>
      <ProductGrid products={(await getCatalog()).filter(item => item.id !== product.id)} />
    </section>
  </>;
}

