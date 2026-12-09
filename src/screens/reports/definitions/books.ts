/**
 * Sổ tiền mặt / tiền gửi, nhật ký thu - chi - bán hàng - mua hàng, sổ chi tiết bán hàng,
 * bảng kê hóa đơn — bám theo web vaOnline2026:
 * src/features/reports/list-reports/{cash-book, cash-book-detail, bank-deposit-book,
 * money-journal, sales-journal, purchases-journal, sales-detail-ledger,
 * invoice-list}-report-config.tsx và api/services/*Report.service.ts.
 */
import i18n from '@/i18n';
import {
  accountSource,
  SOURCES,
  startsWith,
  taxCategorySource,
} from '../engine/lookupSources';
import {
  codeName,
  codes,
  dates,
  firstCode,
  getVoucherNo,
  idsOrNull,
  isTotalTitle,
  moneyBookTotal,
} from '../engine/reportUtils';
import type {
  FilterField,
  FilterValue,
  ReportDef,
  Row,
  RowKind,
  RowLayout,
} from '../engine/types';
import {
  accountField,
  defaultAccount,
  lookupField,
  metric,
  oppositeAndPartner,
  PARTNER_GROUP,
  partnerField,
  PERIOD,
  PRODUCT,
  PRODUCT_GROUP,
  qty,
  WAREHOUSE,
} from './shared';
import { groupInvoiceListRows, invoiceRowType } from './invoiceListUtils';

const CASH_ACCOUNTS = accountSource('cash', startsWith('111'));
const MONEY_ACCOUNTS = accountSource('money', startsWith('11'));
const BANK_ACCOUNTS = accountSource('bank', a => a.isBankAccount);

/** Dòng sổ thu / chi: số thu hoặc chi + số tồn */
const moneyBookRow = (opposite: (r: Row) => unknown) => ({
  date: 'postingDate',
  voucherNo: getVoucherNo,
  title: (r: Row) => r.description,
  subtitle: (r: Row) => oppositeAndPartner(opposite(r), r),
  primary: [
    metric('receiptAmountLC', 'reports.f.receipt'),
    metric('paymentAmountLC', 'reports.f.payment'),
  ],
  balance: [metric('balanceAmountLC', 'reports.f.balance')],
  details: [
    metric('receiptAmountLC', 'reports.f.receiptForeign', 'amount'),
    metric('paymentAmountLC', 'reports.f.paymentForeign', 'amount'),
    metric('exchangeRate', undefined, 'exchange'),
    metric('currencyCode', undefined, 'text'),
  ],
});

/** Thẻ tổng sổ quỹ / tiền gửi: tồn cuối + đầu kỳ, thu, chi */
const MONEY_BOOK_TOTAL: RowLayout = {
  title: () => null,
  primary: [metric('closingBalanceLC', 'reports.f.closingBalance')],
  metrics: [
    metric('openingBalanceLC', 'reports.f.opening'),
    metric('receiptAmountLC', 'reports.f.receipt'),
    metric('paymentAmountLC', 'reports.f.payment'),
  ],
};

/**
 * Sổ quỹ tiền mặt (web: cash-book-report-config) và Sổ kế toán chi tiết quỹ
 * tiền mặt (cash-book-detail-report-config): cùng API, bản chi tiết thêm cột
 * TK đối ứng. Chọn TK cha (111) server trả nhiều quỹ, mỗi quỹ có dòng đầu kỳ /
 * cuối kỳ riêng.
 */
const cashBook = (id: string, withOpposite: boolean): ReportDef => ({
  id,
  kind: 'detail',
  endpoint: 'cash-book-report',
  filters: [
    PERIOD,
    accountField(CASH_ACCOUNTS, { required: true, defaultFirst: true }),
  ],
  param: f => ({
    time: f.time,
    ...dates(f),
    accountCode: firstCode(f.accountCode),
    currencyMode: 'converted',
  }),
  normalize: rows => rows.filter(r => !r.isNotPrint),
  row: moneyBookRow(r =>
    withOpposite ? r.accountBalanceCode ?? r.oppositeAccount : null,
  ),
  summarize: moneyBookTotal,
  totalRow: MONEY_BOOK_TOTAL,
});

export const cashBookReport = cashBook('cash-book-report', false);
export const cashBookDetail = cashBook('cash-book-detail-report', true);

export const bankDepositBook: ReportDef = {
  id: 'bank-deposit-book-report',
  kind: 'detail',
  endpoint: 'bank-deposit-book-report',
  filters: [
    PERIOD,
    lookupField(
      'bankAccountCode',
      SOURCES.bankAccount,
      'reports.filter.bankAccount',
      { multiple: false, required: true, defaultFirst: true },
    ),
    accountField(BANK_ACCOUNTS, { required: true, defaultFirst: true }),
  ],
  // Web: defaultValues accountCode "112"; TK ngân hàng tự chọn mục đầu tiên
  defaults: { accountCode: defaultAccount('112') },
  param: f => {
    const accountCode = firstCode(f.accountCode);
    return {
      ...dates(f),
      bankAccountCode: firstCode(f.bankAccountCode),
      ...(accountCode ? { accountCode } : {}),
    };
  },
  normalize: rows =>
    rows
      .filter(r => !r.isNotPrint)
      .map(r => ({ ...r, voucherNo: r.voucherNo ?? r.voucherNbr })),
  row: moneyBookRow(r => r.accountBalanceCode),
  summarize: moneyBookTotal,
  totalRow: MONEY_BOOK_TOTAL,
};

/** Nhật ký thu tiền / chi tiền (web: money-journal-report-config) */
const moneyJournal = (id: string, type: 'receipt' | 'payment'): ReportDef => ({
  id,
  kind: 'detail',
  endpoint: id,
  filters: [
    PERIOD,
    accountField(MONEY_ACCOUNTS, { required: true, defaultFirst: true }),
  ],
  param: f => ({ ...dates(f), accountCode: firstCode(f.accountCode) }),
  normalize: rows =>
    rows.map(r => ({ ...r, voucherNo: r.voucherNo ?? r.voucherNbr })),
  row: {
    date: 'postingDate',
    voucherNo: getVoucherNo,
    title: r => r.description,
    subtitle: r =>
      oppositeAndPartner(
        type === 'receipt'
          ? r.creditColumnCode ?? r.accountBalanceCode
          : r.accountBalanceCode,
        r,
      ),
    primary: [
      type === 'receipt'
        ? metric('receiptAmountLC', 'reports.f.receipt')
        : metric('paymentAmountLC', 'reports.f.payment'),
    ],
  },
});

export const receiptJournal = moneyJournal('receipt-journal-report', 'receipt');
export const paymentJournal = moneyJournal('payment-journal-report', 'payment');

/** Web: sales-journal-utils — tách doanh thu theo loại hàng (productType) */
const PRODUCT_TYPE_FIELD: Record<number, string> = {
  1: 'goodsRevenueLC',
  3: 'goodsRevenueLC',
  5: 'goodsRevenueLC',
  4: 'finishedGoodsRevenueLC',
  2: 'serviceRevenueLC',
};

export const salesJournal: ReportDef = {
  id: 'sales-journal-report',
  kind: 'detail',
  endpoint: 'sales-journal',
  filters: [
    PERIOD,
    accountField(accountSource('receivable', startsWith('131')), {
      required: true,
    }),
    partnerField(1),
  ],
  defaults: { accountCode: defaultAccount('131') },
  param: f => ({
    ...dates(f),
    accountCode: firstCode(f.accountCode),
    partnerId: idsOrNull(f.partnerId),
  }),
  normalize: rows =>
    rows.map(r => {
      const field = PRODUCT_TYPE_FIELD[r.productType as number];
      return {
        ...r,
        voucherNo: r.voucherNo ?? r.voucherNbr,
        totalRevenueLC: r.revenueLC,
        ...(field ? { [field]: r.revenueLC } : {}),
      };
    }),
  row: {
    date: 'postingDate',
    voucherNo: getVoucherNo,
    title: r => r.description,
    subtitle: r =>
      [codeName(r.partnerCode, r.partnerName), r.productName]
        .filter(Boolean)
        .join(' · '),
    primary: [metric('totalRevenueLC', 'reports.f.revenue')],
    metrics: [
      metric('goodsRevenueLC'),
      metric('finishedGoodsRevenueLC'),
      metric('serviceRevenueLC'),
    ],
  },
};

export const purchasesJournal: ReportDef = {
  id: 'purchases-journal-report',
  kind: 'detail',
  endpoint: 'purchases-journal',
  filters: [
    PERIOD,
    accountField(accountSource('payable', startsWith('331')), {
      required: true,
    }),
    partnerField(2),
  ],
  defaults: { accountCode: defaultAccount('331') },
  param: f => ({
    ...dates(f),
    accountCode: firstCode(f.accountCode),
    partnerId: idsOrNull(f.partnerId),
  }),
  normalize: rows =>
    rows.map(r => ({ ...r, voucherNo: r.voucherNo ?? r.voucherNbr })),
  row: {
    date: 'postingDate',
    voucherNo: getVoucherNo,
    title: r => r.description,
    subtitle: r =>
      [
        r.accountCode ? `${r.accountCode}` : '',
        codeName(r.partnerCode, r.partnerName),
      ]
        .filter(Boolean)
        .join(' · '),
    primary: [metric('debitAmountLC', 'reports.f.purchaseAmount')],
    details: [
      metric('invoiceNo', undefined, 'text'),
      metric('invoiceDate', undefined, 'date'),
    ],
  },
};

export const salesDetailLedger: ReportDef = {
  id: 'sales-detail-ledger-report',
  kind: 'detail',
  endpoint: 'sales-detail-ledger',
  filters: [
    PERIOD,
    PRODUCT,
    partnerField(1),
    PRODUCT_GROUP,
    PARTNER_GROUP,
    WAREHOUSE(),
  ],
  param: f => ({
    ...dates(f),
    productId: idsOrNull(f.productId),
    productGroupId: idsOrNull(f.productGroupId),
    partnerId: idsOrNull(f.partnerId),
    partnerGroupId: idsOrNull(f.partnerGroupId),
    warehouseId: idsOrNull(f.warehouseId),
  }),
  row: {
    // rowType 1 chi tiết, 2..5 cộng phát sinh / doanh thu thuần / giá vốn / lãi gộp
    kind: (r): RowKind =>
      isTotalTitle(r.description)
        ? 'total'
        : r.rowType != null && r.rowType !== 1
          ? 'summary'
          : r.bold
            ? 'group'
            : 'detail',
    date: 'voucherDate',
    voucherNo: getVoucherNo,
    title: r => r.description,
    subtitle: r =>
      [codeName(r.productCode, r.productName), r.partnerCode]
        .filter(Boolean)
        .join(' · '),
    primary: [metric('revenueLC', 'reports.f.revenue')],
    metrics: [
      qty('quantityOut', 'reports.f.qty'),
      metric('salePriceLC', 'reports.f.price', 'price'),
      metric('cogsLC'),
      metric('grossProfitLC'),
    ],
    details: [
      metric('taxDeductionLC'),
      metric('otherDeductionLC'),
      metric('oppositeAccountCode', 'reports.f.oppositeAccount', 'text'),
      metric('warehouseCode', undefined, 'text'),
    ],
  },
};

/** Mảng rỗng -> null (web: splitInvoiceListValues) */
const codesOrNull = (v: FilterValue) => {
  const list = codes(v);
  return list.length ? list : null;
};
/** "1;2;3" -> [1, 2, 3]; rỗng -> null */
const groupsOrNull = (v: FilterValue) => {
  const list = String(v ?? '')
    .split(';')
    .filter(Boolean)
    .map(Number);
  return list.length ? list : null;
};

/** TK thuế chi tiết theo đầu số (web: createAccountConditions — 133 / 3331) */
const TAX_ACCOUNTS = {
  purchase: accountSource(
    'tax:133',
    a => a.code.startsWith('133') && a.isEndItem,
  ),
  sales: accountSource(
    'tax:3331',
    a => a.code.startsWith('3331') && a.isEndItem,
  ),
};

/** Bộ lọc bảng kê hóa đơn (web: invoice-list-report-config ViewFilter) */
const invoiceListFilters = (type: 'purchase' | 'sales'): FilterField[] => [
  PERIOD,
  {
    key: type === 'purchase' ? 'taxItemGroup' : 'salesGroup',
    kind: 'select',
    labelKey: `reports.filter.${type}Group`,
    multiple: true,
    options: (type === 'purchase' ? [1, 2, 3, 4] : [1, 2, 3, 4, 5]).map(n => ({
      value: n,
      labelKey: `reports.filter.${type}Group${n}`,
    })),
  },
  partnerField(0),
  lookupField(
    'taxCategoryCode',
    taxCategorySource(type === 'purchase' ? 2 : 1),
    'reports.filter.taxCategory',
  ),
  accountField(TAX_ACCOUNTS[type], {
    key: type === 'purchase' ? 'daCode' : 'caCode',
    multiple: true,
  }),
  ...(type === 'purchase'
    ? [
      {
        key: 'isImportOnly',
        kind: 'toggle',
        labelKey: 'reports.filter.isImportOnly',
      } as const,
    ]
    : []),
];

/** Bảng kê hóa đơn: rowType 1 hóa đơn, 2 cộng nhóm, 3 tổng cộng (web: invoice-list-report-utils) */
const invoiceList = (id: string, type: 'purchase' | 'sales'): ReportDef => ({
  id,
  kind: 'detail',
  endpoint:
    type === 'purchase' ? 'purchase-invoice-list' : 'sales-invoice-list',
  filters: invoiceListFilters(type),
  // Web: getInvoiceListDefaults
  defaults:
    type === 'purchase'
      ? { taxItemGroup: '1;2;3', isImportOnly: false }
      : { salesGroup: '1;2;3;4;5' },
  param: f => ({
    ...dates(f),
    partnerId: idsOrNull(f.partnerId),
    taxCategoryCode: codesOrNull(f.taxCategoryCode),
    ...(type === 'purchase'
      ? {
        taxItemGroup: groupsOrNull(f.taxItemGroup),
        daCode: codesOrNull(f.daCode),
        isImportOnly: f.isImportOnly === true,
      }
      : {
        salesGroup: groupsOrNull(f.salesGroup),
        caCode: codesOrNull(f.caCode),
      }),
  }),
  // Dòng nhóm (taxItemGroup / salesGroup) đứng trước các hóa đơn của nhóm
  normalize: rows =>
    groupInvoiceListRows(type, rows, code =>
      i18n.t(`reports.filter.${type}Group${code}`, { defaultValue: '' }),
    ),
  row: {
    kind: (r): RowKind => {
      const rowType = invoiceRowType(r);
      return rowType === 3 ? 'total' : rowType === 2 ? 'group' : 'detail';
    },
    date: 'invoiceDate',
    voucherNo: r => (r.isGroupHeader ? null : r.invoiceNo),
    title: r =>
      r.isGroupHeader
        ? r.groupLabel
        : invoiceRowType(r) === 3
          ? r.description
          : r.taxPartnerName || r.partnerName || r.description,
    subtitle: r =>
      invoiceRowType(r) === 1
        ? [r.taxCode, r.itemName].filter(Boolean).join(' · ')
        : '',
    primary: [
      {
        key: 'amountWithoutTaxLC',
        label: 'reports.f.amountWithoutTax',
        get: r =>
          r.amountWithoutTaxLC ??
          r.totalAmountWithoutTaxLC ??
          r.totalTaxableRevenueLC,
      },
    ],
    metrics: [
      metric('taxPercentage', 'reports.f.taxRate', 'ratio'),
      {
        key: 'taxAmountLC',
        get: r => r.taxAmountLC ?? r.totalTaxAmountLC ?? r.totalOutputTaxLC,
      },
    ],
    details: [
      metric('voucherNo', undefined, 'text'),
      metric('voucherDate', undefined, 'date'),
      metric('invoiceSymbol', undefined, 'text'),
      metric('eInvoiceLookupCode', undefined, 'text'),
    ],
  },
});

export const purchaseInvoiceList = invoiceList(
  'purchase-invoice-list-report',
  'purchase',
);
export const salesInvoiceList = invoiceList(
  'sales-invoice-list-report',
  'sales',
);

export const BOOK_REPORTS = [
  cashBookReport,
  cashBookDetail,
  bankDepositBook,
  receiptJournal,
  paymentJournal,
  salesJournal,
  purchasesJournal,
  salesDetailLedger,
  purchaseInvoiceList,
  salesInvoiceList,
];
