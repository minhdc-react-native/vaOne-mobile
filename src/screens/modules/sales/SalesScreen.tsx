import React from 'react';
import { ModuleHomeScreen } from '@/components/module/ModuleHomeScreen';
import { SalesDashboard } from './dashboard/SalesDashboard';
import { SALES_HOME } from './salesConfig';

/** Phân hệ: Bán hàng - phải thu — giao diện dùng chung, chỉ khác cấu hình */
const SalesScreen: React.FC = () => (
  <ModuleHomeScreen config={SALES_HOME} dashboard={SalesDashboard} />
);

export default SalesScreen;
