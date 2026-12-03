export const featureLimits = { count: 12, label: 48, value: 96 };
export const validNumber = value => typeof value === 'string' && /^[1-9]\d{6,14}$/.test(value);

function parseFeatures(rows) {
  if (!Array.isArray(rows) || rows.length > featureLimits.count) return null;
  const features = [];
  const labels = new Set();
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 2) return null;
    const [value, label] = row;
    if (typeof label !== 'string' || typeof value !== 'string'
      || !label.trim() || !value.trim() || label.length > featureLimits.label || value.length > featureLimits.value) return null;
    const key = label.trim().toLowerCase();
    if (labels.has(key)) return null;
    labels.add(key);
    features.push([value.trim(), label.trim()]);
  }
  return features;
}

export function parseProductDetails(fields) {
  if (!fields) return null;
  const { name, description, originalPrice, discountedPrice } = fields;
  if (typeof name !== 'string' || !name.trim() || name.length > 90
    || typeof description !== 'string' || !description.trim() || description.length > 400
    || typeof originalPrice !== 'string' || !/^[1-9]\d{0,6}$/.test(originalPrice)
    || (discountedPrice !== '' && (typeof discountedPrice !== 'string'
      || !/^[1-9]\d{0,6}$/.test(discountedPrice) || Number(discountedPrice) >= Number(originalPrice)))) return null;
  const specifications = fields.specifications === undefined ? undefined : parseFeatures(fields.specifications);
  if (specifications === null) return null;
  return { name: name.trim(), description: description.trim(), originalPrice: Number(originalPrice),
    discountedPrice: discountedPrice === '' ? undefined : Number(discountedPrice),
    ...(specifications !== undefined && { specifications }) };
}


