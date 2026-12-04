import {
  canAccessModule,
  hasAnyPermission,
  hasPermission,
  voucherPermission,
} from '../src/permissions/rules';

const granted = (...keys: string[]) =>
  Object.fromEntries(keys.map(k => [k, true])) as Record<string, boolean>;

describe('permission rules', () => {
  it('builds backend voucher keys', () => {
    expect(voucherPermission('PTT', 'Delete')).toBe(
      'VaOneApi.Vouchers.PTT.Delete',
    );
  });

  it('matches exact keys only (parent group does not grant Delete)', () => {
    const p = granted('VaOneApi.Vouchers.PTT', 'VaOneApi.Vouchers.PTT.View');
    expect(hasPermission(p, 'VaOneApi.Vouchers.PTT.View')).toBe(true);
    expect(hasPermission(p, 'VaOneApi.Vouchers.PTT.Delete')).toBe(false);
  });

  it('array requirement means ALL, list check means ANY', () => {
    const p = granted('A', 'B');
    expect(hasPermission(p, ['A', 'B'])).toBe(true);
    expect(hasPermission(p, ['A', 'C'])).toBe(false);
    expect(hasAnyPermission(p, ['C', 'B'])).toBe(true);
    expect(hasPermission(p, undefined)).toBe(true);
  });

  it('CashBank visible with any voucher view or cash-out exchange', () => {
    expect(canAccessModule({}, 'CashBank')).toBe(false);
    expect(
      canAccessModule(granted('VaOneApi.Vouchers.GBN.View'), 'CashBank'),
    ).toBe(true);
    expect(
      canAccessModule(granted('VaOneApi.CashOutExchange.Execute'), 'CashBank'),
    ).toBe(true);
    // Quyền Create không đủ để thấy phân hệ
    expect(
      canAccessModule(granted('VaOneApi.Vouchers.PTT.Create'), 'CashBank'),
    ).toBe(false);
  });

  it('modules without backend rules are always visible', () => {
    expect(canAccessModule({}, 'Home')).toBe(true);
    expect(canAccessModule({}, 'Tax')).toBe(true);
    expect(canAccessModule({}, 'Reports')).toBe(true);
  });
});
