/** Web: features/order/hooks/useOrderDetailCalculator.ts (LIST_VOUCHER_CODE_REVENUE) */
import { LIST_VOUCHER_CODE_REVENUE, OrderDetail } from '@/types/order';

/** Mã chứng từ bán hàng: dòng hiển thị giá bán / doanh thu thay cho giá / thành tiền */
export const isRevenueVoucher = (code: string) =>
  LIST_VOUCHER_CODE_REVENUE.includes(code);

/** Giá + thành tiền (nguyên tệ và quy đổi) hiển thị trên 1 dòng order */
export const orderLineValues = (d: OrderDetail, revenue: boolean) =>
  revenue
    ? {
        price: d.salePrice,
        priceLC: d.salePriceLC,
        amount: d.revenue,
        amountLC: d.revenueLC,
      }
    : {
        price: d.price,
        priceLC: d.priceLC,
        amount: d.amount,
        amountLC: d.amountLC,
      };
