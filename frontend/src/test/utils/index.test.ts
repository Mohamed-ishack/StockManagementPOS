import { describe, it, expect } from 'vitest';
import { formatCurrency, formatDate } from '../../utils';

describe('Frontend Formatting and Calculation Utilities', () => {
  describe('formatCurrency', () => {
    it('formats positive currency amounts accurately in INR', () => {
      const res = formatCurrency(1250.5);
      // Clean non-breaking spaces if any
      expect(res.replace(/\u00a0/g, ' ')).toMatch(/₹\s?1,250.50/);
    });

    it('handles zero correctly', () => {
      const res = formatCurrency(0);
      expect(res.replace(/\u00a0/g, ' ')).toMatch(/₹\s?0.00/);
    });

    it('handles null, undefined and NaN values safely without crashing', () => {
      expect(formatCurrency(null)).toBe('₹0.00');
      expect(formatCurrency(undefined)).toBe('₹0.00');
      expect(formatCurrency(NaN)).toBe('₹0.00');
    });
  });

  describe('formatDate', () => {
    it('formats ISO date strings nicely', () => {
      const formatted = formatDate('2026-10-13');
      expect(formatted).toContain('2026');
      expect(formatted).toContain('Oct');
    });

    it('returns fallback dash for null and undefined dates', () => {
      expect(formatDate(null)).toBe('-');
      expect(formatDate(undefined)).toBe('-');
      expect(formatDate('')).toBe('-');
    });
  });
});
