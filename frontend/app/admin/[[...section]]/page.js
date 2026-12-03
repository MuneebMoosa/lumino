import { serverApi } from '../../../lib/api-server.js';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Brand } from '../../../components/storefront';
import { ThemePicker } from '../../../components/theme-picker';
import { money, unitPrice } from '../../../lib/products';
import { StockEditor } from '../../../components/stock-editor';
import { SiteContentEditor } from '../../../components/site-content-editor';
import { ProductMediaEditor } from '../../../components/product-media-editor';
import { ProductDetailsEditor, WhatsAppEditor } from '../../../components/admin-editors';
import { AdminLogin, ContactSettings, DeleteProduct, LogoutButton } from '../../../components/admin-actions';

export const metadata = { title: 'Lumino admin', robots: { index: false, follow: false } };

const sections = [
  ['/admin', 'Dashboard'],
  ['/admin/products', 'Products'],
  ['/admin/site-content', 'Site content'],
  ['/admin/offers', 'Offer banner'],
  ['/admin/store-settings', 'Store settings'],
  ['/admin/whatsapp', 'WhatsApp ordering'],
  ['/admin/account', 'Account'],
];

const addProductLink = <Link className="btn add-product" href="/admin/products/new"><Plus size={18} aria-hidden="true" /> Add product</Link>;

function ProductList({ products }) {
  if (!products.length) return <p className="muted">There are no products yet.</p>;
  return <ul className="panel admin-list">{products.map(product =>
    <li key={product.id}>
      <div><strong>{product.name}</strong><p className="muted">{product.deleting ? 'Deletion pending' : product.mock ? 'Sample · hidden' : !product.published ? 'Unpublished' : product.customisable ? 'Customisable' : product.stock ? 'In stock' : 'Out of stock'}</p></div>
      <span>{product.customisable && 'From '}{money(unitPrice(product))}</span>
      <Link className="btn outline small" href={`/admin/products/${product.slug}`} aria-label={`Edit ${product.name}`}>Edit</Link>
    </li>)}</ul>;
}

export default async function AdminPage({ params }) {
  const { section = [] } = await params;
  const route = section.join('/');
  const account = await serverApi('/admin/me', { admin: true, missing: true });
  if (!account && route !== 'login') redirect('/admin/login');
  if (route === 'login') {
    if (account) redirect('/admin');
    return <main id="main" className="wrap catalog">
      <div className="panel admin-panel admin-login">
        <Brand /><h1>Admin login</h1>
        <AdminLogin />
        <Link href="/">Back to storefront</Link>
      </div>
    </main>;
  }
  const [settings, products] = await Promise.all([
    ['', 'site-content', 'offers', 'store-settings', 'whatsapp'].includes(section[0] ?? '') ? serverApi('/settings') : null,
    ['account', 'store-settings'].includes(route) ? [] : serverApi('/admin/products', { admin: true }),
  ]);
  let title;
  let content;
  let action;

  switch (route) {
    case '':
      title = 'Dashboard';
      action = addProductLink;
      content = <>
        <dl className="admin-stats">
          <div className="step"><dt>Total products</dt><dd>{products.length}</dd></div>
          <div className="step"><dt>In stock</dt><dd>{products.filter(item => !item.customisable && item.stock > 0).length}</dd></div>
          <div className="step"><dt>Shown on home page</dt><dd>{products.filter(item => item.featured && item.published && !item.mock).length}</dd></div>
          <div className="step"><dt>Out of stock</dt><dd>{products.filter(item => !item.customisable && item.stock === 0).length}</dd></div>
        </dl>
        <p>Current theme · <strong>{settings.theme === 'christmas' ? 'Christmas' : 'Normal'}</strong></p>
        <Link className="btn outline small" href="/admin/store-settings">Store settings</Link>
        <h2>Your products</h2><ProductList products={products} />
      </>;
      break;
    case 'products':
      title = 'Products';
      action = addProductLink;
      content = <ProductList products={products} />;
      break;
    case 'site-content':
    case 'site-content/normal':
    case 'site-content/christmas': {
      title = 'Site content';
      const editTheme = section[1] ?? settings.theme;
      const initialContent = settings.content[editTheme];
      content = <>
        <nav className="content-theme-links" aria-label="Content theme">
          <Link className="btn outline small" aria-current={editTheme === 'normal' ? 'page' : undefined} href="/admin/site-content/normal">Normal content</Link>
          <Link className="btn outline small" aria-current={editTheme === 'christmas' ? 'page' : undefined} href="/admin/site-content/christmas">Christmas content</Link>
        </nav>
        <SiteContentEditor key={editTheme} theme={editTheme} initialContent={initialContent} products={products} />
      </>;
      break;
    }
    case 'offers':
      title = 'Offer banner';
      content = <SiteContentEditor initialContent={settings.offer} products={products} />;
      break;
    case 'store-settings':
      title = 'Store settings';
      content = <><ThemePicker theme={settings.theme} /><Link className="btn outline" href="/admin/whatsapp">Edit WhatsApp ordering</Link></>;
      break;
    case 'whatsapp':
      title = 'WhatsApp ordering';
      content = <>
        <WhatsAppEditor settings={settings.whatsapp} product={products[0]} />
        <ContactSettings contact={settings.contact} />
      </>;
      break;
    case 'account':
      title = 'Account';
      content = <div className="panel admin-panel"><h2>Owner account</h2>
        <strong>{account.name}</strong><p>{account.email}</p>
      </div>;
      break;
    default: {
      if (section.length !== 2 || section[0] !== 'products') notFound();
      const isNew = section[1] === 'new';
      const product = products.find(item => item.slug === section[1]);
      if (!isNew && !product) notFound();
      title = isNew ? 'Add product' : `Edit ${product.name}`;
      content = product?.deleting ? <>
        <p className="muted">This product is hidden. Retry deletion to finish removing its media and catalog record.</p>
        <DeleteProduct product={product} />
      </> : <>
        <ProductDetailsEditor key={product?.id ?? 'new'} product={product} />
        {product && <>
          <StockEditor key={`stock:${product.id}`} id={product.id} stock={product.stock} />
          <ProductMediaEditor key={`media:${product.id}`} productId={product.id} product={product} />
          {product.published && !product.mock && <Link prefetch={false} className="btn outline small" href={`/products/${product.slug}`}>View product</Link>}
          <DeleteProduct product={product} />
        </>}
      </>;
    }
  }

  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <Brand />
      <nav aria-label="Admin navigation">{sections.map(([href, label]) =>
        <Link key={href} href={href} aria-current={`/admin${route ? '/' + route : ''}` === href ? 'page' : undefined}>{label}</Link>)}
      </nav>
      <Link prefetch={false} className="admin-website" href="/">View storefront</Link>
      <LogoutButton />
    </aside>
    <main id="main" className="admin-main">
      <p className="eyebrow">Lumino administration</p>
      <div className="section-heading"><h1>{title}</h1>{action}</div>
      {content}
    </main>
  </div>;
}

