import { cache } from 'react';
import { catalogTag, serverApi } from './api-server.js';

export const getCatalog = cache(() => serverApi('/products', { tag: catalogTag }));
export const getCatalogProduct = cache(async slug => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 60) return null;
  return serverApi(`/products/${slug}`, { missing: true, tag: catalogTag });
});
