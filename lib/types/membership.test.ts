import { describe, expect, it } from 'vitest';
import { canEditCalendar } from '@/lib/types/membership';

describe('canEditCalendar', () => {
  it('allows scheduling roles and rejects sales or missing memberships', () => {
    expect(canEditCalendar('owner')).toBe(true);
    expect(canEditCalendar('manager')).toBe(true);
    expect(canEditCalendar('mechanic')).toBe(true);
    expect(canEditCalendar('sales')).toBe(false);
    expect(canEditCalendar(null)).toBe(false);
  });
});
