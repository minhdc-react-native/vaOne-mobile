/**
 * Chứng từ liên kết của voucher (web: IAllocationDetail, tab "paymentVoucher").
 * Hàm thuần — test ở __tests__/allocationUtils.test.ts
 */
import type { AllocationDetail } from '@/types/voucher';

export interface AllocationTotals {
  payment: number;
  discount: number;
}

const num = (v?: number | null) =>
  typeof v === 'number' && isFinite(v) ? v : 0;

/** Tổng tiền thanh toán + chiết khấu của các dòng liên kết */
export const allocationTotals = (
  rows?: AllocationDetail[] | null,
): AllocationTotals =>
  (rows ?? []).reduce<AllocationTotals>(
    (acc, r) => ({
      payment: acc.payment + num(r.paymentAmount),
      discount: acc.discount + num(r.discountAmount),
    }),
    { payment: 0, discount: 0 },
  );
