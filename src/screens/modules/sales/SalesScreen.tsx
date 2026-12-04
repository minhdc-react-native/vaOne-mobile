import React from 'react';
import { HandCoins } from '@/theme/icons';
import { ModulePlaceholder } from '@/components/ModulePlaceholder';
import type { MainDrawerScreenProps } from '@/navigation/types';

type Props = MainDrawerScreenProps<'Sales'>;

/**
 * Phân hệ: Bán hàng - phải thu
 * TODO: bố trí nghiệp vụ vào đây (danh sách chứng từ, bộ lọc, chi tiết...).
 */
export const SalesScreen: React.FC<Props> = () => {
  return <ModulePlaceholder icon={HandCoins} />;
};

export default SalesScreen;
