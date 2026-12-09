import { getTimeRange, TimeRangeKey } from '@/utils/timeRange';

/** Body gửi POST /api/app/inventory-cost/calculate (web: IFilterInventoryCostCalculate) */
export interface InventoryCostBody {
  time: string;
  fromDate: string; // YYYY-MM-DD
  toDate: string; // YYYY-MM-DD
  productIds: string[];
  /** Rỗng = tất cả kho (web gửi "") */
  warehouseId: string;
}

/**
 * Tạo body từ lựa chọn trên form. Kỳ phải là tháng / quý / năm
 * (web: TimeRange forMonth — không có ngày, tuần, "tất cả").
 */
export const buildInventoryCostBody = (
  time: TimeRangeKey,
  warehouseId: string | null,
  productIds: string[],
  now = new Date(),
  year = now.getFullYear(),
): InventoryCostBody => {
  const range = getTimeRange(time, now, year);
  if (!range) {
    throw new Error(`Kỳ "${time}" không hợp lệ cho tính giá xuất kho`);
  }
  return {
    time,
    fromDate: range.from,
    toDate: range.to,
    productIds: [...new Set(productIds)],
    warehouseId: warehouseId ?? '',
  };
};
