import { createModuleStack } from '@/navigation/createModuleStack';
import SalesScreen from './SalesScreen';

/** Stack phân hệ Bán hàng - phải thu: Tổng quan -> chứng từ / danh mục / báo cáo dùng chung */
const SalesStack = createModuleStack('SalesHome', SalesScreen, 'menu.sales');

export default SalesStack;
