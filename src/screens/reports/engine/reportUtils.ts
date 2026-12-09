/**
 * Hàm thuần dùng chung cho báo cáo — bám theo web vaOnline2026:
 * src/features/reports/list-reports/report-row-utils.ts,
 * purchase-summary-by-product-utils.ts (splitPurchaseIds).
 */
import type { SelectItem } from '@/components/common';
import { getTimeRange, TimeRangeKey } from '@/utils/timeRange';
import type { FilterField, FilterValues, Row, RowKind } from './types';

// ---------------------------------------------------------------------------
// Dòng tổng hợp

const norm = (s: unknown) =>
  typeof s === 'string'
    ? s.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()
    : '';

const SUMMARY_TITLES = new Set([
  'số dư đầu kỳ',
  'tổng phát sinh trong kỳ',
  'cộng phát sinh trong kỳ',
  'cộng số phát sinh',
  'số dư cuối kỳ',
  'opening balance',
  'total movements in period',
  'closing balance',
]);

/** Dòng đầu kỳ / phát sinh / cuối kỳ của sổ (web: isBoldReportSummary) */
export const isSummaryTitle = (description: unknown) =>
  SUMMARY_TITLES.has(norm(description));

const OPENING_TITLES = new Set(['số dư đầu kỳ', 'opening balance']);
const CLOSING_TITLES = new Set(['số dư cuối kỳ', 'closing balance']);

/** Dòng tổng cộng / cộng nhóm (web: isBoldReportSummary) */
export const isTotalTitle = (description: unknown) => {
  const t = norm(description);
  return t === 'tổng cộng' || t === 'grand total';
};
export const isGroupTotalTitle = (description: unknown) => {
  const t = norm(description);
  return t.startsWith('cộng nhóm') || t.startsWith('group total');
};

/** Nhận dạng dòng mặc định cho các sổ (server gửi `bold` + mô tả) */
export const defaultRowKind = (r: Row): RowKind => {
  if (r.isTotal || r.rowType === 8 || isTotalTitle(r.description)) {
    return 'total';
  }
  if (isSummaryTitle(r.description)) {
    return 'summary';
  }
  if (r.bold || isGroupTotalTitle(r.description) || r.children?.length) {
    return 'group';
  }
  return 'detail';
};

/** rowType: 1 đầu kỳ, 2 chi tiết, 6 phát sinh, 7 cuối kỳ, 8 tổng (sổ chi tiết công nợ / kho...) */
export const ledgerRowKind = (r: Row): RowKind => {
  if (r.rowType === 8 || isTotalTitle(r.description)) {
    return 'total';
  }
  if (r.rowType != null && r.rowType !== 2) {
    return 'summary';
  }
  return defaultRowKind(r);
};

// ---------------------------------------------------------------------------
// Chứng từ gốc

export interface VoucherRef {
  code: string;
  id: string;
}

/** web: getReportVoucherReference — cần cả voucherCode và voucherOrderId */
export const getVoucherRef = (
  r: Row,
  codeField = 'voucherCode',
  idField = 'voucherOrderId',
): VoucherRef | null => {
  const code = typeof r[codeField] === 'string' ? r[codeField].trim() : '';
  const id = typeof r[idField] === 'string' ? r[idField].trim() : '';
  return code && id ? { code, id } : null;
};

/** web: getReportVoucherNumber */
export const getVoucherNo = (r: Row): string =>
  r.voucherNo ??
  r.voucherNbr ??
  r.receiptVoucherNo ??
  r.paymentVoucherNo ??
  r.orderNo ??
  r.documentNo ??
  '';

// ---------------------------------------------------------------------------
// Bộ lọc -> tham số

export const items = (v: unknown): SelectItem[] =>
  Array.isArray(v) ? (v as SelectItem[]) : [];

/** id đã chọn (ô nhiều lựa chọn); rỗng -> [] */
export const ids = (v: unknown) => items(v).map(i => i.id);
export const codes = (v: unknown) => items(v).map(i => i.code);
/** Mảng rỗng -> null (web: splitIds(...) || null) */
export const idsOrNull = (v: unknown) => {
  const list = ids(v);
  return list.length ? list : null;
};
export const firstId = (v: unknown) => items(v)[0]?.id ?? null;
export const firstCode = (v: unknown) => items(v)[0]?.code ?? '';
/** Mã nối bằng ";" (web lưu ô nhiều lựa chọn dạng chuỗi) */
export const joinCodes = (v: unknown) => codes(v).join(';');

/** Tài khoản dạng `[{ [code]: {code, name, description} }]` (web: getCashFlowParameter...) */
export const accountObjects = (list: SelectItem[]) =>
  list.map(a => ({
    [a.code]: {
      code: a.code,
      name: a.name,
      description: `${a.code} - ${a.name}`,
    },
  }));

/** Khoảng ngày của kỳ đang chọn; kỳ "Tất cả" -> tháng này */
/** Năm của kỳ: lưu ở `<key>Year`, mặc định năm hiện tại */
export const periodYear = (f: FilterValues, key = 'time') =>
  Number(f[`${key}Year`]) || new Date().getFullYear();

export const periodRange = (f: FilterValues, key = 'time') => {
  const year = periodYear(f, key);
  return (
    getTimeRange((f[key] as TimeRangeKey) || 'this_month', new Date(), year) ??
    getTimeRange('this_month', new Date(), year)!
  );
};

/** from/to dạng "YYYY-MM-DD" */
export const dates = (f: FilterValues) => {
  const r = periodRange(f);
  return { from: r.from, to: r.to };
};
/** from/to dạng "YYYY-MM-DDT00:00:00" (các báo cáo mới của web) */
export const datesT = (f: FilterValues) => {
  const r = periodRange(f);
  return { from: `${r.from}T00:00:00`, to: `${r.to}T00:00:00` };
};

/** Còn thiếu ô bắt buộc nào? Trả về field đầu tiên thiếu */
export const missingRequired = (fields: FilterField[], f: FilterValues) =>
  fields.find(
    x => x.kind === 'lookup' && x.required && items(f[x.key]).length === 0,
  );

/**
 * Ô chọn cần tự lấy mục đầu tiên vì đang trống (web: combobox `defaultExist`
 * chọn mục đầu tiên khi giá trị rỗng).
 */
export const pendingDefaults = (fields: FilterField[], f: FilterValues) =>
  fields.filter(
    (x): x is Extract<FilterField, { kind: 'lookup' }> =>
      x.kind === 'lookup' && !!x.defaultFirst && items(f[x.key]).length === 0,
  );

/** Khóa ổn định của bộ lọc cho react-query (danh mục chỉ lấy id) */
export const filterKey = (f: FilterValues) =>
  Object.keys(f)
    .sort()
    .map(k => {
      const v = f[k];
      return `${k}=${Array.isArray(v) ? v.map(i => i.id).join(',') : String(v ?? '')
        }`;
    })
    .join('&');

/** Tạo 1 mục chọn từ dòng báo cáo (dùng khi mở báo cáo chi tiết) */
export const pick = (
  id: unknown,
  code?: unknown,
  name?: unknown,
): SelectItem[] =>
  id || code
    ? [
      {
        id: String(id ?? code),
        code: String(code ?? ''),
        name: String(name ?? ''),
      },
    ]
    : [];

// ---------------------------------------------------------------------------
// Tìm kiếm trong báo cáo

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

/** Chỉ giữ dòng chi tiết khớp từ khóa (bỏ dấu); không có từ khóa -> giữ nguyên */
export const searchRows = (
  rows: Row[],
  keyword: string,
  kindOf: (r: Row) => RowKind,
  text: (r: Row) => string,
) => {
  const words = fold(keyword).split(/\s+/).filter(Boolean);
  if (!words.length) {
    return rows;
  }
  return rows.filter(r => {
    if (kindOf(r) !== 'detail') {
      return false;
    }
    const s = fold(text(r));
    return words.every(w => s.includes(w));
  });
};

/** Tách dòng tổng cuối cùng ra làm thẻ tổng phía trên danh sách */
export const splitTotal = (rows: Row[], kindOf: (r: Row) => RowKind) => {
  for (let i = rows.length - 1; i >= 0; i--) {
    if (kindOf(rows[i]) === 'total') {
      return {
        total: rows[i] as Row | null,
        rows: rows.filter((_, j) => j !== i),
      };
    }
  }
  return { total: null as Row | null, rows };
};

/** Cờ đúng/sai từ server có thể là bool hoặc chuỗi */
export const truthy = (v: unknown) => v === true || v === 'true' || v === 1;

/** Ghép "mã - tên" bỏ phần trống */
export const codeName = (code?: unknown, name?: unknown) =>
  [code, name].filter(x => x != null && String(x).trim() !== '').join(' - ');

/** Cộng các trường trên dòng chi tiết thành 1 dòng tổng (`isTotal`) */
export const sumRows = (
  rows: Row[],
  fields: string[],
  kindOf: (r: Row) => RowKind,
): Row => {
  const total: Row = { isTotal: true };
  for (const f of fields) {
    total[f] = 0;
  }
  for (const r of rows) {
    if (kindOf(r) !== 'detail') {
      continue;
    }
    for (const f of fields) {
      const v = r[f];
      if (typeof v === 'number' && Number.isFinite(v)) {
        total[f] += v;
      }
    }
  }
  // Bỏ sai số dấu phẩy động khi cộng số lẻ (số lượng, ngoại tệ)
  for (const f of fields) {
    total[f] = Math.round(total[f] * 1e6) / 1e6;
  }
  return total;
};

const num = (v: unknown) => (typeof v === 'number' ? v : 0);

/**
 * Thẻ tổng của sổ quỹ / sổ tiền gửi (tiền hạch toán, cộng mọi quỹ):
 * đầu kỳ, tổng thu, tổng chi, tồn cuối. Thu/chi cộng trên dòng có số chứng từ;
 * đầu kỳ / cuối kỳ lấy từ dòng "Số dư đầu kỳ" / "Số dư cuối kỳ" của server
 * (không có dòng cuối kỳ thì tính = đầu kỳ + thu - chi).
 */
export const moneyBookTotal = (rows: Row[]): Row | null => {
  let opening = 0;
  let openingLC = 0;
  let closing: number | null = null;
  let closingLC: number | null = null;
  let receipt = 0;
  let receiptLC = 0;
  let payment = 0;
  let paymentLC = 0;
  let entries = 0;
  for (const r of rows) {
    const title = norm(r.description);
    const balance = num(r.balanceAmount);
    const balanceLC = num(r.balanceAmountLC);
    if (!getVoucherNo(r) && OPENING_TITLES.has(title)) {
      opening += balance;
      openingLC += balanceLC;
    } else if (!getVoucherNo(r) && CLOSING_TITLES.has(title)) {
      closing = (closing ?? 0) + balance;
      closingLC = (closingLC ?? 0) + balanceLC;
    } else if (getVoucherNo(r)) {
      entries++;
      receipt += num(r.receiptAmount);
      receiptLC += num(r.receiptAmountLC);
      payment += num(r.paymentAmount);
      paymentLC += num(r.paymentAmountLC);
    }
  }
  if (!entries && !opening && closing == null) {
    return null;
  }
  const round = (v: number) => Math.round(v * 1e6) / 1e6;
  return {
    isTotal: true,
    openingBalance: round(opening),
    openingBalanceLC: round(openingLC),
    receiptAmount: round(receipt),
    receiptAmountLC: round(receiptLC),
    paymentAmount: round(payment),
    paymentAmountLC: round(paymentLC),
    closingBalance: round(closing ?? opening + receipt - payment),
    closingBalanceLC: round(closingLC ?? openingLC + receiptLC - paymentLC),
  };
};
