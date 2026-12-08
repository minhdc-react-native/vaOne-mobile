import type { DrawerParamList } from '@/navigation/types';

/**
 * Quy tắc phân quyền — quy đổi từ web vaOnline2026 (src/core/permissions/permissionRules.ts)
 * sang thẳng key quyền backend ABP (`VaOneApi.*`) để mobile không phải mang
 * cả bảng alias của web.
 *
 * Nguồn dữ liệu: `auth.grantedPolicies` của GET /api/abp/application-configuration.
 */

export type PermissionKey = string;
/** Chuỗi = 1 quyền; mảng = CẦN TẤT CẢ (AND) — giống `hasPermissionKey` của web */
export type PermissionRequirement = PermissionKey | PermissionKey[];

export type VoucherAction = 'View' | 'Create' | 'Update' | 'Delete' | 'Post';

/** VaOneApi.Vouchers.{PTT}.{View} */
export const voucherPermission = (code: string, action: VoucherAction) =>
  `VaOneApi.Vouchers.${code}.${action}`;

const views = (codes: string[]) => codes.map(c => voucherPermission(c, 'View'));

export const PERMISSIONS = {
  /** Danh mục Hệ thống tài khoản (web: Account_Management_*) */
  Account: {
    View: 'VaOneApi.Accounts.View',
    Update: 'VaOneApi.Accounts.Update',
    Delete: 'VaOneApi.Accounts.Delete',
  },
  CashOutExchange: 'VaOneApi.CashOutExchange.Execute',
  InventoryCostCalculate: 'VaOneApi.InventoryCosts.Calculate',
  FixedAssetDepreciationCalculate: 'VaOneApi.FixedAssetDepreciations.Calculate',
  Categories: {
    account: 'VaOneApi.Accounts.View',
    bank: 'VaOneApi.Banks.View',
    bankAccount: 'VaOneApi.BankAccounts.View',
    currency: 'VaOneApi.Currencies.View',
    cashFlowItem: 'VaOneApi.CashFlowItems.View',
    defaultAccount: 'VaOneApi.DefaultAccounts.View',
    // Mua hàng - phải trả
    // Bán hàng - phải thu (web dùng chung Partner_Management_View)
    partner1: 'VaOneApi.Partners.View',
    partner2: 'VaOneApi.Partners.View',
    product: 'VaOneApi.Products.View',
    unitOfMeasure: 'VaOneApi.UnitsOfMeasure.View',
    warehouse: 'VaOneApi.Warehouses.View',
    expense: 'VaOneApi.Expenses.View',
    origin: 'VaOneApi.Origins.View',
    // Hàng tồn kho
    lotBatch: 'VaOneApi.LotBatches.View',
    productGroup: 'VaOneApi.ProductGroups.View',
    // Tài sản - công cụ
    department: 'VaOneApi.Departments.View',
    fixedAssetGroup: 'VaOneApi.FixedAssetGroups.View',
  } as Record<string, PermissionKey>,
  /** Quyền xóa bản ghi danh mục (cùng nhóm với `Categories`, đuôi `.Delete`) */
  CategoryDelete: {
    bank: 'VaOneApi.Banks.Delete',
    bankAccount: 'VaOneApi.BankAccounts.Delete',
    currency: 'VaOneApi.Currencies.Delete',
    cashFlowItem: 'VaOneApi.CashFlowItems.Delete',
    defaultAccount: 'VaOneApi.DefaultAccounts.Delete',
    partner1: 'VaOneApi.Partners.Delete',
    partner2: 'VaOneApi.Partners.Delete',
    product: 'VaOneApi.Products.Delete',
    unitOfMeasure: 'VaOneApi.UnitsOfMeasure.Delete',
    warehouse: 'VaOneApi.Warehouses.Delete',
    expense: 'VaOneApi.Expenses.Delete',
    origin: 'VaOneApi.Origins.Delete',
    lotBatch: 'VaOneApi.LotBatches.Delete',
    productGroup: 'VaOneApi.ProductGroups.Delete',
    department: 'VaOneApi.Departments.Delete',
    fixedAssetGroup: 'VaOneApi.FixedAssetGroups.Delete',
  } as Record<string, PermissionKey>,
} as const;

/**
 * Quyền hiển thị phân hệ: có ÍT NHẤT 1 quyền trong danh sách (OR) — giống
 * `MODULE_PERMISSIONS` của web: vào được phân hệ khi có quyền 1 màn nghiệp vụ bên trong.
 * Phân hệ không khai báo (Trang chủ, Hóa đơn, Cuối kỳ, Thuế, Báo cáo) luôn hiển thị,
 * vì web cũng chưa có quyền backend cho các phân hệ đó.
 *
 * Lưu ý: mã CLT, PCC, PTS trên web không có quyền backend tương ứng nên không đưa vào.
 * Khi web thêm/bớt nghiệp vụ trong phân hệ, cập nhật danh sách này theo.
 */
export const MODULE_PERMISSIONS: Partial<
  Record<keyof DrawerParamList, PermissionKey[]>
> = {
  CashBank: [
    PERMISSIONS.CashOutExchange,
    ...views(['GBC', 'GBN', 'PCT', 'PTT']),
  ],
  Purchase: views([
    'DMH',
    'GHM',
    'HDM',
    'MDV',
    'NXT',
    'PCP',
    'PMH',
    'PMK',
    'PNH',
    'PNK',
    'XTL',
    'BCN',
    'GBN',
    'PCT',
    'VPI',
  ]),
  Sales: views([
    'DBH',
    'GHB',
    'HDB',
    'PBG',
    'PBH',
    'PDV',
    'PTL',
    'PXK',
    'BCN',
    'GBC',
    'PTT',
    'VSI',
  ]),
  Inventory: [
    PERMISSIONS.InventoryCostCalculate,
    ...views(['LRP', 'LSX', 'NKH', 'NXT', 'PDC', 'PNH', 'PNK', 'PXH', 'TDO']),
  ],
  Assets: [
    PERMISSIONS.FixedAssetDepreciationCalculate,
    ...views([
      'DCC',
      'DCT',
      'DGC',
      'DGT',
      'GGC',
      'GGT',
      'GTC',
      'GTT',
      'KKC',
      'KKT',
    ]),
  ],
  Costing: [
    PERMISSIONS.InventoryCostCalculate,
    voucherPermission('LSX', 'View'),
  ],
};

/**
 * Khớp chính xác key quyền. KHÔNG suy ra từ nhóm cha (VD: `VaOneApi.Vouchers.PTT`)
 * vì như vậy người chỉ có quyền xem sẽ bị coi là có quyền xóa — web cũng không làm vậy.
 */
const isGranted = (policies: Record<string, boolean>, key: PermissionKey) =>
  policies[key] === true;

export const hasPermission = (
  policies: Record<string, boolean>,
  requirement?: PermissionRequirement,
): boolean => {
  if (!requirement) {
    return true;
  }
  return Array.isArray(requirement)
    ? requirement.every(k => isGranted(policies, k))
    : isGranted(policies, requirement);
};

export const hasAnyPermission = (
  policies: Record<string, boolean>,
  keys?: PermissionKey[],
): boolean => !keys?.length || keys.some(k => isGranted(policies, k));

export const canAccessModule = (
  policies: Record<string, boolean>,
  route: keyof DrawerParamList,
) => hasAnyPermission(policies, MODULE_PERMISSIONS[route]);
