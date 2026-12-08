/** Bám theo web vaOnline2026: src/api/types/order.types.ts (chỉ các trường app hiển thị) */

import type { DocumentReference } from './document';

/** Chứng từ lấy Revenue làm giao dịch (web: LIST_VOUCHER_CODE_REVENUE) */
export const LIST_VOUCHER_CODE_REVENUE = [
  'PBG',
  'DBH',
  'HDB',
  'PBH',
  'PDV',
  'PTL',
  'GHB',
  'PXK',
];

export interface OrderDetail {
  id: string;
  ord?: number;
  productCode?: string | null;
  productName?: string | null;
  description?: string | null;
  warehouseCode?: string | null;
  toWarehouseCode?: string | null;
  unitCode?: string | null;
  quantity?: number | null;
  price?: number | null;
  priceLC?: number | null;
  amount?: number | null;
  amountLC?: number | null;
  /** Giá bán / doanh thu — dùng thay price / amount với mã LIST_VOUCHER_CODE_REVENUE */
  salePrice?: number | null;
  salePriceLC?: number | null;
  revenue?: number | null;
  revenueLC?: number | null;
  discountPercent?: number | null;
  discountAmount?: number | null;
  lotCode?: string | null;
  sourceOrderNo?: string | null;
}

export interface Order {
  id: string;
  voucherCode: string;
  orderNo: string;
  orderDate: string;
  currencyCode?: string | null;
  exchangeRate?: number | null;
  partnerCode?: string | null;
  partnerName?: string | null;
  partnerTaxCode?: string | null;
  partnerAddress?: string | null;
  contactName?: string | null;
  employeeCode?: string | null;
  description?: string | null;
  deliveryDate?: string | null;
  deliveryLocation?: string | null;
  totalGoodsAmount?: number | null;
  totalGoodsAmountLC?: number | null;
  totalDiscountAmount?: number | null;
  totalDiscountAmountLC?: number | null;
  totalTaxAmount?: number | null;
  totalTaxAmountLC?: number | null;
  totalAmount?: number | null;
  totalAmountLC?: number | null;
  status: 0 | 1;
  userNewCode?: string | null;
  dateNew?: string | null;
  details?: OrderDetail[];
  /** Chứng từ tham chiếu */
  referenceIds?: DocumentReference[] | null;
}

export interface OrderPage {
  total: number;
  pos: number;
  data: Order[];
}
