import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldOff } from '@/theme/icons';
import { EmptyState, ScreenContainer } from '@/components/common';
import { usePermissions } from '@/permissions/usePermissions';
import { documentViewPermission } from '@/constants/documentTypes';

/**
 * Chặn màn chứng từ (voucher / order) khi không có quyền xem mã chứng từ đó
 * (VD: quyền bị thu hồi khi đang mở, hoặc mở từ deep link / báo cáo).
 */
export function withDocumentPermission<
  P extends { route: { params: { code: string } } },
>(Screen: React.ComponentType<P>) {
  const Guarded: React.FC<P> = props => {
    const { t } = useTranslation();
    const { can } = usePermissions();
    if (!can(documentViewPermission(props.route.params.code))) {
      return (
        <ScreenContainer>
          <EmptyState
            icon={ShieldOff}
            title={t('permissions.denied')}
            description={t('permissions.deniedView')}
          />
        </ScreenContainer>
      );
    }
    return <Screen {...props} />;
  };
  Guarded.displayName = `withDocumentPermission(${
    Screen.displayName || Screen.name || 'Screen'
  })`;
  return Guarded;
}
