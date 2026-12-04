/** Bám theo web vaOnline2026: src/api/types/voucher.types.ts (chỉ các trường app dùng) */

export type VoucherStatus = 0 | 1; // 0: Lưu nháp, 1: Đã ghi sổ

export interface VoucherDetail {
  id: string;
  /** TK Nợ */
  daCode?: string;
  daPartnerCode?: string;
  daPartnerName?: string;
  daBankAccountNumber?: string;
  daCashFlowName?: string;
  /** TK Có */
  caCode?: string;
  caPartnerCode?: string;
  caPartnerName?: string;
  caBankAccountNumber?: string;
  caCashFlowName?: string;
  amount?: number;
  amountLC?: number;
  description?: string;
}

/** Bám theo web: ITaxDetail (chỉ các trường app hiển thị) */
export interface TaxDetail {
  id: string;
  taxCategoryCode?: string;
  itemName?: string;
  taxPartnerName?: string;
  taxCode?: string;
  description?: string;
  daCode?: string;
  caCode?: string;
  amountWithoutTax?: number;
  amountWithoutTaxLC?: number;
  taxPercentage?: number;
  taxAmount?: number;
  taxAmountLC?: number;
  invoiceTemplate?: string;
  invoiceSymbol?: string;
  invoiceNo?: string;
  invoiceDate?: string;
  partnerCode?: string;
  partnerName?: string;
}

export interface Voucher {
  id: string;
  voucherCode: string;
  defaultAccountCode?: string;
  voucherNo: string;
  voucherDate: string;
  partnerCode?: string;
  partnerName?: string;
  partnerAddress?: string;
  partnerTaxCode?: string;
  invoiceNo?: string;
  bankAccountNumber?: string;
  reason?: string;
  contactName?: string;
  currencyCode?: string;
  exchangeRate?: number;
  attachedDocCount?: string;
  amount?: number;
  amountLC?: number;
  totalTaxAmount?: number;
  totalTaxAmountLC?: number;
  totalAmount?: number;
  totalAmountLC?: number;
  status: VoucherStatus;
  userNewCode?: string;
  dateNew?: string;
  details?: VoucherDetail[];
  /** Chi tiết thuế (web: ITaxDetail) — chỉ có khi chứng từ có thuế */
  taxDetails?: TaxDetail[];
}

export interface FilterCondition {
  id: string;
  columnName: string;
  columnType: 'string' | 'date' | 'int' | 'bool' | 'guid' | 'decimal';
  operator: '=' | '!=' | '>=' | '>' | '<=' | '<';
  value: unknown;
  hidden?: boolean;
}

export interface SorterCondition {
  columnName: string;
  operator: 'asc' | 'desc';
}

/** Body của POST /api/app/voucher/pages */
export interface FilterPage {
  start: number;
  count: number;
  quickSearch: string;
  filterConditions: FilterCondition[];
  sorterConditions: SorterCondition[];
}

export interface VoucherPage {
  total: number;
  pos: number;
  data: Voucher[];
}
