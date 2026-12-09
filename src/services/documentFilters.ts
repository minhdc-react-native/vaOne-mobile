import type { FilterCondition } from '@/types/voucher';
import { getTimeRange, TimeRangeKey } from '@/utils/timeRange';

export interface DocumentQuery {
  voucherCode: string;
  period: TimeRangeKey;
  /** Năm của kỳ (mặc định năm hiện tại ở màn gọi) */
  year: number;
  status?: 0 | 1;
  quickSearch?: string;
}

/**
 * Bộ lọc danh sách chứng từ (giống web orderPage / voucherPage):
 * mã chứng từ + khoảng ngày của kỳ + trạng thái ghi sổ.
 * `dateColumn`: 'voucherDate' (voucher) hoặc 'orderDate' (order).
 */
export const buildDocumentFilters = (
  { voucherCode, period, year, status }: DocumentQuery,
  dateColumn: 'voucherDate' | 'orderDate',
): FilterCondition[] => {
  const filters: FilterCondition[] = [
    {
      id: 'idVoucherCode',
      columnName: 'voucherCode',
      columnType: 'string',
      operator: '=',
      value: voucherCode,
      hidden: true,
    },
  ];
  const range = getTimeRange(period, new Date(), year);
  if (range) {
    filters.push(
      {
        id: 'idFromDate',
        columnName: dateColumn,
        columnType: 'date',
        operator: '>=',
        value: range.from,
        hidden: true,
      },
      {
        id: 'idToDate',
        columnName: dateColumn,
        columnType: 'date',
        operator: '<=',
        value: range.to,
        hidden: true,
      },
    );
  }
  if (status !== undefined) {
    filters.push({
      id: 'idStatus',
      columnName: 'status',
      columnType: 'int',
      operator: '=',
      value: status,
      hidden: true,
    });
  }
  return filters;
};
