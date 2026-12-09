/**
 * Báo cáo tài chính / tổng hợp — bám theo web vaOnline2026:
 * src/features/reports/list-reports/{trial-balance, account-legal-detail, general-ledger,
 * general-journal, voucher-listing, debt-balance, partner-payment-ledger,
 * contract-revenue-expense-ledger, cash-flow-item, expense-item,
 * cost-collection-detail-ledger}-report-config.tsx (+ -utils.ts, api/services).
 */
import {
  accountLevelOptions,
  accountSource,
  fetchActiveAccounts,
  SOURCES,
} from '../engine/lookupSources';
import {
  accountObjects,
  codeName,
  dates,
  datesT,
  firstCode,
  firstId,
  getVoucherNo,
  ids,
  idsOrNull,
  items,
  joinCodes,
  ledgerRowKind,
  pick,
} from '../engine/reportUtils';
import type { DrillContext, ReportDef, Row, RowKind } from '../engine/types';
import {
  accountField,
  ALL_ACCOUNTS,
  balancePairs,
  DEBIT_CREDIT,
  defaultAccount,
  eligible,
  LC_BALANCE_PAIRS,
  ledgerLayout,
  lookupField,
  metric,
  oppositeAndPartner,
  PARTNER_ACCOUNTS,
  PARTNER_GROUP,
  partnerField,
  PERIOD,
  toItems,
} from './shared';

const accountOf = (r: Row) => pick(r.accountCode, r.accountCode, r.accountName);
const keepPeriod = (ctx: DrillContext) => ({ time: ctx.filter.time });

/** Hợp đồng chỉ map với các đầu TK doanh thu / chi phí (web: isMappedContractAccount) */
const CONTRACT_PREFIXES = ['511', '521', '632', '641', '642', '811'];
const isContractAccount = (code?: string) =>
  !!code && CONTRACT_PREFIXES.some(p => code.startsWith(p));

/** Tài khoản đã chọn, không chọn -> mọi tài khoản hợp lệ (web gửi danh sách {code: {...}}) */
const chosenOrEligible =
  (flag: 'isCashFlow' | 'isExpenseItem' | 'isTrackCost' | 'isContract') =>
  async (v: unknown) => {
    const list = items(v);
    if (list.length) {
      return accountObjects(list);
    }
    const all = await fetchActiveAccounts();
    const ok =
      flag === 'isContract'
        ? all.filter(a => a.isContract && isContractAccount(a.code))
        : eligible(flag)(all);
    return accountObjects(toItems(ok));
  };

// ---------------------------------------------------------------------------

export const trialBalance: ReportDef = {
  id: 'trial-balance-report',
  kind: 'summary',
  endpoint: 'trial-balance-report',
  filters: [
    PERIOD,
    {
      key: 'accountLevel',
      kind: 'select',
      labelKey: 'reports.filter.accountLevel',
      options: [{ value: '', labelKey: 'reports.filter.allLevels' }],
      loadOptions: accountLevelOptions,
    },
    accountField(ALL_ACCOUNTS),
  ],
  param: f => ({
    time: f.time,
    ...dates(f),
    accountCode: firstCode(f.accountCode),
    accountLevel: f.accountLevel ? Number(f.accountLevel) : null,
    listAccount: [''],
  }),
  row: {
    kind: (r): RowKind =>
      r.isTotal || !String(r.accountCode ?? '').trim()
        ? 'total'
        : r.bold
        ? 'group'
        : 'detail',
    title: r => codeName(r.accountCode, r.accountName),
    pairs: balancePairs({
      opening: ['openingDebitLC', 'openingCreditLC'],
      movement: ['incomeDebitLC', 'incomeCreditLC'],
      closing: ['closingDebitLC', 'closingCreditLC'],
    }),
    pairLegend: DEBIT_CREDIT,
  },
  // Web: trial-balance-report-config getMenu (+ Sổ cái — cùng tham số tài khoản)
  drill: [
    {
      report: 'account-legal-detail-report',
      visible: r => !!String(r.accountCode ?? '').trim(),
      filter: (r, c) => ({ ...keepPeriod(c), accountCode: accountOf(r) }),
    },
    {
      report: 'general-ledger-report',
      visible: r => !!String(r.accountCode ?? '').trim(),
      filter: (r, c) => ({ ...keepPeriod(c), accountCode: accountOf(r) }),
    },
    {
      report: 'debt-balance-report',
      visible: r => r.isPartner === true,
      filter: (r, c) => ({ ...keepPeriod(c), accountCode: accountOf(r) }),
    },
    ...['cash-book-report', 'cash-book-detail-report'].map(report => ({
      report,
      visible: (r: Row) => String(r.accountCode ?? '').startsWith('111'),
      filter: (r: Row, c: DrillContext) => ({
        ...keepPeriod(c),
        accountCode: accountOf(r),
      }),
    })),
    {
      report: 'bank-deposit-book-report',
      visible: r => r.isBankAccount === true,
      filter: (r, c) => ({ ...keepPeriod(c), accountCode: accountOf(r) }),
    },
    {
      report: 'cost-collection-detail-ledger-report',
      visible: r => r.isTrackCost === true,
      filter: (r, c) => ({ ...keepPeriod(c), accountCode: accountOf(r) }),
    },
    {
      report: 'expense-item-report',
      visible: r => r.isExpenseItem === true,
      filter: (r, c) => ({ ...keepPeriod(c), accountCode: accountOf(r) }),
    },
    {
      report: 'cash-flow-item-report',
      visible: r => r.isCashFlow === true,
      filter: (r, c) => ({ ...keepPeriod(c), accountCode: accountOf(r) }),
    },
    {
      report: 'contract-revenue-expense-ledger-report',
      visible: r => r.isContract === true,
      filter: (r, c) => ({
        ...keepPeriod(c),
        accountCode: isContractAccount(r.accountCode) ? accountOf(r) : [],
      }),
    },
  ],
};

export const accountLegalDetail: ReportDef = {
  id: 'account-legal-detail-report',
  kind: 'detail',
  endpoint: 'account-legal-detail-report',
  filters: [
    PERIOD,
    accountField(ALL_ACCOUNTS, {
      required: true,
      multiple: true,
      defaultFirst: true,
    }),
    partnerField(0, { key: 'partnerCode' }),
    lookupField('currencyCode', SOURCES.currency, 'reports.filter.currency', {
      multiple: false,
    }),
    lookupField('expenseCode', SOURCES.expense, 'reports.filter.expense'),
    lookupField(
      'cashFlowCode',
      SOURCES.cashFlowItem,
      'reports.filter.cashFlow',
    ),
    lookupField('trackCostCode', SOURCES.trackCost, 'reports.filter.trackCost'),
    lookupField(
      'bankAccountCode',
      SOURCES.bankAccount,
      'reports.filter.bankAccount',
    ),
  ],
  param: f => ({
    time: f.time,
    ...dates(f),
    currencyCode: firstCode(f.currencyCode),
    accountCode: joinCodes(f.accountCode),
    partnerCode: joinCodes(f.partnerCode),
    trackCostCode: joinCodes(f.trackCostCode),
    contractCode: '',
    cashFlowCode: joinCodes(f.cashFlowCode),
    bankAccountCode: joinCodes(f.bankAccountCode),
    expenseCode: joinCodes(f.expenseCode),
    constructionCode: '',
  }),
  row: ledgerLayout({
    date: 'voucherDate',
    subtitle: r => oppositeAndPartner(r.accountBalanceCode, r),
    balance: [
      metric('debitBalanceLC', 'reports.f.balanceDebit'),
      metric('creditBalanceLC', 'reports.f.balanceCredit'),
    ],
    details: [metric('accountCode', undefined, 'text')],
  }),
};

export const generalLedger: ReportDef = {
  id: 'general-ledger-report',
  kind: 'detail',
  endpoint: 'general-ledger',
  filters: [
    PERIOD,
    accountField(ALL_ACCOUNTS, { required: true, defaultFirst: true }),
  ],
  param: f => ({ ...dates(f), accountCode: firstCode(f.accountCode) }),
  normalize: rows =>
    rows.map(r => ({ ...r, voucherNo: r.voucherNo ?? r.voucherNbr })),
  row: { ...ledgerLayout(), kind: ledgerRowKind },
};

export const generalJournal: ReportDef = {
  id: 'general-journal-report',
  kind: 'detail',
  endpoint: 'general-journal',
  filters: [PERIOD],
  param: f => dates(f),
  normalize: rows =>
    rows.map(r => {
      const isTotal =
        r.totalDebitAmountLC != null || r.totalCreditAmountLC != null;
      return {
        ...r,
        voucherNo: r.voucherNo ?? r.voucherNbr,
        debitAmountLC: r.debitAmountLC ?? r.totalDebitAmountLC,
        creditAmountLC: r.creditAmountLC ?? r.totalCreditAmountLC,
        isTotal: r.isTotal || (isTotal && !r.voucherOrderId),
      };
    }),
  row: ledgerLayout({
    subtitle: r => oppositeAndPartner(null, r) || r.accountCode,
    metrics: [metric('accountCode', undefined, 'text')],
  }),
};

/** Web: voucher-listing-utils normalizeVoucherListingRows (sortBy 1: theo ngày) */
const flattenTree = (rows: Row[]): Row[] =>
  rows.flatMap(r => [r, ...flattenTree(r.children ?? [])]);

export const voucherListing: ReportDef = {
  id: 'voucher-listing-report',
  kind: 'detail',
  endpoint: 'voucher-listing',
  filters: [PERIOD, accountField(ALL_ACCOUNTS), partnerField(0)],
  param: f => ({
    ...datesT(f),
    fromVoucherNo: null,
    toVoucherNo: null,
    accountCode: firstCode(f.accountCode) || null,
    oppositeAccount: null,
    partnerGroupId: null,
    jobId: null,
    createdById: null,
    debitCredit: '*',
    partnerId: ids(f.partnerId),
    constructionId: [],
    trackCostId: [],
    expenseId: [],
    voucherCodes: [],
    sortBy: 1,
    createdDate: null,
    nonDeductible: '*',
  }),
  normalize: rows =>
    flattenTree(rows)
      .filter(r => [3, 8].includes(r.rowType) || r.rowType == null)
      .map(r => ({ ...r, children: undefined })),
  row: {
    kind: r => (r.rowType === 8 ? 'total' : 'detail'),
    date: 'voucherDate',
    voucherNo: getVoucherNo,
    title: r => r.description,
    subtitle: r =>
      [
        r.debitAccountCode || r.creditAccountCode
          ? `${r.debitAccountCode ?? ''} → ${r.creditAccountCode ?? ''}`
          : '',
        codeName(r.partnerCode, r.partnerName),
      ]
        .filter(Boolean)
        .join(' · '),
    primary: [metric('amountLC', 'reports.f.amount')],
  },
};

export const debtBalance: ReportDef = {
  id: 'debt-balance-report',
  kind: 'summary',
  endpoint: 'debt-balance',
  filters: [
    PERIOD,
    accountField(PARTNER_ACCOUNTS, { required: true }),
    PARTNER_GROUP,
    partnerField(0),
  ],
  defaults: { accountCode: defaultAccount('131') },
  param: f => ({
    ...datesT(f),
    accountCode: firstCode(f.accountCode),
    partnerGroupId: ids(f.partnerGroupId),
    partnerId: ids(f.partnerId),
  }),
  normalize: rows =>
    flattenTree(rows).map(r => ({ ...r, children: undefined })),
  row: {
    kind: r =>
      r.rowType === 8 ? 'total' : r.rowType !== 3 ? 'group' : 'detail',
    title: r => codeName(r.partnerCode, r.partnerName),
    pairs: LC_BALANCE_PAIRS,
    pairLegend: DEBIT_CREDIT,
  },
  // Web: resolveDebtBalanceDrilldown — 131 sổ chi tiết thanh toán với người mua, 331 với người bán
  drill: [
    {
      report: 'buyer-payment-ledger-report',
      visible: (r, c) =>
        r.rowType === 3 &&
        !!r.partnerId &&
        firstCode(c.filter.accountCode).startsWith('131'),
      filter: (r, c) => ({
        time: c.filter.time,
        accountCode: c.filter.accountCode,
        partnerId: pick(r.partnerId, r.partnerCode, r.partnerName),
      }),
    },
    {
      report: 'seller-payment-ledger-report',
      visible: (r, c) =>
        r.rowType === 3 &&
        !!r.partnerId &&
        firstCode(c.filter.accountCode).startsWith('331'),
      filter: (r, c) => ({
        time: c.filter.time,
        accountCode: c.filter.accountCode,
        partnerId: pick(r.partnerId, r.partnerCode, r.partnerName),
      }),
    },
    {
      report: 'account-legal-detail-report',
      visible: r => r.rowType === 3 && !!r.partnerCode,
      filter: (r, c) => ({
        time: c.filter.time,
        accountCode: c.filter.accountCode,
        partnerCode: pick(r.partnerCode, r.partnerCode, r.partnerName),
      }),
    },
  ],
};

const paymentLedger = (
  id: string,
  type: 1 | 2,
  account: string,
): ReportDef => ({
  id,
  kind: 'detail',
  endpoint: 'partner-payment-ledger',
  filters: [
    PERIOD,
    accountField(PARTNER_ACCOUNTS, { required: true }),
    partnerField(type, { multiple: false }),
  ],
  defaults: { accountCode: defaultAccount(account) },
  param: f => ({
    ...dates(f),
    accountCode: firstCode(f.accountCode),
    partnerId: firstId(f.partnerId),
  }),
  normalize: rows =>
    rows.map(r => ({ ...r, voucherNo: r.voucherNo ?? r.voucherNbr })),
  row: {
    ...ledgerLayout(),
    kind: ledgerRowKind,
    balance: [
      metric('debitBalanceLC', 'reports.f.balanceDebit'),
      metric('creditBalanceLC', 'reports.f.balanceCredit'),
    ],
  },
});

export const buyerPaymentLedger = paymentLedger(
  'buyer-payment-ledger-report',
  1,
  '131',
);
export const sellerPaymentLedger = paymentLedger(
  'seller-payment-ledger-report',
  2,
  '331',
);

const CONTRACT_AMOUNTS = [
  'revenueLC',
  'revenueDeductionLC',
  'costOfGoodsSoldLC',
  'sellingExpenseLC',
  'adminExpenseLC',
  'otherExpenseLC',
].map(k => metric(k));

export const contractLedger: ReportDef = {
  id: 'contract-revenue-expense-ledger-report',
  kind: 'detail',
  endpoint: 'contract-revenue-expense-ledger',
  filters: [
    PERIOD,
    accountField(
      accountSource('contract', a => a.isContract && isContractAccount(a.code)),
      { multiple: true },
    ),
    partnerField(1),
  ],
  param: async f => ({
    ...datesT(f),
    partnerId: ids(f.partnerId),
    contractId: [],
    accountCode: await chosenOrEligible('isContract')(f.accountCode),
  }),
  normalize: rows =>
    flattenTree(rows).map(r => ({
      ...r,
      children: undefined,
      postingDate: r.postingDate ?? r.voucherDate,
      voucherNo: r.voucherNo ?? r.voucherNbr,
      oppositeAccount: r.oppositeAccount ?? r.accountBalanceCode,
    })),
  row: {
    kind: r =>
      r.rowType === 8
        ? 'total'
        : [1, 2, 6, 7].includes(r.rowType)
        ? 'group'
        : 'detail',
    date: 'postingDate',
    voucherNo: getVoucherNo,
    title: r =>
      r.description ||
      codeName(r.contractCode, r.contractName) ||
      codeName(r.partnerCode, r.partnerName),
    subtitle: r =>
      [r.accountCode, r.oppositeAccount ? `↔ ${r.oppositeAccount}` : '']
        .filter(Boolean)
        .join(' '),
    primary: CONTRACT_AMOUNTS,
    metrics: CONTRACT_AMOUNTS,
  },
};

/** Dòng tổng hợp theo khoản mục (dòng tiền / chi phí): 3 chưa phân loại, 6 tổng */
const itemLayout = (code: string, name: string) => ({
  kind: (r: Row): RowKind => (r.rowType === 6 ? 'total' : 'detail'),
  title: (r: Row) => codeName(r[code], r[name]) || r[name],
  subtitle: (r: Row) => r.accountCode,
  pairs: LC_BALANCE_PAIRS,
  pairLegend: DEBIT_CREDIT,
});

export const cashFlowItem: ReportDef = {
  id: 'cash-flow-item-report',
  kind: 'summary',
  endpoint: 'cash-flow-item',
  filters: [
    PERIOD,
    {
      key: 'type',
      kind: 'select',
      labelKey: 'reports.filter.cashFlowType',
      options: [
        { value: 1, labelKey: 'reports.filter.cashIn' },
        { value: 2, labelKey: 'reports.filter.cashOut' },
      ],
    },
    accountField(
      accountSource('cashFlow', a => a.isCashFlow),
      { multiple: true },
    ),
    lookupField(
      'bankAccountId',
      SOURCES.bankAccount,
      'reports.filter.bankAccount',
    ),
    lookupField('cashFlowId', SOURCES.cashFlowItem, 'reports.filter.cashFlow'),
  ],
  // Web: type "all" chưa có trên server -> mobile mặc định Thu
  defaults: { type: 1 },
  param: async f => ({
    ...datesT(f),
    accountCode: await chosenOrEligible('isCashFlow')(f.accountCode),
    bankAccountId: ids(f.bankAccountId),
    cashFlowId: ids(f.cashFlowId),
    type: f.type === 2 ? 2 : 1,
  }),
  row: itemLayout('cashFlowCode', 'cashFlowName'),
  drill: [
    {
      report: 'account-legal-detail-report',
      visible: r => !!r.cashFlowCode && !!r.accountCode,
      filter: (r, c) => ({
        time: c.filter.time,
        accountCode: pick(r.accountCode, r.accountCode, ''),
        cashFlowCode: pick(r.cashFlowCode, r.cashFlowCode, r.cashFlowName),
      }),
    },
  ],
};

export const expenseItem: ReportDef = {
  id: 'expense-item-report',
  kind: 'summary',
  endpoint: 'expense-item',
  filters: [
    PERIOD,
    accountField(
      accountSource('expenseItem', a => a.isExpenseItem),
      { multiple: true },
    ),
    lookupField('expenseId', SOURCES.expense, 'reports.filter.expense'),
  ],
  param: async f => ({
    ...datesT(f),
    accountCode: await chosenOrEligible('isExpenseItem')(f.accountCode),
    expenseId: ids(f.expenseId),
  }),
  row: itemLayout('expenseCode', 'expenseName'),
  drill: [
    {
      report: 'account-legal-detail-report',
      visible: r => !!r.expenseCode && !!r.accountCode,
      filter: (r, c) => ({
        time: c.filter.time,
        accountCode: pick(r.accountCode, r.accountCode, ''),
        expenseCode: pick(r.expenseCode, r.expenseCode, r.expenseName),
      }),
    },
  ],
};

export const costCollection: ReportDef = {
  id: 'cost-collection-detail-ledger-report',
  kind: 'detail',
  endpoint: 'cost-collection-detail-ledger',
  filters: [
    PERIOD,
    accountField(
      accountSource('trackCost', a => a.isTrackCost),
      { multiple: true },
    ),
    lookupField('trackCostId', SOURCES.trackCost, 'reports.filter.trackCost'),
  ],
  param: async f => ({
    ...datesT(f),
    accountCode: await chosenOrEligible('isTrackCost')(f.accountCode),
    trackCostId: idsOrNull(f.trackCostId),
  }),
  normalize: rows =>
    rows.map(r => ({
      ...r,
      postingDate: r.postingDate ?? r.voucherDate,
      voucherNo: r.voucherNo ?? r.voucherNbr,
      oppositeAccount: r.oppositeAccount ?? r.accountBalanceCode,
    })),
  row: ledgerLayout({
    kind: r => ([1, 6, 7].includes(r.rowType) ? 'summary' : ledgerRowKind(r)),
    subtitle: r =>
      [
        r.oppositeAccount ? `↔ ${r.oppositeAccount}` : '',
        codeName(r.trackCostCode, r.trackCostName),
      ]
        .filter(Boolean)
        .join(' · '),
  }),
};

export const GENERAL_REPORTS = [
  trialBalance,
  accountLegalDetail,
  generalLedger,
  generalJournal,
  voucherListing,
  debtBalance,
  buyerPaymentLedger,
  sellerPaymentLedger,
  contractLedger,
  cashFlowItem,
  expenseItem,
  costCollection,
];
