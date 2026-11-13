/**
 * OdiaMart Shared Utilities
 */

/**
 * Format a numeric amount to Indian Rupee (INR) currency string.
 * Example: 1450.5 => "₹1,450.50"
 */
export function formatCurrency(amount: number | string, includeDecimals = true): string {
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(numericAmount)) return '₹0.00';

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: includeDecimals ? 2 : 0,
  }).format(numericAmount);
}

/**
 * Format timestamp in Asia/Kolkata (IST) timezone.
 */
export function formatDateIST(dateInput: string | number | Date): string {
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/**
 * Calculate Haversine distance in Kilometers between two geographic coordinates.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Estimate delivery SLA minutes based on store preparation time and distance.
 * Target SLA: 20-45 minutes.
 */
export function estimateDeliveryMinutes(distanceKm: number, prepTimeMinutes = 15): number {
  const travelTimeMinutes = Math.ceil(distanceKm * 3.5);
  const total = prepTimeMinutes + travelTimeMinutes;
  return Math.max(20, Math.min(45, total));
}

/**
 * Convert string into clean URL slug.
 */
export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-');
}

/**
 * Validate 10-digit Indian Mobile Number.
 */
export function isValidIndianMobile(phone: string): boolean {
  const cleaned = phone.replace(/[\s+-]/g, '');
  return /^[6-9]\d{9}$/.test(cleaned.slice(-10));
}

/**
 * Validate 6-digit Indian Postal PIN Code.
 */
export function isValidIndianPincode(pincode: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pincode.trim());
}

/**
 * Validate Indian GSTIN (Goods and Services Tax Identification Number).
 */
export function isValidGSTIN(gstin: string): boolean {
  const regex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  return regex.test(gstin.trim().toUpperCase());
}
