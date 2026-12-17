import React from 'react';
import { ModuleHomeScreen } from '@/components/module/ModuleHomeScreen';
import { AssetsDashboard } from './dashboard/AssetsDashboard';
import { ASSETS_HOME } from './assetsConfig';

/** Phân hệ: Tài sản - công cụ — giao diện dùng chung (2 tab), chỉ khác cấu hình */
const AssetsScreen: React.FC = () => (
  <ModuleHomeScreen config={ASSETS_HOME} dashboard={AssetsDashboard} />
);

export default AssetsScreen;
