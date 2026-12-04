import React from 'react';
import { CalendarCheck } from '@/theme/icons';
import { ModulePlaceholder } from '@/components/ModulePlaceholder';
import type { MainDrawerScreenProps } from '@/navigation/types';

type Props = MainDrawerScreenProps<'PeriodEnd'>;

/**
 * Phân hệ: Công tác cuối kỳ
 * TODO: bố trí nghiệp vụ vào đây (danh sách chứng từ, bộ lọc, chi tiết...).
 */
export const PeriodEndScreen: React.FC<Props> = () => {
  return <ModulePlaceholder icon={CalendarCheck} />;
};

export default PeriodEndScreen;
