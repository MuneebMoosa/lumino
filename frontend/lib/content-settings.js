import { themes } from './theme-config.js';

export const contentLimits = { headline: 80, caption: 180, shopLabel: 40, featuredLabel: 40, featuredHeading: 60 };
export const offerLimits = { offerText: 100, offerLinkLabel: 40 };

function validatedText(defaults, overrides, limits) {
  return Object.fromEntries(Object.entries(limits).map(([field, limit]) => {
    const value = typeof overrides[field] === 'string' ? overrides[field].trim().slice(0, limit) : '';
    return [field, value || defaults[field]];
  }));
}

export function contentSettings(theme, overrides = {}) {
  return { ...themes[theme], ...validatedText(themes[theme], overrides, contentLimits) };
}

export function offerSettings(overrides = {}) {
  const defaults = { offerText: 'Lumino offers', offerLinkLabel: 'Shop the sale' };
  return {
    ...validatedText(defaults, overrides, offerLimits),
    offerEnabled: typeof overrides.offerEnabled === 'boolean' ? overrides.offerEnabled : true,
    offerProduct: typeof overrides.offerProduct === 'string' && /^[a-z0-9-]{1,60}$/.test(overrides.offerProduct)
      ? overrides.offerProduct : 'all',
  };
}

