import { createModuleStack } from '@/navigation/createModuleStack';
import CostingScreen from './CostingScreen';

/** Stack phân hệ Giá thành: Tổng quan -> báo cáo / chứng từ dùng chung */
const CostingStack = createModuleStack(
  'CostingHome',
  CostingScreen,
  'menu.costing',
);

export default CostingStack;
