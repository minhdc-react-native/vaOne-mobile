import React from 'react';
import { Package } from '@/theme/icons';
import { ModulePlaceholder } from '@/components/ModulePlaceholder';
import type { MainDrawerScreenProps } from '@/navigation/types';

type Props = MainDrawerScreenProps<'Inventory'>;

/**
 * Phân hệ: Hàng tồn kho
 * TODO: bố trí nghiệp vụ vào đây (danh sách chứng từ, bộ lọc, chi tiết...).
 */
export const InventoryScreen: React.FC<Props> = () => {
  return <ModulePlaceholder icon={Package} />;
};

export default InventoryScreen;
