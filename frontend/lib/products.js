const products = [
  {
    id: 'starfall-mini', slug: 'starfall-mini', name: 'Lumino Starfall Mini',
    description: 'A small string of hanging lights with big Christmas magic. Dynamic lighting effects for every celebration.',
    images: [{ src: '/images/starfall-illustration.svg', alt: 'Design illustration of hanging Starfall Mini lights' }],
    originalPrice: 2499, discountedPrice: 1999, stock: 12,
    specifications: [
      ['90', 'addressable LED pixels'], ['15', 'hanging drops'],
      ['Bluetooth', 'app control'], ['Remote', 'control included'],
    ],
    featured: true, published: true, mock: false,
  },
  {
    id: 'glowline', slug: 'glowline', name: 'Lumino Glowline',
    description: 'A warm string of lights for shelves, windows and festive corners.',
    images: [], originalPrice: 1299, stock: 5,
    specifications: [['Warm white', 'light colour'], ['5 m', 'string length']],
    featured: true, published: true, mock: true,
  },
  {
    id: 'twinkle-curtain', slug: 'twinkle-curtain', name: 'Lumino Twinkle Curtain',
    description: 'A curtain of soft lights for windows and celebration backdrops.',
    images: [], originalPrice: 1799, stock: 0,
    specifications: [['Warm white', 'light colour'], ['Curtain', 'light arrangement']],
    featured: true, published: true, mock: true,
  },
];

export const getProducts = () => products.filter(product => product.published);
export const getProduct = slug => getProducts().find(product => product.slug === slug);
export const canBuyNow = product => Boolean(product?.published && !product.customisable && product.stock > 0);
export const hasOffer = product => !product.customisable && product.discountedPrice > 0 && product.discountedPrice < product.originalPrice;
export const unitPrice = product => product.customisable ? product.originalPrice : product.discountedPrice ?? product.originalPrice;
export const money = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format;

