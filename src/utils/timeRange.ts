/**
 * Bộ lọc thời gian — bám theo web vaOnline2026:
 * src/constants/options.ts (TIME_OPTIONS) và src/shared/utils/helper.ts (getTimeRange).
 * Mã kỳ giữ nguyên như web để gửi lên server (tham số `time` của báo cáo).
 */
import { toIsoDate } from './format';

export const MONTH_KEYS = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
] as const;
export const QUARTER_KEYS = ['q1', 'q2', 'q3', 'q4'] as const;
export const DAY_KEYS = [
  'today',
  'yesterday',
  'this_week',
  'last_week',
] as const;
export const PERIOD_KEYS = [
  'this_month',
  'last_month',
  'this_quarter',
  'last_quarter',
  'this_year',
  'last_year',
] as const;

type MonthKey = (typeof MONTH_KEYS)[number];
type QuarterKey = (typeof QUARTER_KEYS)[number];

export type TimeRangeKey =
  | 'all'
  | (typeof DAY_KEYS)[number]
  | MonthKey
  | QuarterKey
  | (typeof PERIOD_KEYS)[number];

export interface TimeRangeGroup {
  key: 'day' | 'month' | 'quarter' | 'period';
  items: readonly TimeRangeKey[];
  /** Số cột khi hiển thị dạng lưới */
  columns: 2 | 4;
}

/** Thứ tự nhóm trong bảng chọn (giống thứ tự TIME_OPTIONS của web) */
export const TIME_RANGE_GROUPS: TimeRangeGroup[] = [
  { key: 'day', items: DAY_KEYS, columns: 2 },
  { key: 'month', items: MONTH_KEYS, columns: 4 },
  { key: 'quarter', items: QUARTER_KEYS, columns: 4 },
  { key: 'period', items: PERIOD_KEYS, columns: 2 },
];

export interface DateRange {
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
}

const range = (from: Date, to: Date): DateRange => ({
  from: toIsoDate(from),
  to: toIsoDate(to),
});
const month = (y: number, m: number) =>
  range(new Date(y, m, 1), new Date(y, m + 1, 0));
/** q: 1..4 */
const quarter = (y: number, q: number) =>
  range(new Date(y, (q - 1) * 3, 1), new Date(y, q * 3, 0));

/**
 * Khoảng ngày của kỳ lọc; `all` -> null (không giới hạn).
 * `year` mặc định là năm của `now`; ngày / tháng hiện tại lấy từ `now`.
 */
export const getTimeRange = (
  key: TimeRangeKey,
  now = new Date(),
  year = now.getFullYear(),
): DateRange | null => {
  const y = year;
  const m = now.getMonth();
  const d = now.getDate();
  const q = Math.floor(m / 3) + 1;
  // Tuần bắt đầu từ thứ Hai (giống web)
  const mondayOffset = (now.getDay() + 6) % 7;

  switch (key) {
    case 'all':
      return null;
    case 'today':
      return range(new Date(y, m, d), new Date(y, m, d));
    case 'yesterday':
      return range(new Date(y, m, d - 1), new Date(y, m, d - 1));
    case 'this_week':
      return range(
        new Date(y, m, d - mondayOffset),
        new Date(y, m, d - mondayOffset + 6),
      );
    case 'last_week':
      return range(
        new Date(y, m, d - mondayOffset - 7),
        new Date(y, m, d - mondayOffset - 1),
      );
    case 'this_month':
      return month(y, m);
    case 'last_month':
      return month(y, m - 1); // Date tự lùi năm khi m = 0
    case 'this_quarter':
      return quarter(y, q);
    case 'last_quarter':
      return q === 1 ? quarter(y - 1, 4) : quarter(y, q - 1);
    case 'this_year':
      return range(new Date(y, 0, 1), new Date(y, 11, 31));
    case 'last_year':
      return range(new Date(y - 1, 0, 1), new Date(y - 1, 11, 31));
    default: {
      const mi = MONTH_KEYS.indexOf(key as MonthKey);
      if (mi >= 0) {
        return month(y, mi);
      }
      const qi = QUARTER_KEYS.indexOf(key as QuarterKey);
      return quarter(y, qi + 1);
    }
  }
};

/**
 * Danh sách năm chọn được: từ năm `startDate` (ngày khai báo của ĐVCS) đến năm hiện tại,
 * năm mới nhất đứng trước. Không có / không hợp lệ -> chỉ năm hiện tại.
 */
export const yearOptions = (
  startDate: string | null | undefined,
  now = new Date(),
): number[] => {
  const current = now.getFullYear();
  const start = Number.parseInt(startDate?.slice(0, 4) ?? '', 10);
  const first = Number.isFinite(start) && start <= current ? start : current;
  const years: number[] = [];
  for (let y = current; y >= first; y--) {
    years.push(y);
  }
  return years;
};

/** Tháng / quý hiện tại — để đánh dấu trong bảng chọn */
export const currentMonthKey = (now = new Date()) => MONTH_KEYS[now.getMonth()];
export const currentQuarterKey = (now = new Date()) =>
  QUARTER_KEYS[Math.floor(now.getMonth() / 3)];
