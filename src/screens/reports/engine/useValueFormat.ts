import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { formatDate } from '@/utils/format';
import type { Metric, Row, ValueFormat } from './types';

/** Giá trị thô của 1 chỉ tiêu trên dòng */
export const metricValue = (r: Row, m: Metric) => (m.get ? m.get(r) : r[m.key]);

export const isZeroValue = (v: unknown) =>
  v == null || v === '' || (typeof v === 'number' && v === 0);

/** Định dạng giá trị theo loại (số theo tham số tenant, ngày, chữ) */
export const useValueFormat = () => {
  const { fmt } = useNumberFormat();
  const { t } = useTranslation();

  const format = useCallback(
    (v: unknown, type: ValueFormat = 'amount', keepZero = false) => {
      if (type === 'date') {
        return formatDate(typeof v === 'string' ? v : null);
      }
      if (type === 'text') {
        return v == null ? '' : String(v);
      }
      return typeof v === 'number' || typeof v === 'string'
        ? fmt(v, type, { keepZero })
        : '';
    },
    [fmt],
  );

  const label = useCallback(
    (m: Metric) => t(m.label ?? `reports.f.${m.key}`),
    [t],
  );

  return { format, label };
};
