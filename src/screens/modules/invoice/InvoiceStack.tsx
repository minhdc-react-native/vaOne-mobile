import { createModuleStack } from '@/navigation/createModuleStack';
import InvoiceScreen from './InvoiceScreen';

/** Stack phân hệ Quản lý hóa đơn: Tổng quan -> báo cáo / chứng từ dùng chung */
const InvoiceStack = createModuleStack(
  'InvoiceHome',
  InvoiceScreen,
  'menu.invoice',
);

export default InvoiceStack;
