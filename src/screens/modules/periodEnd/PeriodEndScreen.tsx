import React from 'react';
import { ModuleHomeScreen } from '@/components/module/ModuleHomeScreen';
import { PERIOD_END_HOME } from './periodEndConfig';

/** Phân hệ: Công tác cuối kỳ — giao diện dùng chung, chỉ khác cấu hình */
const PeriodEndScreen: React.FC = () => (
  <ModuleHomeScreen config={PERIOD_END_HOME} />
);

export default PeriodEndScreen;
