/**
 * Báo cáo hiện ở màn tổng quan từng phân hệ, xếp theo nội dung nghiệp vụ.
 * Web (features/<phân hệ>/*-config.ts) mới chỉ đặt Sổ chi tiết tài khoản +
 * Bảng cân đối tài khoản; mobile chia theo nhóm báo cáo của web
 * (features/reports/constant.ts REPORT_DETAILS). Báo cáo chưa làm thì không đưa vào.
 * `filter` = bộ lọc mở sẵn (VD công nợ phải trả mở TK 331).
 */
import { BookOpenText, FileBarChart, IconType } from '@/theme/icons';
import { defaultAccount } from './definitions/shared';
import type { FilterValues } from './engine/types';
import { isReportAvailable, reportKind } from './reportNavigation';

export interface ModuleReportLink {
  id: string;
  titleKey: string;
  icon: IconType;
  filter?: FilterValues;
}

export type ReportModule =
  | 'cashBank'
  | 'sales'
  | 'purchase'
  | 'invoice'
  | 'inventory'
  | 'assets'
  | 'tools'
  | 'costing'
  | 'periodEnd'
  | 'tax';

type Entry = string | [id: string, filter: FilterValues];

const RECEIVABLE = { accountCode: defaultAccount('131') };
const PAYABLE = { accountCode: defaultAccount('331') };

const MODULE_REPORT_IDS: Record<ReportModule, Entry[]> = {
  cashBank: [
    'cash-book-report',
    'cash-book-detail-report',
    'bank-deposit-book-report',
    'receipt-journal-report',
    'payment-journal-report',
    'cash-flow-item-report',
    'account-legal-detail-report',
    'trial-balance-report',
  ],
  sales: [
    'sales-journal-report',
    'sales-detail-ledger-report',
    'sales-summary-by-product-report',
    'sales-summary-by-customer-product-report',
    'sales-invoice-listing-report',
    'sales-order-fulfillment-report',
    'sales-contract-fulfillment-report',
    'buyer-payment-ledger-report',
    ['debt-balance-report', RECEIVABLE],
  ],
  purchase: [
    'purchases-journal-report',
    'receipt-voucher-listing-report',
    'purchase-summary-by-product-report',
    'purchase-summary-by-supplier-product-report',
    'purchase-order-fulfillment-report',
    'purchase-contract-fulfillment-report',
    'seller-payment-ledger-report',
    ['debt-balance-report', PAYABLE],
  ],
  invoice: [
    'sales-invoice-list-report',
    'purchase-invoice-list-report',
    'sales-invoice-listing-report',
  ],
  inventory: [
    'inventory-summary-report',
    'inventory-detail-ledger-report',
    'stock-card-report',
    'receipt-voucher-listing-report',
    'sales-invoice-listing-report',
  ],
  assets: [
    'fixed-asset-card-report',
    'fixed-asset-depreciation-monthly-report',
    'fixed-asset-allocation-by-department-report',
  ],
  tools: [
    'tool-allocation-monthly-report',
    'tool-allocation-by-department-report',
  ],
  costing: [
    'cost-collection-detail-ledger-report',
    'expense-item-report',
    'contract-revenue-expense-ledger-report',
  ],
  periodEnd: [
    'trial-balance-report',
    'general-ledger-report',
    'general-journal-report',
    'account-legal-detail-report',
    'voucher-listing-report',
  ],
  tax: ['purchase-invoice-list-report', 'sales-invoice-list-report'],
};

/** Danh sách link báo cáo của 1 phân hệ (icon theo loại Tổng hợp / Chi tiết) */
export const moduleReports = (module: ReportModule): ModuleReportLink[] =>
  MODULE_REPORT_IDS[module]
    .map(e => (typeof e === 'string' ? { id: e } : { id: e[0], filter: e[1] }))
    .filter(e => isReportAvailable(e.id))
    .map(e => ({
      ...e,
      titleKey: `reports.titles.${e.id}`,
      icon: reportKind(e.id) === 'summary' ? FileBarChart : BookOpenText,
    }));
