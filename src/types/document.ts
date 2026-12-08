/**
 * Kiểu dùng chung cho mọi loại chứng từ (voucher, order, assetVoucher, asset).
 * Web vaOnline2026: src/api/types/order.types.ts (IReferenceSelectItem)
 */

/** 1 chứng từ tham chiếu (web: `referenceIds`, nhãn "Tham chiếu") */
export interface DocumentReference {
  id: string;
  voucherCode: string;
  voucherNo: string;
  voucherName?: string | null;
}
