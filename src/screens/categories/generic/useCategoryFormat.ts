import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import type { CategoryField, CategoryItem } from '@/types/category';
import { formatDate } from '@/utils/format';

/** Nhãn của trường (mặc định `categories.fields.<key>`) */
export const fieldLabelKey = (f: CategoryField) =>
  f.label ?? `categories.fields.${f.key}`;

/**
 * Định dạng giá trị 1 trường danh mục để hiển thị.
 * Trả '' khi không có giá trị (dòng thông tin sẽ được ẩn).
 */
export const useCategoryFormat = () => {
  const { t } = useTranslation();
  const { fmt } = useNumberFormat();

  return useCallback(
    (f: CategoryField, item: CategoryItem): string => {
      const v = item[f.key];
      const format = f.format ?? 'text';
      if (format === 'bool') {
        return v == null ? '' : t(v ? 'common.yes' : 'common.no');
      }
      if (v == null || v === '') {
        return '';
      }
      if (typeof format === 'object') {
        const key = `${format.enum}.${String(v)}`;
        return t(key, { defaultValue: String(v) });
      }
      switch (format) {
        case 'date':
          return formatDate(String(v));
        case 'exchange':
        case 'price':
        case 'quantity':
        case 'ratio':
          return fmt(v as number | string, format, { keepZero: true });
        default:
          return String(v);
      }
    },
    [fmt, t],
  );
};
