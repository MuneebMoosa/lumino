export const whatsappUrl = (message, number) =>
  number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;

