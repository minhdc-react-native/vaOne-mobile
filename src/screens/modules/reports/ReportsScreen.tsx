import React from 'react';
import { ChartColumn } from '@/theme/icons';
import { ModulePlaceholder } from '@/components/ModulePlaceholder';
import type { MainDrawerScreenProps } from '@/navigation/types';

type Props = MainDrawerScreenProps<'Reports'>;

/**
 * Phân hệ: Báo cáo
 * TODO: bố trí nghiệp vụ vào đây (danh sách chứng từ, bộ lọc, chi tiết...).
 */
export const ReportsScreen: React.FC<Props> = () => {
  return <ModulePlaceholder icon={ChartColumn} />;
};

export default ReportsScreen;
