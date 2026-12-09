import React from 'react';
import { ModuleHomeScreen } from '@/components/module/ModuleHomeScreen';
import { INVOICE_HOME } from './invoiceConfig';

/** Phân hệ: Quản lý hóa đơn — giao diện dùng chung, chỉ khác cấu hình */
const InvoiceScreen: React.FC = () => (
  <ModuleHomeScreen config={INVOICE_HOME} />
);

export default InvoiceScreen;
