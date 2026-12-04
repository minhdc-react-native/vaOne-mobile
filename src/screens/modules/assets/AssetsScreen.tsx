import React from 'react';
import { ModuleHomeScreen } from '@/components/module/ModuleHomeScreen';
import { ASSETS_HOME } from './assetsConfig';

/** Phân hệ: Tài sản - công cụ — giao diện dùng chung (2 tab), chỉ khác cấu hình */
const AssetsScreen: React.FC = () => <ModuleHomeScreen config={ASSETS_HOME} />;

export default AssetsScreen;
