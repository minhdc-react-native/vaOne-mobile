import { createModuleStack } from '@/navigation/createModuleStack';
import CashBankScreen from './CashBankScreen';

/** Stack phân hệ Tiền mặt - tiền gửi: Tổng quan -> chứng từ / danh mục / báo cáo dùng chung */
const CashBankStack = createModuleStack(
  'CashBankHome',
  CashBankScreen,
  'menu.cashBank',
);

export default CashBankStack;
