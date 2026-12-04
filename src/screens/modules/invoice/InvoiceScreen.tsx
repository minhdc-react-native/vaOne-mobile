import React from 'react';
import { FileText } from '@/theme/icons';
import { ModulePlaceholder } from '@/components/ModulePlaceholder';
import type { MainDrawerScreenProps } from '@/navigation/types';

type Props = MainDrawerScreenProps<'Invoice'>;

/**
 * Phân hệ: Quản lý hóa đơn
 * TODO: bố trí nghiệp vụ vào đây (danh sách chứng từ, bộ lọc, chi tiết...).
 */
export const InvoiceScreen: React.FC<Props> = () => {
  return <ModulePlaceholder icon={FileText} />;
};

export default InvoiceScreen;
