import React from 'react';
import { Landmark } from '@/theme/icons';
import { ModulePlaceholder } from '@/components/ModulePlaceholder';
import type { MainDrawerScreenProps } from '@/navigation/types';

type Props = MainDrawerScreenProps<'Tax'>;

/**
 * Phân hệ: Thuế
 * TODO: bố trí nghiệp vụ vào đây (danh sách chứng từ, bộ lọc, chi tiết...).
 */
export const TaxScreen: React.FC<Props> = () => {
  return <ModulePlaceholder icon={Landmark} />;
};

export default TaxScreen;
