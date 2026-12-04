/** Định dạng số/ngày dùng chung (Intl có sẵn trên Hermes, không cần dayjs) */

const moneyFormatters = new Map<number, Intl.NumberFormat>();

const getFormatter = (digits: number) => {
  let f = moneyFormatters.get(digits);
  if (!f) {
    f = new Intl.NumberFormat('vi-VN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: digits,
    });
    moneyFormatters.set(digits, f);
  }
  return f;
};

/** 1250000 -> "1.250.000"; ngoại tệ giữ tối đa 2 số lẻ */
export const formatMoney = (value?: number | null, currencyCode = 'VND') =>
  getFormatter(currencyCode === 'VND' ? 0 : 2).format(value ?? 0);

const pad = (n: number) => String(n).padStart(2, '0');

/** "2026-12-03T00:00:00" -> "03/12/2026" (không đổi múi giờ) */
export const formatDate = (iso?: string | null) => {
  if (!iso) {
    return '';
  }
  const [y, m, d] = iso.slice(0, 10).split('-');
  return d && m && y ? `${d}/${m}/${y}` : iso;
};

/** Date -> "YYYY-MM-DD" theo giờ máy (dùng cho filter API) */
export const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export type PeriodKey =
  | 'thisMonth'
  | 'lastMonth'
  | 'thisQuarter'
  | 'thisYear'
  | 'all';

export const PERIOD_KEYS: PeriodKey[] = [
  'all',
  'thisMonth',
  'lastMonth',
  'thisQuarter',
  'thisYear',
];

/** Khoảng ngày của kỳ lọc; `all` -> null */
export const getPeriodRange = (
  key: PeriodKey,
  now = new Date(),
): { from: string; to: string } | null => {
  const y = now.getFullYear();
  const m = now.getMonth();
  const range = (from: Date, to: Date) => ({
    from: toIsoDate(from),
    to: toIsoDate(to),
  });
  switch (key) {
    case 'thisMonth':
      return range(new Date(y, m, 1), new Date(y, m + 1, 0));
    case 'lastMonth':
      return range(new Date(y, m - 1, 1), new Date(y, m, 0));
    case 'thisQuarter': {
      const q = Math.floor(m / 3) * 3;
      return range(new Date(y, q, 1), new Date(y, q + 3, 0));
    }
    case 'thisYear':
      return range(new Date(y, 0, 1), new Date(y, 11, 31));
    default:
      return null;
  }
};
