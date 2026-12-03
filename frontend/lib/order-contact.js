export function isOrderPhone(value) {
  const digits = value.replace(/\D/g, '');
  return /^\+?[0-9][0-9 ()-]*[0-9]$/.test(value)
    && digits.length >= 7 && digits.length <= 15 && !/^(\d)\1+$/.test(digits);
}
