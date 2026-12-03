import Link from 'next/link';
import { PageHeading } from '../components/storefront';

export default function NotFound() {
  return <main id="main"><PageHeading label="Lumino">Page not found</PageHeading>
    <div className="wrap catalog"><Link href="/products" className="btn">Browse products</Link></div>
  </main>;
}

