import React from 'react';
import { useTranslation } from 'react-i18next';
import { Chip } from '@/components/common';

/** Lọc trạng thái chứng từ: Tất cả / Đã ghi sổ (1) / Lưu nháp (0) */
export type StatusFilter = 'all' | 0 | 1;

const STATUS_FILTERS: { key: StatusFilter; labelKey: string }[] = [
  { key: 'all', labelKey: 'documents.status.all' },
  { key: 1, labelKey: 'documents.status.posted' },
  { key: 0, labelKey: 'documents.status.draft' },
];

export const StatusChips: React.FC<{
  value: StatusFilter;
  onChange: (v: StatusFilter) => void;
}> = ({ value, onChange }) => {
  const { t } = useTranslation();
  return (
    <>
      {STATUS_FILTERS.map(s => (
        <Chip
          key={String(s.key)}
          label={t(s.labelKey)}
          active={value === s.key}
          onPress={() => onChange(s.key)}
        />
      ))}
    </>
  );
};
