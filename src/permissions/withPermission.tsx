import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldOff } from '@/theme/icons';
import { EmptyState, ScreenContainer } from '@/components/common';
import { usePermissions } from './usePermissions';
import type { PermissionRequirement } from './rules';

/**
 * Chặn cả màn hình khi thiếu quyền (VD: quyền bị thu hồi khi đang mở,
 * hoặc vào từ deep link). `deniedKey` là key i18n mô tả lý do.
 */
export function withPermission<P extends object>(
  Screen: React.ComponentType<P>,
  requirement: PermissionRequirement,
  deniedKey = 'permissions.deniedAction',
) {
  const Guarded: React.FC<P> = props => {
    const { t } = useTranslation();
    const { can } = usePermissions();
    if (!can(requirement)) {
      return (
        <ScreenContainer>
          <EmptyState
            icon={ShieldOff}
            title={t('permissions.denied')}
            description={t(deniedKey)}
          />
        </ScreenContainer>
      );
    }
    return <Screen {...props} />;
  };
  Guarded.displayName = `withPermission(${
    Screen.displayName || Screen.name || 'Screen'
  })`;
  return Guarded;
}
