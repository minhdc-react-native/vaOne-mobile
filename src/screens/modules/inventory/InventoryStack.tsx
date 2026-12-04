import { createModuleStack } from '@/navigation/createModuleStack';
import InventoryScreen from './InventoryScreen';

/** Stack phân hệ Hàng tồn kho: Tổng quan -> chứng từ / danh mục / báo cáo dùng chung */
const InventoryStack = createModuleStack(
  'InventoryHome',
  InventoryScreen,
  'menu.inventory',
);

export default InventoryStack;
