/**
 * Hàm thuần cho các biểu đồ dashboard (không phụ thuộc React / SVG).
 * Test: __tests__/dashboardUtils.test.ts
 */

/** Bảng màu chuỗi dữ liệu (thứ tự cố định, đã kiểm tra phân biệt được với người mù màu) */
export const SERIES_COLORS = [
  '#257de0', // 1 xanh dương
  '#f47230', // 2 cam
  '#00b894', // 3 xanh ngọc
  '#f2a600', // 4 vàng
  '#ee7fac', // 5 hồng
  '#6a4ce2', // 6 tím
] as const;

/** Màu "Khác" (gộp các nhóm nhỏ) */
export const OTHER_COLOR = '#B5B7BD';

/**
 * Giá trị trục tròn đẹp: [0, step, 2·step, …] với đỉnh ≥ max.
 * Bước thuộc dãy 1 / 2 / 2,5 / 5 × 10^n.
 */
export const niceTicks = (max: number, count = 4): number[] => {
  if (!(max > 0)) {
    return [0, 1];
  }
  const raw = max / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step =
    [1, 2, 2.5, 5, 10].map(m => m * pow).find(s => s >= raw) ?? 10 * pow;
  const n = Math.ceil(max / step - 1e-9);
  return Array.from({ length: n + 1 }, (_, i) => +(i * step).toPrecision(12));
};

/**
 * Trục cho dữ liệu không bắt đầu từ 0 (VD diễn biến số dư): mốc tròn bao trọn [min, max].
 */
export const niceRange = (min: number, max: number, count = 4): number[] => {
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return [0, 1];
  }
  if (max - min <= 0) {
    const pad = Math.abs(max) * 0.1 || 1;
    return niceRange(min - pad, max + pad, count);
  }
  const raw = (max - min) / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step =
    [1, 2, 2.5, 5, 10].map(m => m * pow).find(s => s >= raw) ?? 10 * pow;
  const lo = Math.floor(min / step + 1e-9) * step;
  const hi = Math.ceil(max / step - 1e-9) * step;
  const n = Math.round((hi - lo) / step);
  return Array.from(
    { length: n + 1 },
    (_, i) => +(lo + i * step).toPrecision(12),
  );
};

/** Vị trí x của điểm i trên đoạn [0, width] (2 đầu chạm mép) */
export const pointX = (i: number, count: number, width: number) =>
  count <= 1 ? width / 2 : (i / (count - 1)) * width;

export interface CompactUnits {
  thousand: string;
  million: string;
  billion: string;
}

/**
 * Rút gọn số tiền cho nhãn trục / chú thích: 1 250 000 000 -> "1,25 tỷ".
 * `decimalSeparator` lấy từ tham số hệ thống (useNumberFormat().params).
 */
export const compactNumber = (
  value: number,
  units: CompactUnits,
  decimalSeparator = ',',
  maxDecimals = 2,
): string => {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  const scale: [number, string][] = [
    [1e9, units.billion],
    [1e6, units.million],
    [1e3, units.thousand],
  ];
  const hit = scale.find(([d]) => abs >= d);
  if (!hit) {
    return `${sign}${Math.round(abs)}`;
  }
  const [divisor, unit] = hit;
  const n = abs / divisor;
  // Số lớn bớt số lẻ: 125 tr, 12,5 tr, 1,25 tr
  const decimals = Math.max(0, maxDecimals - Math.floor(Math.log10(n)));
  const text = (+n.toFixed(decimals)).toString().replace('.', decimalSeparator);
  return `${sign}${text} ${unit}`;
};

/** Thay đổi tương đối (%), null khi không so được */
export const percentChange = (current: number, previous: number) =>
  previous ? ((current - previous) / Math.abs(previous)) * 100 : null;

export interface DonutArc {
  startAngle: number;
  endAngle: number;
  fraction: number;
}

/**
 * Chia vòng tròn theo giá trị (radian, bắt đầu ở 12 giờ, theo chiều kim đồng hồ),
 * mỗi cung chừa `gap` (radian) để tách màu. Giá trị ≤ 0 -> cung rỗng.
 */
export const donutArcs = (values: number[], gap = 0): DonutArc[] => {
  const total = values.reduce((s, v) => s + Math.max(0, v), 0);
  let angle = -Math.PI / 2;
  return values.map(v => {
    const fraction = total ? Math.max(0, v) / total : 0;
    const sweep = fraction * Math.PI * 2;
    const g = fraction > 0 && fraction < 1 ? Math.min(gap, sweep / 2) : 0;
    const arc = {
      startAngle: angle + g / 2,
      endAngle: angle + sweep - g / 2,
      fraction,
    };
    angle += sweep;
    return arc;
  });
};

/** Path SVG của 1 cung vành khăn (dùng stroke, nên chỉ cần đường tròn giữa) */
export const arcPath = (
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
): string => {
  const sweep = endAngle - startAngle;
  if (sweep <= 0) {
    return '';
  }
  // SVG không vẽ được cung 360° liền -> chia đôi
  if (sweep >= Math.PI * 2 - 1e-6) {
    const mid = startAngle + Math.PI;
    return (
      arcPath(cx, cy, r, startAngle, mid) +
      ' ' +
      arcPath(cx, cy, r, mid, startAngle + Math.PI * 2 - 1e-4)
    );
  }
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);
  const large = sweep > Math.PI ? 1 : 0;
  const f = (n: number) => +n.toFixed(2);
  return `M${f(x1)} ${f(y1)} A${f(r)} ${f(r)} 0 ${large} 1 ${f(x2)} ${f(y2)}`;
};

/** Chỉ số điểm gần toạ độ x nhất (biểu đồ đường, khi chạm / kéo) */
export const nearestIndex = (x: number, width: number, count: number) => {
  if (count <= 1 || width <= 0) {
    return 0;
  }
  const i = Math.round((x / width) * (count - 1));
  return Math.min(count - 1, Math.max(0, i));
};

/**
 * Gộp các nhóm nhỏ thành "Khác": giữ tối đa `keep` nhóm lớn nhất,
 * phần còn lại cộng dồn vào 1 mục (key `other`).
 */
export const foldSmallest = <T extends { key: string; value: number }>(
  items: T[],
  keep: number,
  otherLabel: string,
): (T | { key: 'other'; label: string; value: number })[] => {
  if (items.length <= keep + 1) {
    return items;
  }
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const rest = sorted.slice(keep).reduce((s, x) => s + x.value, 0);
  return [
    ...sorted.slice(0, keep),
    { key: 'other' as const, label: otherLabel, value: rest },
  ];
};

/** Cảnh báo trên dashboard: `key` -> i18n `<prefix>.alerts.<key>` */
export interface DashboardAlert {
  level: 'warning' | 'danger' | 'info';
  key: string;
  params?: Record<string, string | number>;
}

/**
 * Tháng chọn sẵn trên biểu đồ 12 tháng: năm hiện tại -> tháng này;
 * năm khác -> tháng cuối cùng có số (năm sau chưa có -> tháng 1).
 */
export const defaultMonthIndex = (
  year: number,
  values: number[][],
  today = new Date(),
) => {
  if (year === today.getFullYear()) {
    return today.getMonth();
  }
  let last = values.length - 1;
  while (last > 0 && values[last].every(v => !v)) {
    last--;
  }
  return Math.max(0, last);
};

/**
 * Màu nhóm có thứ tự (tuổi nợ / tuổi tồn): nhóm đầu (trong hạn, mới) = xanh
 * slot 1, các nhóm sau đậm dần theo 1 dải cam. Luôn đi kèm nhãn + số.
 */
export const AGING_COLORS = [
  '#257de0',
  '#f9c49a',
  '#f4934f',
  '#d9661f',
  '#9c4310',
] as const;

/** Năm này: tháng sau tháng hiện tại chưa có số */
export const isFutureMonth = (year: number, month: number, today: Date) =>
  year > today.getFullYear() ||
  (year === today.getFullYear() && month > today.getMonth() + 1);

/** Hệ số đổi nhẹ số liệu mẫu theo năm (để thấy biểu đồ thay đổi khi đổi năm) */
export const sampleYearFactor = (year: number) => 1 + ((year % 7) - 3) * 0.04;

/** Tuổi nợ (phải thu / phải trả) theo số ngày quá hạn, tiền hạch toán */
export interface AgingBuckets {
  notDue: number;
  d1_30: number;
  d31_60: number;
  d61_90: number;
  over90: number;
}

export const AGING_KEYS: (keyof AgingBuckets)[] = [
  'notDue',
  'd1_30',
  'd31_60',
  'd61_90',
  'over90',
];

export const agingTotal = (a: AgingBuckets) =>
  AGING_KEYS.reduce((s, k) => s + a[k], 0);

export const agingOverdue = (a: AgingBuckets) => agingTotal(a) - a.notDue;

/** Công nợ 1 đối tượng (khách hàng / nhà cung cấp) */
export interface PartnerDebt {
  code: string;
  name: string;
  /** Số dư nợ hiện tại */
  balance: number;
  /** Phần đã quá hạn */
  overdue: number;
  /** Phát sinh trong năm (doanh thu / giá trị mua) */
  turnover: number;
}

/** Khoản sắp đến hạn thu / trả */
export interface DueItem {
  voucherNo: string;
  partnerName: string;
  /** yyyy-MM-dd */
  dueDate: string;
  amount: number;
}

/** Ngày ISO (yyyy-MM-dd) cách `today` n ngày */
export const isoAddDays = (today: Date, days: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(d.getDate()).padStart(2, '0')}`;
};

/**
 * 12 tháng mẫu từ bảng [a, b] (triệu đồng): đổi nhẹ theo năm,
 * tháng chưa tới = 0.
 */
export const sampleMonthPairs = (
  year: number,
  today: Date,
  pairs: [number, number][],
) => {
  const f = sampleYearFactor(year);
  return pairs.map(([a, b], i) => {
    const month = i + 1;
    const future = isFutureMonth(year, month, today);
    return {
      year,
      month,
      a: future ? 0 : Math.round(a * f) * 1e6,
      b: future ? 0 : Math.round(b * f) * 1e6,
    };
  });
};

/** Số ngày từ hôm nay tới ngày ISO (yyyy-MM-dd), theo giờ máy */
export const daysUntil = (isoDate: string, today = new Date()) => {
  const [y, m, d] = isoDate.split('-').map(Number);
  const target = new Date(y, m - 1, d).getTime();
  const start = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  ).getTime();
  return Math.round((target - start) / 86_400_000);
};
