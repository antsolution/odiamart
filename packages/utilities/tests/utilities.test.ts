import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  calculateDistanceKm,
  estimateDeliveryMinutes,
  slugify,
  isValidIndianMobile,
  isValidIndianPincode,
  isValidGSTIN,
} from '../src/index';

describe('@odiamart/utilities', () => {
  it('formats currency correctly in INR format', () => {
    expect(formatCurrency(1500)).toContain('1,500.00');
    expect(formatCurrency(26.5)).toContain('26.50');
  });

  it('calculates distance and enforces 20-45 mins delivery SLA target', () => {
    // Distance between Saheed Nagar (20.2912, 85.8456) and Patia (20.3541, 85.8164) is ~7.5 km
    const dist = calculateDistanceKm(20.2912, 85.8456, 20.3541, 85.8164);
    expect(dist).toBeGreaterThan(6);
    expect(dist).toBeLessThan(9);

    // 2 km delivery: min 20 mins
    expect(estimateDeliveryMinutes(2)).toBe(22);
    // 0.5 km delivery: clamped to 20 mins
    expect(estimateDeliveryMinutes(0.5)).toBe(20);
    // 15 km delivery: capped at 45 mins
    expect(estimateDeliveryMinutes(15)).toBe(45);
  });

  it('validates Indian mobile, PIN code and GSTIN formats', () => {
    expect(isValidIndianMobile('+919876543210')).toBe(true);
    expect(isValidIndianMobile('9437012345')).toBe(true);
    expect(isValidIndianMobile('12345')).toBe(false);

    expect(isValidIndianPincode('751007')).toBe(true);
    expect(isValidIndianPincode('753012')).toBe(true);
    expect(isValidIndianPincode('012345')).toBe(false);

    expect(isValidGSTIN('21AAACU1234D1Z5')).toBe(true);
    expect(isValidGSTIN('INVALID_GST')).toBe(false);
  });

  it('creates clean URL slugs', () => {
    expect(slugify('Utkal Fresh Mart - Saheed Nagar')).toBe('utkal-fresh-mart---saheed-nagar'.replace(/--+/g, '-'));
  });
});
