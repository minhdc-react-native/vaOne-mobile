import {
  ArrowLeftRight,
  Banknote,
  BookOpenText,
  FolderOpen,
  HandCoins,
} from '@/theme/icons';
import { colors } from '@/theme';
import { PERMISSIONS } from '@/permissions/rules';
import type { FlowNode } from '@/components/module/flowTypes';
import type { ModuleHomeConfig } from '@/components/module/ModuleHomeScreen';

/**
 * Cấu hình phân hệ Bán hàng - phải thu, bám theo web:
 * vaOnline2026/src/features/sale-receivable/sale-receivable-config.ts
 *
 * SALES_FLOW = các nút trên sơ đồ luồng của web, xếp theo cột từ trái sang
 * (trong cột: trên trước, dưới sau). Nút có `children` khác mã -> `kind: 'menu'`.
 * Tên / icon / màu / loại (voucher|order) của từng mã ở constants/documentTypes.ts.
 */
export const SALES_FLOW: FlowNode[] = [
  // Cột 1
  { id: 'node1', kind: 'document', code: 'PBG' },
  // Cột 2
  { id: 'node2', kind: 'document', code: 'DBH' },
  { id: 'node3', kind: 'document', code: 'HDB' },
  // Cột 3
  {
    id: 'node4',
    kind: 'menu',
    titleKey: 'sales.flow.revenue',
    icon: HandCoins,
    color: colors.success,
    tint: colors.successLight,
    codes: ['PBH', 'PDV', 'PXK'],
  },
  { id: 'node5', kind: 'document', code: 'VSI' },
  // Cột 4
  { id: 'node6', kind: 'document', code: 'PTL' },
  { id: 'node7', kind: 'document', code: 'GHB' },
  // Cột 5
  {
    id: 'node9',
    kind: 'menu',
    titleKey: 'sales.flow.offset',
    icon: ArrowLeftRight,
    color: colors.purple,
    tint: colors.purpleLight,
    codes: ['BCN', 'CLT'],
  },
  {
    id: 'node8',
    kind: 'menu',
    titleKey: 'sales.flow.payment',
    icon: Banknote,
    color: colors.success,
    tint: colors.successLight,
    codes: ['PTT', 'GBC'],
  },
];

/** Báo cáo của phân hệ (mã giống web) */
export const SALES_REPORTS = [
  'account-legal-detail-report',
  'trial-balance-report',
].map(id => ({
  id,
  titleKey: `reports.titles.${id}`,
  icon: BookOpenText,
}));

/** Danh mục của phân hệ (mã giống web) */
export const SALES_CATEGORIES = [
  'partner1',
  'product',
  'unitOfMeasure',
  'warehouse',
  'origin',
].map(id => ({
  id,
  titleKey: `sales.categories.${id}`,
  icon: FolderOpen,
  permission: PERMISSIONS.Categories[id],
}));

export const SALES_HOME: ModuleHomeConfig = {
  flowTitleKey: 'sales.flow.title',
  flow: SALES_FLOW,
  reports: SALES_REPORTS,
  categories: SALES_CATEGORIES,
};
