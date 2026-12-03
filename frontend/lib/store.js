export const whatsappUrl = (message, number) =>
  number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;

export const customiseWhatsAppUrl = (product, number) => whatsappUrl(
  `Hi Lumino! I’d like to customise ${product.name}. Can you help me choose the options and share a quote?`, number,
);

