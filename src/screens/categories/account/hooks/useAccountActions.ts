import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { appAlert, errorText } from '@/components/common/appAlert';
import { PERMISSIONS } from '@/permissions/rules';
import { usePermissions } from '@/permissions/usePermissions';
import { useDeleteAccount } from '@/services/accountService';
import type { Account } from '@/types/account';

type AccountRef = Pick<Account, 'id' | 'code' | 'name'> & {
  children?: unknown[];
};

/**
 * Quyền + thao tác Sửa / Xóa tài khoản (web: accountPage onClick).
 * Server vẫn kiểm tra lại (quyền, tài khoản đã phát sinh...) và lỗi được hiện nguyên văn.
 */
export const useAccountActions = () => {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const mutation = useDeleteAccount();
  const canEdit = can(PERMISSIONS.Account.Update);
  const canDelete = can(PERMISSIONS.Account.Delete);

  const confirmDelete = useCallback(
    (account: AccountRef, onDeleted?: () => void) => {
      if (!canDelete) {
        appAlert.warning(t('permissions.denied'), t('permissions.deniedAction'));
        return;
      }
      if (account.children?.length) {
        appAlert.warning(
          t('account.delete.failed'),
          t('account.delete.hasChildren'),
        );
        return;
      }
      appAlert.alert(
        t('account.delete.title'),
        t('account.delete.confirm', { code: account.code, name: account.name }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('account.actions.delete'),
            style: 'destructive',
            // Giữ hộp thoại (nút xoay) đến khi server trả lời
            onPressAsync: () =>
              mutation.mutateAsync(account).catch(e => {
                appAlert.error(t('account.delete.failed'), errorText(e, t('common.loadError')));
                throw e;
              }),
            onPress: onDeleted,
          },
        ],
      );
    },
    [canDelete, mutation, t],
  );

  return {
    canEdit,
    canDelete,
    confirmDelete,
    isDeleting: mutation.isPending,
    deletingId: mutation.isPending ? mutation.variables?.id : undefined,
  };
};
