import { BookOpenText, Calculator, FolderOpen } from '@/theme/icons';
import { colors } from '@/theme';
import { PERMISSIONS } from '@/permissions/rules';
import type { FlowNode } from '@/components/module/flowTypes';
import type {
  ModuleHomeConfig,
  ModuleLink,
} from '@/components/module/ModuleHomeScreen';

/**
 * Cấu hình phân hệ Tài sản - công cụ, bám theo web (2 tab):
 * - vaOnline2026/src/features/assets-tools/assets-config.ts (Tài sản cố định)
 * - vaOnline2026/src/features/assets-tools/tools-config.ts  (Công cụ dụng cụ)
 * Nút xếp theo cột trên sơ đồ web (trong cột: trên trước, dưới sau).
 * GTT/GTC (Ghi tăng) mở sổ tài sản / công cụ; DC*, DG*, GG*, KK* là chứng từ tài sản;
 * PTS/PCC là voucher thường. Xem constants/documentTypes.ts.
 */
/** Tính khấu hao (type 1) / Tính phân bổ (type 2) — web: depreciation-calculate.tsx */
const calculateTool = (
  id: string,
  titleKey: string,
  type: 1 | 2,
): FlowNode => ({
  id,
  kind: 'tool',
  titleKey,
  icon: Calculator,
  color: colors.warning,
  tint: colors.warningLight,
  permission: PERMISSIONS.FixedAssetDepreciationCalculate,
  route: 'DepreciationCalculate',
  routeParams: { type },
});

export const ASSETS_FLOW: FlowNode[] = [
  // Cột 1
  { id: 'a-node1', kind: 'document', code: 'GTT' },
  // Cột 2
  { id: 'a-node2', kind: 'document', code: 'DCT' },
  { id: 'a-node3', kind: 'document', code: 'DGT' },
  // Cột 3
  { id: 'a-node4', kind: 'document', code: 'GGT' },
  calculateTool('a-node5', 'assets.flow.assetsCalculate', 1),
  // Cột 4
  { id: 'a-node6', kind: 'document', code: 'KKT' },
  { id: 'a-node7', kind: 'document', code: 'PTS' },
];

export const TOOLS_FLOW: FlowNode[] = [
  { id: 't-node1', kind: 'document', code: 'GTC' },
  { id: 't-node2', kind: 'document', code: 'DCC' },
  { id: 't-node3', kind: 'document', code: 'DGC' },
  { id: 't-node4', kind: 'document', code: 'GGC' },
  calculateTool('t-node5', 'assets.flow.toolsCalculate', 2),
  { id: 't-node6', kind: 'document', code: 'KKC' },
  { id: 't-node7', kind: 'document', code: 'PCC' },
];

/** Báo cáo (2 tab giống nhau trên web) */
const REPORTS: ModuleLink[] = [
  'account-legal-detail-report',
  'trial-balance-report',
].map(id => ({ id, titleKey: `reports.titles.${id}`, icon: BookOpenText }));

const category = (id: string): ModuleLink => ({
  id,
  titleKey: `assets.categories.${id}`,
  icon: FolderOpen,
  permission: PERMISSIONS.Categories[id],
});

export const ASSETS_HOME: ModuleHomeConfig = {
  flowTitleKey: 'assets.flow.title',
  tabs: [
    {
      key: 'assets',
      titleKey: 'assets.tabs.assets',
      flow: ASSETS_FLOW,
      reports: REPORTS,
      categories: ['department', 'fixedAssetGroup', 'account'].map(category),
    },
    {
      key: 'tools',
      titleKey: 'assets.tabs.tools',
      flow: TOOLS_FLOW,
      reports: REPORTS,
      categories: ['account'].map(category),
    },
  ],
};
