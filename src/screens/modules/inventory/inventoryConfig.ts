import {
  BookOpenText,
  Boxes,
  Calculator,
  ClipboardCheck,
  FolderOpen,
  PackagePlus,
} from '@/theme/icons';
import { colors } from '@/theme';
import { PERMISSIONS } from '@/permissions/rules';
import type { FlowNode } from '@/components/module/flowTypes';
import type { ModuleHomeConfig } from '@/components/module/ModuleHomeScreen';

/**
 * Cấu hình phân hệ Hàng tồn kho, bám theo web:
 * vaOnline2026/src/features/inventory/inventory-config.ts
 *
 * INVENTORY_FLOW = các nút trên sơ đồ luồng của web, xếp theo cột từ trái sang
 * (trong cột: trên trước, dưới sau). Nút có `children` khác mã -> `kind: 'menu'`.
 * Tên / icon / màu / loại của từng mã ở constants/documentTypes.ts.
 */
export const INVENTORY_FLOW: FlowNode[] = [
  // Cột 1
  { id: 'node1', kind: 'document', code: 'LSX' },
  {
    id: 'node2',
    kind: 'menu',
    titleKey: 'inventory.flow.assembly',
    icon: Boxes,
    color: colors.purple,
    tint: colors.purpleLight,
    codes: ['LRP', 'TDO'],
  },
  // Cột 2
  { id: 'node3', kind: 'document', code: 'PXH' },
  {
    id: 'node4',
    kind: 'menu',
    titleKey: 'inventory.flow.receipt',
    icon: PackagePlus,
    color: colors.info,
    tint: colors.infoLight,
    codes: ['PNH', 'PNK', 'NXT', 'NKH'],
  },
  // Cột 3
  { id: 'node5', kind: 'document', code: 'PDC' },
  {
    id: 'node6',
    kind: 'tool',
    titleKey: 'inventory.flow.costing',
    icon: Calculator,
    color: colors.warning,
    tint: colors.warningLight,
    permission: PERMISSIONS.InventoryCostCalculate,
    route: 'InventoryCost',
  },
  // Cột 4
  {
    id: 'node7',
    kind: 'tool',
    titleKey: 'inventory.flow.stockTake',
    icon: ClipboardCheck,
    color: colors.textSecondary,
    tint: colors.background,
  },
];

/** Báo cáo của phân hệ (mã giống web) */
export const INVENTORY_REPORTS = [
  'account-legal-detail-report',
  'trial-balance-report',
].map(id => ({
  id,
  titleKey: `reports.titles.${id}`,
  icon: BookOpenText,
}));

/** Danh mục của phân hệ (mã giống web) */
export const INVENTORY_CATEGORIES = [
  'warehouse',
  'lotBatch',
  'origin',
  'unitOfMeasure',
  'productGroup',
  'product',
].map(id => ({
  id,
  titleKey: `inventory.categories.${id}`,
  icon: FolderOpen,
  permission: PERMISSIONS.Categories[id],
}));

export const INVENTORY_HOME: ModuleHomeConfig = {
  flowTitleKey: 'inventory.flow.title',
  flow: INVENTORY_FLOW,
  reports: INVENTORY_REPORTS,
  categories: INVENTORY_CATEGORIES,
};
