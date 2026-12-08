import { allocationTotals } from '../src/screens/documents/voucher/allocationUtils';
import type { AllocationDetail } from '../src/types/voucher';

const row = (p: Partial<AllocationDetail>): AllocationDetail => ({
  id: 'x',
  voucherId: 'v',
  voucherCode: 'VPI',
  voucherNo: '001',
  voucherDate: '2026-12-01',
  ...p,
});

describe('allocationTotals', () => {
  it('trả 0 khi không có dòng', () => {
    expect(allocationTotals(undefined)).toEqual({ payment: 0, discount: 0 });
    expect(allocationTotals([])).toEqual({ payment: 0, discount: 0 });
  });

  it('cộng tiền thanh toán và chiết khấu, bỏ qua null', () => {
    expect(
      allocationTotals([
        row({ paymentAmount: 1000, discountAmount: 50 }),
        row({ paymentAmount: null, discountAmount: null }),
        row({ paymentAmount: 2500 }),
      ]),
    ).toEqual({ payment: 3500, discount: 50 });
  });
});
