import { createModuleStack } from '@/navigation/createModuleStack';
import PeriodEndScreen from './PeriodEndScreen';

/** Stack phân hệ Công tác cuối kỳ: Tổng quan -> báo cáo / chứng từ dùng chung */
const PeriodEndStack = createModuleStack(
  'PeriodEndHome',
  PeriodEndScreen,
  'menu.periodEnd',
);

export default PeriodEndStack;
