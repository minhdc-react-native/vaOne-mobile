/** Bám theo web vaOnline2026: src/api/types/order.types.ts (chỉ các trường app hiển thị) */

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
}

export interface OrderPage {
  total: number;
  pos: number;
  data: Order[];
}
