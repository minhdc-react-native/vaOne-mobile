import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldOff } from '@/theme/icons';
import { EmptyState, ScreenContainer } from '@/components/common';
import { usePermissions } from '@/permissions/usePermissions';
import { voucherViewPermission, VoucherCode } from '../cashBankConfig';

/**
 * Chặn màn chứng từ khi không có quyền xem loại chứng từ đó
 * (VD: quyền bị thu hồi trong lúc màn hình đang mở, hoặc mở từ deep link).
 */
export function withVoucherPermission<
  P extends { route: { params: { code: VoucherCode } } },
>(Screen: React.ComponentType<P>) {
  const Guarded: React.FC<P> = props => {
    const { t } = useTranslation();
    const { can } = usePermissions();
    if (!can(voucherViewPermission(props.route.params.code))) {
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
  Guarded.displayName = `withVoucherPermission(${
    Screen.displayName || Screen.name || 'Screen'
  })`;
  return Guarded;
}
