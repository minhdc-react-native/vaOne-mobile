import React from 'react';
import { useTranslation } from 'react-i18next';
import type { IconType } from '@/theme/icons';
import { EmptyState, ScreenContainer } from '@/components/common';

interface Props {
  icon?: IconType;
}

/** Màn hình tạm cho các phân hệ chưa có nghiệp vụ */
export const ModulePlaceholder: React.FC<Props> = ({ icon }) => {
  const { t } = useTranslation();
  return (
    <ScreenContainer>
      <EmptyState
        icon={icon}
        title={t('common.comingSoon')}
        description={t('common.comingSoonDesc')}
      />
    </ScreenContainer>
  );
};
