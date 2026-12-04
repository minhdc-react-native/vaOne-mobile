import {
  ArrowLeftRight,
  Banknote,
  BookOpenText,
  FileText,
  FolderOpen,
  PackagePlus,
} from '@/theme/icons';
import { colors } from '@/theme';
import { PERMISSIONS } from '@/permissions/rules';
import type { FlowNode } from '@/components/module/flowTypes';
import type { ModuleHomeConfig } from '@/components/module/ModuleHomeScreen';

/**
 * Cấu hình phân hệ Mua hàng - phải trả, bám theo web:
 * vaOnline2026/src/features/purchase-payable/purchase-payable-config.ts
 *
 * PURCHASE_FLOW = các nút trên sơ đồ luồng của web, xếp theo cột từ trái sang
 * (lưới 2 cột trên mobile ~ trên/dưới của mỗi cột trên web).
 * Nút có `children` trên web -> `kind: 'menu'` (mở submenu).
 * Tên / icon / màu / loại (voucher|order) của từng mã ở constants/documentTypes.ts.
 */
export const PURCHASE_FLOW: FlowNode[] = [
  // Cột 1
  { id: 'node1', kind: 'document', code: 'DMH' },
  { id: 'node2', kind: 'document', code: 'HDM' },
  // Cột 2
  {
    id: 'node3',
    kind: 'menu',
    titleKey: 'purchase.flow.receive',
    icon: PackagePlus,
    color: colors.info,
    tint: colors.infoLight,
    codes: ['PNH', 'PNK', 'NXT', 'PCP', 'MDV', 'PMH', 'PMK'],
  },
  { id: 'node4', kind: 'document', code: 'VPI' },
  // Cột 3
  {
    id: 'node5',
    kind: 'tool',
    titleKey: 'purchase.flow.processInputInvoice',
    icon: FileText,
    color: colors.textSecondary,
    tint: colors.background,
  },
  { id: 'node6', kind: 'document', code: 'XTL' },
  // Cột 4
  {
    id: 'node7',
    kind: 'menu',
    titleKey: 'purchase.flow.payment',
    icon: Banknote,
    color: colors.primary,
    tint: colors.primaryLight,
    codes: ['PCT', 'GBN'],
  },
  // Cột 5
  {
    id: 'node9',
    kind: 'menu',
    titleKey: 'purchase.flow.offset',
    icon: ArrowLeftRight,
    color: colors.purple,
    tint: colors.purpleLight,
    codes: ['BCN', 'CLT'],
  },
  { id: 'node8', kind: 'document', code: 'GHM' },
];

/** Báo cáo của phân hệ (mã giống web) */
export const PURCHASE_REPORTS = [
  'account-legal-detail-report',
  'trial-balance-report',
].map(id => ({
  id,
  titleKey: `reports.titles.${id}`,
  icon: BookOpenText,
}));

/** Danh mục của phân hệ (mã giống web) */
export const PURCHASE_CATEGORIES = [
  'partner2',
  'product',
  'unitOfMeasure',
  'warehouse',
  'expense',
  'origin',
].map(id => ({
  id,
  titleKey: `purchase.categories.${id}`,
  icon: FolderOpen,
  permission: PERMISSIONS.Categories[id],
}));

export const PURCHASE_HOME: ModuleHomeConfig = {
  flowTitleKey: 'purchase.flow.title',
  flow: PURCHASE_FLOW,
  reports: PURCHASE_REPORTS,
  categories: PURCHASE_CATEGORIES,
};
