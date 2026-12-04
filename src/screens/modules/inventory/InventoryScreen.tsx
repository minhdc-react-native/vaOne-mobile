import React from 'react';
import { ModuleHomeScreen } from '@/components/module/ModuleHomeScreen';
import { INVENTORY_HOME } from './inventoryConfig';

/** Phân hệ: Hàng tồn kho — giao diện dùng chung, chỉ khác cấu hình */
const InventoryScreen: React.FC = () => (
  <ModuleHomeScreen config={INVENTORY_HOME} />
);

export default InventoryScreen;
