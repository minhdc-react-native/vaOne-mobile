import React from 'react';
import { ModuleHomeScreen } from '@/components/module/ModuleHomeScreen';
import { COSTING_HOME } from './costingConfig';

/** Phân hệ: Giá thành — giao diện dùng chung, chỉ khác cấu hình */
const CostingScreen: React.FC = () => (
  <ModuleHomeScreen config={COSTING_HOME} />
);

export default CostingScreen;
