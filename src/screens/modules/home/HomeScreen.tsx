import React from 'react';
import { House } from '@/theme/icons';
import { ModulePlaceholder } from '@/components/ModulePlaceholder';
import type { MainDrawerScreenProps } from '@/navigation/types';

type Props = MainDrawerScreenProps<'Home'>;

/**
 * Phân hệ: Trang chủ
 * TODO: bố trí nghiệp vụ vào đây (danh sách chứng từ, bộ lọc, chi tiết...).
 */
export const HomeScreen: React.FC<Props> = () => {
  return <ModulePlaceholder icon={House} />;
};

export default HomeScreen;
