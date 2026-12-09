import React from 'react';
import { ModuleHomeScreen } from '@/components/module/ModuleHomeScreen';
import { TAX_HOME } from './taxConfig';

/** Phân hệ: Thuế — giao diện dùng chung, chỉ khác cấu hình */
const TaxScreen: React.FC = () => <ModuleHomeScreen config={TAX_HOME} />;

export default TaxScreen;
