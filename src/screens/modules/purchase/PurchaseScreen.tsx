import React from 'react';
import { ShoppingCart } from '@/theme/icons';
import { ModulePlaceholder } from '@/components/ModulePlaceholder';
import type { MainDrawerScreenProps } from '@/navigation/types';

type Props = MainDrawerScreenProps<'Purchase'>;

/**
 * Phân hệ: Mua hàng - phải trả
 * TODO: bố trí nghiệp vụ vào đây (danh sách chứng từ, bộ lọc, chi tiết...).
 */
export const PurchaseScreen: React.FC<Props> = () => {
  return <ModulePlaceholder icon={ShoppingCart} />;
};

export default PurchaseScreen;
