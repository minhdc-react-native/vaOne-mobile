import { useCallback } from 'react';
import { ActionSheetIOS, Alert, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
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
        Alert.alert(t('permissions.denied'), t('permissions.deniedAction'));
        return;
      }
      if (account.children?.length) {
        Alert.alert(
          t('account.delete.failed'),
          t('account.delete.hasChildren'),
        );
        return;
      }
      Alert.alert(
        t('account.delete.title'),
        t('account.delete.confirm', { code: account.code, name: account.name }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('account.actions.delete'),
            style: 'destructive',
            onPress: () =>
              mutation.mutate(account, {
                onSuccess: () => onDeleted?.(),
                onError: e =>
                  Alert.alert(
                    t('account.delete.failed'),
                    e instanceof Error && e.message
                      ? e.message
                      : t('common.loadError'),
                  ),
              }),
          },
        ],
      );
    },
    [canDelete, mutation, t],
  );

  /** Menu nhấn giữ: Xem / Sửa / Xóa (chỉ hiện thao tác được cấp quyền) */
  const showMenu = useCallback(
    (account: AccountRef, handlers: { view: () => void; edit: () => void }) => {
      const actions = [
        { label: t('account.actions.view'), run: handlers.view },
        ...(canEdit
          ? [{ label: t('account.actions.edit'), run: handlers.edit }]
          : []),
        ...(canDelete
          ? [
              {
                label: t('account.actions.delete'),
                run: () => confirmDelete(account),
                destructive: true,
              },
            ]
          : []),
      ];
      const title = `${account.code} - ${account.name}`;

      if (Platform.OS === 'ios') {
        const options = [...actions.map(a => a.label), t('common.cancel')];
        const destructiveIndex = actions.findIndex(a => 'destructive' in a);
        ActionSheetIOS.showActionSheetWithOptions(
          {
            title,
            options,
            cancelButtonIndex: options.length - 1,
            destructiveButtonIndex:
              destructiveIndex >= 0 ? destructiveIndex : undefined,
          },
          i => actions[i]?.run(),
        );
        return;
      }
      // Alert Android tối đa 3 nút -> bỏ "Xem" (chạm thường vào dòng đã mở chi tiết)
      Alert.alert(
        title,
        undefined,
        [
          { text: t('common.cancel'), style: 'cancel' as const },
          ...actions.slice(1).map(a => ({
            text: a.label,
            style:
              'destructive' in a
                ? ('destructive' as const)
                : ('default' as const),
            onPress: a.run,
          })),
        ],
        { cancelable: true },
      );
    },
    [canDelete, canEdit, confirmDelete, t],
  );

  return {
    canEdit,
    canDelete,
    confirmDelete,
    showMenu,
    isDeleting: mutation.isPending,
    deletingId: mutation.isPending ? mutation.variables?.id : undefined,
  };
};
