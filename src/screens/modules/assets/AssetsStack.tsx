import { createModuleStack } from '@/navigation/createModuleStack';
import AssetsScreen from './AssetsScreen';

/** Stack phân hệ Tài sản - công cụ: Tổng quan -> chứng từ / danh mục / báo cáo dùng chung */
const AssetsStack = createModuleStack(
  'AssetsHome',
  AssetsScreen,
  'menu.assets',
);

export default AssetsStack;
