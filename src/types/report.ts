/** Bám theo web vaOnline2026: src/api/types/reports/cashBook.types.ts */

export interface ReportResponse<T = Record<string, unknown>> {
  data: T[];
  parameter: Record<string, unknown>;
}

/** Tài khoản kế toán (chỉ các trường app dùng) — web: IAccount */
export interface Account {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  isForeignCurrency?: boolean;
  isEndItem?: boolean;
  children?: Account[];
}

/** Tham số gửi lên POST /api/app/report/cash-book-report */
export interface CashBookParameter {
  time: string;
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
  accountCode: string;
  currencyMode: 'converted';
}

/** 1 dòng sổ quỹ (server trả cả dòng tổng hợp: đầu kỳ, phát sinh, cuối kỳ) */
export interface CashBookRow {
  id?: string;
  voucherOrderId?: string | null;
  voucherCode?: string | null;
  postingDate?: string | null;
  voucherDate?: string | null;
  receiptVoucherNo?: string | null;
  paymentVoucherNo?: string | null;
  accountCode?: string | null;
  accountCodeGroup?: string | null;
  currencyCode?: string | null;
  description?: string | null;
  receiptAmount?: number | null;
  receiptAmountLC?: number | null;
  paymentAmount?: number | null;
  paymentAmountLC?: number | null;
  exchangeRate?: number | null;
  balanceAmount?: number | null;
  balanceAmountLC?: number | null;
  partnerCode?: string | null;
  partnerName?: string | null;
  bold?: boolean | null;
  isNotPrint?: boolean;
}
