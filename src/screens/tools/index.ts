import type { ToolStackParamList } from '@/navigation/types';
import type { SharedScreen } from '@/navigation/sharedScreens';
import { PERMISSIONS } from '@/permissions/rules';
import { withPermission } from '@/permissions/withPermission';
import InventoryCostScreen from './inventoryCost/InventoryCostScreen';
import DepreciationScreen from './depreciation/DepreciationScreen';
import CashOutExchangeScreen from './cashOutExchange/CashOutExchangeScreen';

/**
 * Công cụ / nghiệp vụ xử lý dùng chung (web: node `isForm` / không có renderType),
 * VD Tính giá xuất kho có ở cả Hàng tồn kho và Giá thành.
 * Nút `kind: 'tool'` trong FLOW trỏ tới bằng `route`.
 */
export const TOOL_SCREENS: SharedScreen<keyof ToolStackParamList>[] = [
  {
    name: 'InventoryCost',
    component: withPermission(
      InventoryCostScreen,
      PERMISSIONS.InventoryCostCalculate,
    ),
    options: t => ({ title: t('tools.inventoryCost.title') }),
  },
  {
    name: 'DepreciationCalculate',
    component: withPermission(
      DepreciationScreen,
      PERMISSIONS.FixedAssetDepreciationCalculate,
    ),
    options: (t, params) => ({
      title: t(
        params?.type === 2
          ? 'tools.allocation.title'
          : 'tools.depreciation.title',
      ),
    }),
  },
  {
    name: 'CashOutExchange',
    component: withPermission(
      CashOutExchangeScreen,
      PERMISSIONS.CashOutExchange,
    ),
    options: t => ({ title: t('tools.cashOutExchange.title') }),
  },
];
