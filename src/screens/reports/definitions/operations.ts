/**
 * Báo cáo kho, tổng hợp mua - bán, thực hiện đơn hàng / hợp đồng, tài sản - công cụ —
 * bám theo web vaOnline2026: src/features/reports/list-reports/
 * {inventory-summary, inventory-detail-ledger, stock-card, inventory-voucher-listing,
 * sales-summary-by-product, sales-summary-by-customer-product, purchase-summary-by-product,
 * purchase-summary-by-supplier-product, sales-fulfillment, purchase-order-fulfillment,
 * fixed-asset-card, monthly-depreciation, fixed-asset-allocation}-config.tsx (+ -utils.ts).
 */
import { fixedAssetGroupSource } from '../engine/lookupSources';
import {
  codeName,
  datesT,
  firstCode,
  getVoucherNo,
  ids,
  idsOrNull,
  ledgerRowKind,
  periodRange,
  pick,
} from '../engine/reportUtils';
import type {
  DrillTarget,
  FilterValues,
  ReportDef,
  Row,
  RowKind,
} from '../engine/types';
import {
  accountField,
  DEPARTMENT,
  INVENTORY_ACCOUNTS,
  lookupField,
  metric,
  PARTNER_GROUP,
  partnerField,
  PERIOD,
  PRODUCT,
  PRODUCT_GROUP,
  qty,
  QTY_AMOUNT,
  WAREHOUSE,
} from './shared';

const flattenTree = (rows: Row[]): Row[] =>
  rows.flatMap(r => [
    { ...r, children: undefined },
    ...flattenTree(r.children ?? []),
  ]);

// ---------------------------------------------------------------------------
// Kho

/** Dòng chi tiết vật tư hàng hóa mở được sổ chi tiết / thẻ kho (web: canOpenInventoryDetailLedger) */
const isProductRow = (r: Row) =>
  !!r.productId && (r.rowType == null || r.rowType === 2);

const productDrill = (report: string): DrillTarget => ({
  report,
  visible: isProductRow,
  filter: (r, c) => ({
    time: c.filter.time,
    accountCode: c.filter.accountCode,
    warehouseId: r.warehouseId
      ? pick(r.warehouseId, r.warehouseCode, r.warehouseName)
      : c.filter.warehouseId,
    productId: pick(r.productId, r.productCode, r.productName),
  }),
});

export const inventorySummary: ReportDef = {
  id: 'inventory-summary-report',
  kind: 'summary',
  endpoint: 'inventory-summary',
  filters: [
    PERIOD,
    WAREHOUSE(),
    PRODUCT_GROUP,
    PRODUCT,
    accountField(INVENTORY_ACCOUNTS),
  ],
  param: f => ({
    ...periodRange(f),
    accountCode: firstCode(f.accountCode) || null,
    warehouseId: idsOrNull(f.warehouseId),
    productGroupId: idsOrNull(f.productGroupId),
    productId: idsOrNull(f.productId),
    lotId: null,
    originId: null,
    TrackByLot: false,
    TrackByOrigin: false,
  }),
  row: {
    // rowType 2/null chi tiết, 3 cộng mặt hàng, 6 cộng kho, 7 tổng cộng
    kind: (r): RowKind =>
      r.rowType === 7
        ? 'total'
        : r.rowType === 3 || r.rowType === 6 || !r.productId
        ? 'group'
        : 'detail',
    title: r =>
      r.rowType === 6
        ? codeName(r.warehouseCode, r.warehouseName)
        : codeName(
            r.productCode || r.productGroupCode,
            r.productName || r.productGroupName,
          ),
    subtitle: r =>
      r.rowType === 6
        ? ''
        : [r.unitCodeBase, r.warehouseCode].filter(Boolean).join(' · '),
    pairs: [
      {
        label: 'reports.f.opening',
        a: qty('qtyOpening', 'reports.f.qtyOpening'),
        b: metric('amountOpening'),
      },
      {
        label: 'reports.f.in',
        a: qty('quantityInBase', 'reports.f.qtyIn'),
        b: metric('amountInLC'),
      },
      {
        label: 'reports.f.out',
        a: qty('quantityOutBase', 'reports.f.qtyOut'),
        b: metric('amountOutLC'),
      },
      {
        label: 'reports.f.closing',
        a: qty('qtyClosing', 'reports.f.qtyClosing'),
        b: metric('amountClosing'),
      },
    ],
    pairLegend: QTY_AMOUNT,
    details: [metric('unitCostClosing', undefined, 'price')],
  },
  drill: [
    productDrill('inventory-detail-ledger-report'),
    productDrill('stock-card-report'),
  ],
};

export const inventoryDetailLedger: ReportDef = {
  id: 'inventory-detail-ledger-report',
  kind: 'detail',
  endpoint: 'inventory-detail-ledger',
  filters: [
    PERIOD,
    WAREHOUSE(),
    PRODUCT,
    PRODUCT_GROUP,
    accountField(INVENTORY_ACCOUNTS),
  ],
  // Web: kho "Tất cả" gửi null
  param: f => ({
    ...datesT(f),
    accountCode: firstCode(f.accountCode),
    warehouseId: idsOrNull(f.warehouseId),
    productGroupId: idsOrNull(f.productGroupId),
    productId: idsOrNull(f.productId),
    lotId: null,
    originId: null,
  }),
  normalize: rows =>
    rows.map(r => ({
      ...r,
      voucherNo: r.voucherNo ?? r.voucherNbr,
      oppositeAccount: r.oppositeAccount ?? r.oppositeAccountCode,
    })),
  row: {
    kind: ledgerRowKind,
    date: 'voucherDate',
    voucherNo: getVoucherNo,
    title: r => r.description,
    subtitle: r =>
      [
        codeName(r.productCode, r.productName),
        r.warehouseCode,
        r.oppositeAccount ? `↔ ${r.oppositeAccount}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    primary: [
      metric('amountInLC', 'reports.f.in'),
      metric('amountOutLC', 'reports.f.out'),
    ],
    balance: [metric('amountBalanceLC', 'reports.f.balance')],
    metrics: [
      qty('quantityIn', 'reports.f.qtyIn'),
      qty('quantityOut', 'reports.f.qtyOut'),
      qty('quantityBalance', 'reports.f.qtyBalance'),
    ],
    details: [metric('unitCostLC', 'reports.f.price', 'price')],
  },
};

export const stockCard: ReportDef = {
  id: 'stock-card-report',
  kind: 'detail',
  endpoint: 'stock-card',
  filters: [PERIOD, WAREHOUSE(true), PRODUCT, PRODUCT_GROUP],
  param: f => ({
    ...datesT(f),
    warehouseId: ids(f.warehouseId),
    productGroupId: idsOrNull(f.productGroupId),
    productId: idsOrNull(f.productId),
    lotId: null,
    originId: null,
  }),
  row: {
    kind: ledgerRowKind,
    date: 'voucherDate',
    voucherNo: r => r.voucherNoIn || r.voucherNoOut || getVoucherNo(r),
    title: r => r.description,
    subtitle: r =>
      [codeName(r.productCode, r.productName), r.warehouseCode]
        .filter(Boolean)
        .join(' · '),
    primary: [
      qty('quantityInBase', 'reports.f.qtyIn'),
      qty('quantityOutBase', 'reports.f.qtyOut'),
    ],
    balance: [qty('quantityBalanceBase', 'reports.f.qtyBalance')],
  },
};

/** Bảng kê phiếu nhập / hóa đơn bán (web: inventory-voucher-listing-config, sortBy 1) */
const inventoryListing = (
  id: string,
  type: 'receipt' | 'sales',
): ReportDef => ({
  id,
  kind: 'detail',
  endpoint:
    type === 'receipt' ? 'receipt-voucher-listing' : 'sales-invoice-listing',
  filters: [
    PERIOD,
    partnerField(type === 'receipt' ? 2 : 1, { multiple: type === 'receipt' }),
    WAREHOUSE(),
    PRODUCT,
  ],
  param: f => ({
    ...datesT(f),
    fromVoucherNo: null,
    toVoucherNo: null,
    accountCode: null,
    currencyCode: null,
    warehouseId: ids(f.warehouseId)[0] ?? null,
    partnerGroupId: null,
    productGroupId: null,
    productId: ids(f.productId),
    constructionId: [],
    lotId: null,
    jobId: null,
    expenseId: null,
    voucherCodes: [],
    sortBy: 1,
    ...(type === 'receipt'
      ? { partnerId: ids(f.partnerId), trackCostId: [] }
      : { partnerId: ids(f.partnerId)[0] ?? null, contractId: null }),
  }),
  // rowType 1 nhóm (bỏ khi xếp theo ngày), 2 chứng từ, 3 dòng hàng, 8 tổng
  normalize: rows => flattenTree(rows).filter(r => r.rowType !== 1),
  row: {
    kind: (r): RowKind =>
      r.rowType === 8 ? 'total' : r.rowType === 2 ? 'group' : 'detail',
    date: 'voucherDate',
    voucherNo: r => (r.rowType === 3 ? '' : getVoucherNo(r)),
    title: r =>
      r.rowType === 3
        ? codeName(r.productCode, r.productName) || r.description
        : r.description || codeName(r.partnerCode, r.partnerName),
    subtitle: r =>
      r.rowType === 3
        ? [r.unitCode, r.warehouseCode].filter(Boolean).join(' · ')
        : codeName(r.partnerCode, r.partnerName),
    level: r => (r.rowType === 3 ? 1 : 0),
    primary: [
      metric(type === 'receipt' ? 'amountLC' : 'revenueLC', 'reports.f.amount'),
    ],
    metrics: [
      qty(type === 'receipt' ? 'quantityIn' : 'quantityOut', 'reports.f.qty'),
      metric(
        type === 'receipt' ? 'priceLC' : 'salePriceLC',
        'reports.f.price',
        'price',
      ),
    ],
    details: [
      metric('discountAmountLC'),
      metric('taxAmountLC'),
      metric('invoiceNo', undefined, 'text'),
      ...(type === 'sales' ? [metric('amountOutLC', 'reports.f.cogsLC')] : []),
    ],
  },
});

export const receiptVoucherListing = inventoryListing(
  'receipt-voucher-listing-report',
  'receipt',
);
export const salesInvoiceListing = inventoryListing(
  'sales-invoice-listing-report',
  'sales',
);

// ---------------------------------------------------------------------------
// Tổng hợp mua - bán (web: purchase-summary-by-product-utils purchaseParameter)

const summaryParam = (f: FilterValues) => ({
  ...datesT(f),
  productGroupId: ids(f.productGroupId),
  productId: ids(f.productId),
  partnerGroupId: ids(f.partnerGroupId),
  partnerId: ids(f.partnerId),
  warehouseId: ids(f.warehouseId),
});

const summaryFilters = (type: 1 | 2) => [
  PERIOD,
  PRODUCT,
  partnerField(type),
  PRODUCT_GROUP,
  PARTNER_GROUP,
  WAREHOUSE(),
];

const SALES_FIELDS = [
  'revenueLC',
  'discountAmountLC',
  'returnAmountLC',
  'priceReductionAmountLC',
  'netRevenueLC',
  'cogsLC',
  'grossProfitLC',
];
const PURCHASE_FIELDS = [
  'purchaseAmountLC',
  'discountAmountLC',
  'returnAmountLC',
  'priceReductionAmountLC',
  'netPurchaseAmountLC',
];

const salesMetrics = [
  qty('quantityBase', 'reports.f.qty'),
  metric('revenueLC'),
  metric('discountAmountLC'),
  metric('returnAmountLC'),
  metric('cogsLC'),
  metric('grossProfitLC'),
];
const salesDetails = [
  metric('priceReductionAmountLC'),
  qty('returnQuantityBase', 'reports.f.returnQty'),
  metric('grossProfitRate', undefined, 'ratio'),
];
const purchaseMetrics = [
  qty('quantityBase', 'reports.f.qty'),
  metric('purchaseAmountLC'),
  metric('discountAmountLC'),
  metric('returnAmountLC'),
];
const purchaseDetails = [
  metric('priceReductionAmountLC'),
  qty('returnQuantityBase', 'reports.f.returnQty'),
];

/** Lọc báo cáo chi tiết theo bộ lọc tổng hợp đang dùng */
const sameScope = (f: FilterValues): FilterValues => ({
  time: f.time,
  productGroupId: f.productGroupId,
  partnerGroupId: f.partnerGroupId,
  warehouseId: f.warehouseId,
});

export const salesSummaryByProduct: ReportDef = {
  id: 'sales-summary-by-product-report',
  kind: 'summary',
  endpoint: 'sales-summary-by-product',
  filters: summaryFilters(1),
  param: summaryParam,
  row: {
    kind: r => (r.rowType === 8 ? 'total' : 'detail'),
    title: r => codeName(r.productCode, r.productName),
    subtitle: r => r.unitCodeBase,
    primary: [metric('netRevenueLC')],
    metrics: salesMetrics,
    details: salesDetails,
  },
  totals: SALES_FIELDS,
  drill: [
    {
      report: 'sales-detail-ledger-report',
      visible: r => !!r.productId,
      filter: (r, c) => ({
        ...sameScope(c.filter),
        partnerId: c.filter.partnerId,
        productId: pick(r.productId, r.productCode, r.productName),
      }),
    },
  ],
};

/** Gắn đối tượng cha (rowType 2) vào dòng mặt hàng (rowType 3) để mở báo cáo chi tiết */
const attachParent = (rows: Row[]) => {
  let parent: Row | null = null;
  return flattenTree(rows).map(r => {
    if (r.rowType === 2) {
      parent = r;
      return r;
    }
    return r.rowType === 3 && parent
      ? {
          ...r,
          partnerId: r.partnerId ?? parent.partnerId,
          parentCode: parent.code,
          parentName: parent.name,
        }
      : r;
  });
};

const partnerTreeKind = (r: Row): RowKind =>
  r.rowType === 8 ? 'total' : r.rowType === 3 ? 'detail' : 'group';

export const salesSummaryByCustomerProduct: ReportDef = {
  id: 'sales-summary-by-customer-product-report',
  kind: 'summary',
  endpoint: 'sales-summary-by-customer-product',
  filters: summaryFilters(1),
  param: summaryParam,
  normalize: attachParent,
  row: {
    kind: partnerTreeKind,
    title: r => codeName(r.code, r.name),
    subtitle: r => (r.rowType === 3 ? r.unitCodeBase : ''),
    level: r => (r.rowType === 3 ? 1 : 0),
    primary: [metric('netRevenueLC')],
    metrics: salesMetrics,
    details: salesDetails,
  },
  drill: [
    {
      report: 'buyer-payment-ledger-report',
      visible: r => r.rowType === 2 && !!r.partnerId,
      filter: (r, c) => ({
        time: c.filter.time,
        accountCode: pick('131', '131', ''),
        partnerId: pick(r.partnerId, r.code, r.name),
      }),
    },
    {
      report: 'sales-detail-ledger-report',
      visible: r => !!r.partnerId && (r.rowType === 2 || r.rowType === 3),
      filter: (r, c) => ({
        ...sameScope(c.filter),
        partnerId:
          r.rowType === 2
            ? pick(r.partnerId, r.code, r.name)
            : pick(r.partnerId, r.parentCode, r.parentName),
        productId:
          r.rowType === 3 ? pick(r.productId, r.code, r.name) : undefined,
      }),
    },
  ],
};

export const purchaseSummaryByProduct: ReportDef = {
  id: 'purchase-summary-by-product-report',
  kind: 'summary',
  endpoint: 'purchase-summary-by-product',
  filters: summaryFilters(2),
  param: summaryParam,
  row: {
    kind: r => (r.rowType === 8 ? 'total' : 'detail'),
    title: r => codeName(r.productCode, r.productName),
    subtitle: r => r.unitCodeBase,
    primary: [metric('netPurchaseAmountLC')],
    metrics: purchaseMetrics,
    details: purchaseDetails,
  },
  totals: PURCHASE_FIELDS,
};

export const purchaseSummaryBySupplierProduct: ReportDef = {
  id: 'purchase-summary-by-supplier-product-report',
  kind: 'summary',
  endpoint: 'purchase-summary-by-supplier-product',
  filters: summaryFilters(2),
  param: summaryParam,
  normalize: attachParent,
  row: {
    kind: partnerTreeKind,
    title: r => codeName(r.code, r.name),
    subtitle: r => (r.rowType === 3 ? r.unitCodeBase : ''),
    level: r => (r.rowType === 3 ? 1 : 0),
    primary: [metric('netPurchaseAmountLC')],
    metrics: purchaseMetrics,
    details: purchaseDetails,
  },
  drill: [
    {
      report: 'seller-payment-ledger-report',
      visible: r => r.rowType === 2 && !!r.partnerId,
      filter: (r, c) => ({
        time: c.filter.time,
        accountCode: pick('331', '331', ''),
        partnerId: pick(r.partnerId, r.code, r.name),
      }),
    },
  ],
};

// ---------------------------------------------------------------------------
// Tình hình thực hiện đơn hàng / hợp đồng (web: sales-fulfillment-config)

const fulfillment = (
  id: string,
  endpoint: string,
  type: 1 | 2,
  statusKey: 'deliveryStatus' | 'contractStatus',
  received: boolean,
): ReportDef => ({
  id,
  kind: 'detail',
  endpoint,
  filters: [
    PERIOD,
    partnerField(type),
    PRODUCT,
    {
      key: 'onlyOutstanding',
      kind: 'toggle',
      labelKey: 'reports.filter.onlyOutstanding',
    },
  ],
  param: f => ({
    ...datesT(f),
    productGroupId: [],
    productId: ids(f.productId),
    partnerGroupId: [],
    partnerId: ids(f.partnerId),
    employeeId: [],
    [statusKey]: [],
    onlyOutstanding: f.onlyOutstanding === true,
  }),
  row: {
    kind: r => (r.rowType === 8 ? 'total' : 'detail'),
    date: 'orderDate',
    voucherNo: r => r.orderNo,
    title: r => r.productName,
    subtitle: r => r.partnerName,
    primary: [metric('amountOrderedLC')],
    balance: [metric('amountRemainingLC', 'reports.f.remaining')],
    metrics: [
      qty('quantityOrdered'),
      qty(received ? 'quantityReceived' : 'quantityDelivered'),
      qty('quantityRemaining'),
    ],
    details: [
      metric('amountRealizedLC'),
      metric('deliveryDate', undefined, 'date'),
      metric('priceOrdered', undefined, 'price'),
    ],
  },
  totals: ['amountOrderedLC', 'amountRealizedLC', 'amountRemainingLC'],
});

export const salesOrderFulfillment = fulfillment(
  'sales-order-fulfillment-report',
  'sales-order-fulfillment',
  1,
  'deliveryStatus',
  false,
);
export const salesContractFulfillment = fulfillment(
  'sales-contract-fulfillment-report',
  'sales-contract-fulfillment',
  1,
  'contractStatus',
  false,
);
export const purchaseContractFulfillment = fulfillment(
  'purchase-contract-fulfillment-report',
  'purchase-contract-fulfillment',
  2,
  'contractStatus',
  true,
);
export const purchaseOrderFulfillment = fulfillment(
  'purchase-order-fulfillment-report',
  'purchase-order-fulfillment',
  2,
  'deliveryStatus',
  true,
);

// ---------------------------------------------------------------------------
// Tài sản - công cụ

/** Mở sổ tài sản / công cụ (màn AssetDetail, mã ghi tăng GTT / GTC) */
const assetDrill = (type: 1 | 2): DrillTarget => ({
  route: 'AssetDetail',
  labelKey: type === 1 ? 'reports.openAsset' : 'reports.openTool',
  visible: r => !!(r.fixedAssetId ?? (r.rowType === 3 ? r.id : null)),
  params: r => ({
    id: r.fixedAssetId ?? r.id,
    code: type === 1 ? 'GTT' : 'GTC',
  }),
});

export const fixedAssetCard: ReportDef = {
  id: 'fixed-asset-card-report',
  kind: 'detail',
  endpoint: 'fixed-asset-card',
  filters: [
    PERIOD,
    DEPARTMENT,
    lookupField(
      'fixedAssetGroupId',
      fixedAssetGroupSource(1),
      'reports.filter.assetGroup',
    ),
    {
      key: 'status',
      kind: 'select',
      labelKey: 'reports.filter.assetStatus',
      options: [
        { value: 0, labelKey: 'reports.filter.allStatus' },
        { value: 1, labelKey: 'reports.filter.inUse' },
        { value: 2, labelKey: 'reports.filter.decreased' },
      ],
    },
  ],
  defaults: { status: 0 },
  param: f => ({
    to: `${periodRange(f).to}T00:00:00`,
    fixedAssetGroupId: ids(f.fixedAssetGroupId),
    fixedAssetId: [],
    departmentId: ids(f.departmentId),
    status: typeof f.status === 'number' ? f.status : 0,
  }),
  row: {
    kind: () => 'detail',
    date: 'cardDate',
    voucherNo: r => r.cardNo,
    title: r => codeName(r.assetCode, r.assetName),
    subtitle: r => r.departmentName,
    primary: [metric('remainingValueLC', 'reports.f.remainingValue')],
    details: [
      metric('handoverNo', undefined, 'text'),
      metric('handoverDate', undefined, 'date'),
      metric('startUseYear', undefined, 'text'),
      metric('countryOfOrigin', undefined, 'text'),
      metric('manufactureYear', undefined, 'text'),
      metric('decreaseVoucherNo', undefined, 'text'),
      metric('decreaseVoucherDate', undefined, 'date'),
      metric('decreaseReason', undefined, 'text'),
    ],
  },
  drill: [assetDrill(1)],
};

/** Cây khấu hao: 1/2 nhóm, 3 tài sản, 8 tổng (web: monthly-depreciation-utils) */
const assetTreeKind = (r: Row): RowKind =>
  r.rowType === 8 ? 'total' : r.rowType === 3 ? 'detail' : 'group';
const assetTitle = (r: Row) =>
  codeName(r.assetCode, r.assetName) ||
  r.assetGroupName ||
  r.departmentName ||
  r.description;

const MONTHS = Array.from({ length: 12 }, (_, i) =>
  metric(`month${String(i + 1).padStart(2, '0')}`, `reports.f.month${i + 1}`),
);

const monthlyDepreciation = (id: string, type: 1 | 2): ReportDef => ({
  id,
  kind: 'summary',
  endpoint: 'fixed-asset-depreciation-monthly',
  filters: [
    { key: 'year', kind: 'year', labelKey: 'reports.filter.year' },
    DEPARTMENT,
    lookupField(
      'fixedAssetGroupId',
      fixedAssetGroupSource(type),
      'reports.filter.assetGroup',
    ),
  ],
  defaults: { year: new Date().getFullYear() },
  param: f => ({
    year: f.year ?? new Date().getFullYear(),
    assetType: type,
    departmentId: ids(f.departmentId),
    accountCode: [],
    fixedAssetGroupId: ids(f.fixedAssetGroupId),
    fixedAssetId: [],
    assetStatus: [],
  }),
  normalize: flattenTree,
  row: {
    kind: assetTreeKind,
    title: assetTitle,
    subtitle: r =>
      r.rowType === 3
        ? [r.departmentName, r.expenseAccountCode].filter(Boolean).join(' · ')
        : '',
    level: r => (r.rowType === 3 ? 1 : 0),
    primary: [metric('depreciationAmount', 'reports.f.depreciationYear')],
    metrics: [metric('remainingValue', 'reports.f.remainingValue')],
    details: [
      ...MONTHS,
      metric('originalCost'),
      metric('accumulatedDepreciation'),
      metric('monthlyDepreciation'),
      metric('depreciationStartDate', undefined, 'date'),
    ],
  },
  drill: [assetDrill(type)],
});

export const assetDepreciationMonthly = monthlyDepreciation(
  'fixed-asset-depreciation-monthly-report',
  1,
);
export const toolAllocationMonthly = monthlyDepreciation(
  'tool-allocation-monthly-report',
  2,
);

const allocationByDepartment = (id: string, type: 1 | 2): ReportDef => ({
  id,
  kind: 'summary',
  endpoint: 'fixed-asset-allocation-by-department',
  // Web: từ tháng - đến tháng trong cùng 1 năm -> chọn tháng / quý / năm
  filters: [
    { key: 'time', kind: 'period', forMonth: true },
    DEPARTMENT,
    lookupField(
      'fixedAssetGroupId',
      fixedAssetGroupSource(type),
      'reports.filter.assetGroup',
    ),
  ],
  param: f => {
    const r = periodRange(f);
    return {
      fromMonth: r.from.slice(0, 7),
      toMonth: r.to.slice(0, 7),
      assetType: type,
      departmentId: ids(f.departmentId),
      accountCode: [],
      fixedAssetGroupId: ids(f.fixedAssetGroupId),
      fixedAssetId: [],
    };
  },
  normalize: flattenTree,
  row: {
    kind: assetTreeKind,
    title: assetTitle,
    subtitle: r =>
      r.rowType === 3
        ? [r.assetGroupName, r.expenseAccountCode].filter(Boolean).join(' · ')
        : '',
    level: r => (r.rowType === 3 ? 1 : 0),
    primary: [metric('depreciationAmount', 'reports.f.allocated')],
    details: [
      metric('depreciationAccountCode', undefined, 'text'),
      metric('expenseItemName', undefined, 'text'),
      metric('taxDepreciationAmount'),
      metric('nonDeductibleAmount'),
    ],
  },
  drill: [assetDrill(type)],
});

export const assetAllocationByDepartment = allocationByDepartment(
  'fixed-asset-allocation-by-department-report',
  1,
);
export const toolAllocationByDepartment = allocationByDepartment(
  'tool-allocation-by-department-report',
  2,
);

export const OPERATION_REPORTS = [
  inventorySummary,
  inventoryDetailLedger,
  stockCard,
  receiptVoucherListing,
  salesInvoiceListing,
  salesSummaryByProduct,
  salesSummaryByCustomerProduct,
  purchaseSummaryByProduct,
  purchaseSummaryBySupplierProduct,
  salesOrderFulfillment,
  salesContractFulfillment,
  purchaseContractFulfillment,
  purchaseOrderFulfillment,
  fixedAssetCard,
  assetDepreciationMonthly,
  toolAllocationMonthly,
  assetAllocationByDepartment,
  toolAllocationByDepartment,
];
