import { useSelectedYear } from '@/store/periodStore';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TimeRangeSelect } from '@/components/common';
import type { ToolScreenProps } from '@/navigation/types';
import { useDepreciationCalculate } from '@/services/fixedAssetService';
import { colors } from '@/theme';
import { Calculator } from '@/theme/icons';
import { formatDate } from '@/utils/format';
import type { TimeRangeKey } from '@/utils/timeRange';
import { ToolFormLayout, useToolSubmit } from '../components/ToolFormLayout';
import { buildDepreciationBody } from './depreciationUtils';

/**
 * Bám theo web vaOnline2026: src/features/assets-tools/depreciation-calculate.tsx
 * 1 màn cho 2 nghiệp vụ: type 1 Tính khấu hao (tài sản), type 2 Tính phân bổ (công cụ).
 */
type Props = ToolScreenProps<'DepreciationCalculate'>;

const DepreciationScreen: React.FC<Props> = ({ route }) => {
  const { t } = useTranslation();
  const { type } = route.params;
  const key = type === 2 ? 'allocation' : 'depreciation';
  const [time, setTime] = useState<TimeRangeKey>('this_month');
  const year = useSelectedYear();
  const mutation = useDepreciationCalculate();
  const submit = useToolSubmit(
    mutation,
    `tools.${key}.title`,
    `tools.${key}.failed`,
  );

  return (
    <ToolFormLayout
      icon={Calculator}
      iconColor={colors.warning}
      iconTint={colors.warningLight}
      intro={t(`tools.${key}.intro`)}
      busy={mutation.isPending}
      onSubmit={() => {
        const body = buildDepreciationBody(type, time, new Date(), year);
        submit(
          body,
          t(`tools.${key}.confirm`, {
            from: formatDate(body.fromDate),
            to: formatDate(body.toDate),
          }),
        );
      }}
    >
      <TimeRangeSelect value={time} onChange={setTime} forMonth />
    </ToolFormLayout>
  );
};

export default DepreciationScreen;
