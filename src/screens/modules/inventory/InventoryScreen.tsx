import React from 'react';
import { ModuleHomeScreen } from '@/components/module/ModuleHomeScreen';
import { InventoryDashboard } from './dashboard/InventoryDashboard';
import { INVENTORY_HOME } from './inventoryConfig';

/** Phân hệ: Hàng tồn kho — giao diện dùng chung, chỉ khác cấu hình */
const InventoryScreen: React.FC = () => (
  <ModuleHomeScreen config={INVENTORY_HOME} dashboard={InventoryDashboard} />
);

export default InventoryScreen;
