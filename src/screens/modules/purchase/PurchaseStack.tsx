import { createModuleStack } from '@/navigation/createModuleStack';
import PurchaseScreen from './PurchaseScreen';

/** Stack phân hệ Mua hàng - phải trả: Tổng quan -> chứng từ / danh mục / báo cáo dùng chung */
const PurchaseStack = createModuleStack(
  'PurchaseHome',
  PurchaseScreen,
  'menu.purchase',
);

export default PurchaseStack;
