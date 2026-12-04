import React from 'react';
import { Wrench } from '@/theme/icons';
import { ModulePlaceholder } from '@/components/ModulePlaceholder';
import type { MainDrawerScreenProps } from '@/navigation/types';

type Props = MainDrawerScreenProps<'Assets'>;

/**
 * Phân hệ: Tài sản - công cụ
 * TODO: bố trí nghiệp vụ vào đây (danh sách chứng từ, bộ lọc, chi tiết...).
 */
export const AssetsScreen: React.FC<Props> = () => {
  return <ModulePlaceholder icon={Wrench} />;
};

export default AssetsScreen;
