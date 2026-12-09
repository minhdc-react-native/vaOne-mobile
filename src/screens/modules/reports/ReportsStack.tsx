import { createModuleStack } from '@/navigation/createModuleStack';
import ReportsScreen from './ReportsScreen';

/** Stack phân hệ Báo cáo: danh sách báo cáo -> báo cáo / chứng từ / danh mục dùng chung */
const ReportsStack = createModuleStack(
  'ReportsHome',
  ReportsScreen,
  'menu.reports',
);

export default ReportsStack;
