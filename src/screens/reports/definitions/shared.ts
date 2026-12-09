/**
 * Mảnh cấu hình dùng chung cho các báo cáo (bộ lọc, bố cục dòng sổ, lưới cân đối).
 * Nhãn số liệu: i18n `reports.f.<key>`; nhãn bộ lọc: `reports.filter.<key>`.
 */
import type { Account } from '@/types/account';
import {
  accountSource,
  partnerSource,
  SOURCES,
  startsWith,
} from '../engine/lookupSources';
import { codeName, getVoucherNo, pick } from '../engine/reportUtils';
import type {
  FilterField,
  LookupSource,
  Metric,
  MetricPair,
  Row,
  RowLayout,
} from '../engine/types';

export const PERIOD: FilterField = { key: 'time', kind: 'period' };

export const accountField = (
  source: LookupSource,
  opts: {
    required?: boolean;
    multiple?: boolean;
    key?: string;
    defaultFirst?: boolean;
  } = {},
): FilterField => ({
  key: opts.key ?? 'accountCode',
  kind: 'lookup',
  labelKey: 'reports.filter.account',
  source,
  required: opts.required,
  multiple: opts.multiple,
  defaultFirst: opts.defaultFirst,
});

/** Tài khoản theo dõi công nợ (web: AccountCombobox isPartner = true) */
export const PARTNER_ACCOUNTS = accountSource('partner', a => a.isPartner);
export const ALL_ACCOUNTS = accountSource('all');
export const INVENTORY_ACCOUNTS = accountSource(
  'inventory',
  startsWith('152', '153', '155', '156'),
);

export const partnerField = (
  type: 0 | 1 | 2 | 3,
  opts: { multiple?: boolean; key?: string; labelKey?: string } = {},
): FilterField => ({
  key: opts.key ?? 'partnerId',
  kind: 'lookup',
  labelKey:
    opts.labelKey ??
    (type === 1
      ? 'reports.filter.customer'
      : type === 2
      ? 'reports.filter.supplier'
      : 'reports.filter.partner'),
  source: partnerSource(type),
  multiple: opts.multiple ?? true,
});

export const lookupField = (
  key: string,
  source: LookupSource,
  labelKey: string,
  opts: { multiple?: boolean; required?: boolean; defaultFirst?: boolean } = {},
): FilterField => ({
  key,
  kind: 'lookup',
  labelKey,
  source,
  multiple: opts.multiple ?? true,
  required: opts.required,
  defaultFirst: opts.defaultFirst,
});

/** Kho; bắt buộc thì tự chọn kho đầu tiên như web (defaultExist) */
export const WAREHOUSE = (required = false) =>
  lookupField('warehouseId', SOURCES.warehouse, 'reports.filter.warehouse', {
    required,
    defaultFirst: required,
  });
export const PRODUCT = lookupField(
  'productId',
  SOURCES.product,
  'reports.filter.product',
);
export const PRODUCT_GROUP = lookupField(
  'productGroupId',
  SOURCES.productGroup,
  'reports.filter.productGroup',
);
export const PARTNER_GROUP = lookupField(
  'partnerGroupId',
  SOURCES.partnerGroup,
  'reports.filter.partnerGroup',
);
export const DEPARTMENT = lookupField(
  'departmentId',
  SOURCES.department,
  'reports.filter.department',
);

/** Tài khoản mặc định khi mở báo cáo (VD 131) — tên tải sau khi chọn lại */
export const defaultAccount = (code: string) => pick(code, code, '');

// ---------------------------------------------------------------------------
// Bố cục dòng

/** Nhãn 2 dòng của lưới Nợ / Có */
export const DEBIT_CREDIT: [string, string] = [
  'reports.f.debit',
  'reports.f.credit',
];
export const QTY_AMOUNT: [string, string] = [
  'reports.f.qty',
  'reports.f.amount',
];

const m = (key: string, label?: string, format?: Metric['format']): Metric => ({
  key,
  label,
  format,
});
export const metric = m;
export const qty = (key: string, label?: string) => m(key, label, 'quantity');

/** Đầu kỳ / Phát sinh / Cuối kỳ theo cặp Nợ - Có */
export const balancePairs = (keys: {
  opening: [string, string];
  movement: [string, string];
  closing: [string, string];
}): MetricPair[] => [
  {
    label: 'reports.f.opening',
    a: m(keys.opening[0], 'reports.f.openingDebit'),
    b: m(keys.opening[1], 'reports.f.openingCredit'),
  },
  {
    label: 'reports.f.movement',
    a: m(keys.movement[0], 'reports.f.movementDebit'),
    b: m(keys.movement[1], 'reports.f.movementCredit'),
  },
  {
    label: 'reports.f.closing',
    a: m(keys.closing[0], 'reports.f.closingDebit'),
    b: m(keys.closing[1], 'reports.f.closingCredit'),
  },
];

/** Bộ khóa phổ biến: openingDebitLC / debitAmountLC / closingDebitLC */
export const LC_BALANCE_PAIRS = balancePairs({
  opening: ['openingDebitLC', 'openingCreditLC'],
  movement: ['debitAmountLC', 'creditAmountLC'],
  closing: ['closingDebitLC', 'closingCreditLC'],
});

/** "↔ 1111 · KH001 - Công ty A" — tài khoản đối ứng + đối tượng (không phụ thuộc ngôn ngữ) */
export const oppositeAndPartner = (opposite?: unknown, r?: Row) =>
  [
    opposite ? `↔ ${opposite}` : '',
    r ? codeName(r.partnerCode, r.partnerName) : '',
  ]
    .filter(Boolean)
    .join(' · ');

/** Dòng sổ: ngày · số CT, diễn giải, đối ứng, Nợ / Có, số dư */
export const ledgerLayout = (
  overrides: Partial<RowLayout> = {},
): RowLayout => ({
  date: 'postingDate',
  voucherNo: getVoucherNo,
  title: r => r.description,
  subtitle: r => oppositeAndPartner(r.oppositeAccount, r),
  primary: [
    m('debitAmountLC', 'reports.f.debit'),
    m('creditAmountLC', 'reports.f.credit'),
  ],
  ...overrides,
});

/** Tài khoản lá thỏa điều kiện (gửi "tất cả" khi người dùng không chọn) */
export const eligible =
  (flag: keyof Account) =>
  (list: Account[]): Account[] => {
    const roots = list.filter(a => a[flag] === true);
    // Tài khoản con của tài khoản được đánh dấu cũng hợp lệ (web: getCashFlowAccounts)
    return list.filter(a =>
      roots.some(r => a.code === r.code || a.code.startsWith(r.code)),
    );
  };

export const toItems = (list: Account[]) =>
  list.map(a => ({ id: a.code, code: a.code, name: a.name }));
