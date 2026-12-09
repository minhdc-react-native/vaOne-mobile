import { createModuleStack } from '@/navigation/createModuleStack';
import TaxScreen from './TaxScreen';

/** Stack phân hệ Thuế: Tổng quan -> báo cáo / chứng từ dùng chung */
const TaxStack = createModuleStack('TaxHome', TaxScreen, 'menu.tax');

export default TaxStack;
