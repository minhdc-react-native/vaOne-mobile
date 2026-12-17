import React from 'react';
import { ModuleHomeScreen } from '@/components/module/ModuleHomeScreen';
import { PurchaseDashboard } from './dashboard/PurchaseDashboard';
import { PURCHASE_HOME } from './purchaseConfig';

/** Phân hệ: Mua hàng - phải trả — giao diện dùng chung, chỉ khác cấu hình */
const PurchaseScreen: React.FC = () => (
  <ModuleHomeScreen config={PURCHASE_HOME} dashboard={PurchaseDashboard} />
);

export default PurchaseScreen;
