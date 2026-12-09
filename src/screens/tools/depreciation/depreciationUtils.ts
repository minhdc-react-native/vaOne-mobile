import { getTimeRange, TimeRangeKey } from '@/utils/timeRange';

/** Body POST /api/app/fixed-asset-depreciation/calculate (web: fixedAssetToolsService.fixedAssetDepreciationCalculate) */
export interface DepreciationBody {
  /** 1 tính khấu hao tài sản cố định, 2 tính phân bổ công cụ dụng cụ */
  type: 1 | 2;
  fromDate: string; // YYYY-MM-DD
  toDate: string; // YYYY-MM-DD
}

/** Kỳ phải là tháng / quý / năm (web: TimeRange forMonth). Web không gửi `time`. */
export const buildDepreciationBody = (
  type: 1 | 2,
  time: TimeRangeKey,
  now = new Date(),
  year = now.getFullYear(),
): DepreciationBody => {
  const range = getTimeRange(time, now, year);
  if (!range) {
    throw new Error(`Kỳ "${time}" không hợp lệ cho tính khấu hao / phân bổ`);
  }
  return { type, fromDate: range.from, toDate: range.to };
};
