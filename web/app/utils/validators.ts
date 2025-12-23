/**
 * Validation des champs requis
 */
export function isRequired(value: string | undefined | null): boolean {
  return value !== undefined && value !== null && value.trim() !== "";
}

/**
 * Validation email
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validation téléphone français
 */
export function isValidPhone(phone: string): boolean {
  // 10 chiffres, commence par 0
  const cleaned = phone.replace(/\s/g, "");
  const phoneRegex = /^0[1-9]\d{8}$/;
  return phoneRegex.test(cleaned);
}

/**
 * Validation code postal français
 */
export function isValidZipCode(zipCode: string): boolean {
  const zipRegex = /^\d{5}$/;
  return zipRegex.test(zipCode);
}

/**
 * Validation nom d'événement
 */
export function isValidEventName(name: string): boolean {
  return name.trim().length >= 2 && name.trim().length <= 100;
}

/**
 * Validation nombre d'éléments
 */
export function isValidElementCount(count: number): boolean {
  return Number.isInteger(count) && count > 0 && count <= 10000;
}

/**
 * Validation date (doit être future ou présente)
 */
export function isValidFutureDate(dateStr: string): boolean {
  const date = new Date(dateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return date >= now;
}

/**
 * Validation plage de dates (début < fin)
 */
export function isValidDateRange(startDate: string, endDate: string): boolean {
  const start = new Date(startDate);
  const end = new Date(endDate);
  return start < end;
}

/**
 * Sanitize input (enlève les caractères dangereux)
 */
export function sanitizeInput(input: string): string {
  return input
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;");
}

/**
 * Validation URL
 */
export function isValidUrl(url: string): boolean {
  try {
    const urlObj = new URL(url);
    return urlObj.protocol === "http:" || urlObj.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Validation longueur min/max
 */
export function isValidLength(
  value: string,
  min: number,
  max: number
): boolean {
  const length = value.trim().length;
  return length >= min && length <= max;
}
