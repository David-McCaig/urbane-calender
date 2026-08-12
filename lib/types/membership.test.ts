import { describe, expect, it } from 'vitest';
import { canEditCalendar, canViewMembers } from '@/lib/types/membership';

describe('canEditCalendar', () => {
  it('allows scheduling roles and rejects sales or missing memberships', () => {
    expect(canEditCalendar('owner')).toBe(true);
    expect(canEditCalendar('manager')).toBe(true);
    expect(canEditCalendar('mechanic')).toBe(true);
    expect(canEditCalendar('sales')).toBe(false);
    expect(canEditCalendar(null)).toBe(false);
  });
});

describe('canViewMembers', () => {
  it('allows existing staff roles and rejects sales or missing memberships', () => {
    expect(canViewMembers('owner')).toBe(true);
    expect(canViewMembers('manager')).toBe(true);
    expect(canViewMembers('mechanic')).toBe(true);
    expect(canViewMembers('sales')).toBe(false);
    expect(canViewMembers(null)).toBe(false);
  });
});
