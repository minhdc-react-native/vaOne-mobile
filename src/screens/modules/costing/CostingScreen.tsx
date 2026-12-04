import React from 'react';
import { Calculator } from '@/theme/icons';
import { ModulePlaceholder } from '@/components/ModulePlaceholder';
import type { MainDrawerScreenProps } from '@/navigation/types';

type Props = MainDrawerScreenProps<'Costing'>;

/**
 * Phân hệ: Giá thành
 * TODO: bố trí nghiệp vụ vào đây (danh sách chứng từ, bộ lọc, chi tiết...).
 */
export const CostingScreen: React.FC<Props> = () => {
  return <ModulePlaceholder icon={Calculator} />;
};

export default CostingScreen;
