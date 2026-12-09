/**
 * Danh sách báo cáo theo nhóm — bám theo web vaOnline2026:
 * src/features/reports/constant.ts (REPORT_GROUP, REPORT_DETAILS).
 * Tên nhóm: i18n `reports.groups.<id>`, nhóm con `reports.subGroups.<id>`,
 * tên báo cáo `reports.titles.<mã>`.
 */
import {
  BookOpenText,
  Boxes,
  Calculator,
  FileBarChart,
  IconType,
  Layers,
  Receipt,
  ShoppingCart,
  Store,
  Wallet,
  Wrench,
} from '@/theme/icons';

export interface ReportSubGroup {
  id: string;
  reports: string[];
}

export interface ReportGroup {
  id: string;
  icon: IconType;
  subGroups: ReportSubGroup[];
}

export const REPORT_GROUPS: ReportGroup[] = [
  {
    id: 'financial-report',
    icon: FileBarChart,
    subGroups: [
      {
        id: 'financial-summary',
        reports: ['trial-balance-report', 'account-legal-detail-report'],
      },
    ],
  },
  {
    id: 'cash-bank',
    icon: Wallet,
    subGroups: [
      {
        id: 'cash-report',
        reports: [
          'cash-book-report',
          'cash-book-detail-report',
          'bank-deposit-book-report',
          'receipt-journal-report',
          'payment-journal-report',
          'cash-flow-item-report',
        ],
      },
    ],
  },
  {
    id: 'sales',
    icon: Store,
    subGroups: [
      {
        id: 'sales-report',
        reports: [
          'sales-journal-report',
          'sales-detail-ledger-report',
          'sales-invoice-listing-report',
          'sales-invoice-list-report',
          'sales-summary-by-product-report',
          'sales-summary-by-customer-product-report',
          'sales-order-fulfillment-report',
          'sales-contract-fulfillment-report',
        ],
      },
      {
        id: 'sales-debt',
        reports: [
          'buyer-payment-ledger-report',
          'debt-balance-report',
          'receivable-invoice-detail-report',
          'receivable-settlement-matching-report',
          'receivable-aging-detail-report',
        ],
      },
    ],
  },
  {
    id: 'purchase',
    icon: ShoppingCart,
    subGroups: [
      {
        id: 'purchase-debt',
        reports: ['seller-payment-ledger-report', 'debt-balance-report'],
      },
      {
        id: 'purchase-report',
        reports: [
          'purchases-journal-report',
          'receipt-voucher-listing-report',
          'purchase-invoice-list-report',
          'purchase-summary-by-product-report',
          'purchase-summary-by-supplier-product-report',
          'purchase-order-fulfillment-report',
          'purchase-contract-fulfillment-report',
        ],
      },
    ],
  },
  {
    id: 'inventory',
    icon: Boxes,
    subGroups: [
      {
        id: 'inventory-book',
        reports: [
          'inventory-summary-report',
          'inventory-detail-ledger-report',
          'stock-card-report',
          'account-inventory-discrepancy-report',
        ],
      },
    ],
  },
  {
    id: 'assets-tools',
    icon: Wrench,
    subGroups: [
      { id: 'asset-cards', reports: ['fixed-asset-card-report'] },
      {
        id: 'asset-depreciation',
        reports: [
          'fixed-asset-depreciation-monthly-report',
          'tool-allocation-monthly-report',
          'fixed-asset-allocation-by-department-report',
          'tool-allocation-by-department-report',
        ],
      },
    ],
  },
  {
    id: 'tax',
    icon: Receipt,
    subGroups: [
      {
        id: 'vat-invoice-lists',
        reports: ['purchase-invoice-list-report', 'sales-invoice-list-report'],
      },
    ],
  },
  {
    id: 'cost',
    icon: Calculator,
    subGroups: [
      {
        id: 'cost-ledgers',
        reports: [
          'cost-collection-detail-ledger-report',
          'expense-item-report',
        ],
      },
    ],
  },
  {
    id: 'general',
    icon: Layers,
    subGroups: [
      {
        id: 'general-report',
        reports: [
          'voucher-listing-report',
          'general-journal-report',
          'general-ledger-report',
          'debt-balance-report',
          'contract-revenue-expense-ledger-report',
        ],
      },
    ],
  },
];

/** Mọi mã báo cáo (không trùng), theo thứ tự xuất hiện */
export const ALL_REPORT_IDS = [
  ...new Set(REPORT_GROUPS.flatMap(g => g.subGroups.flatMap(s => s.reports))),
];

export const REPORT_ICON: IconType = BookOpenText;
