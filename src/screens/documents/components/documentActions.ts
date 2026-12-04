import { useCallback } from 'react';
import { ActionSheetIOS, Alert, Platform } from 'react-native';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { documentDeletePermission } from '@/constants/documentTypes';
import { usePermissions } from '@/permissions/usePermissions';

/**
 * Xóa chứng từ có hỏi xác nhận (giống web: "Bạn có chắc chắn muốn xóa ...").
 * `canDelete` theo quyền VaOneApi.Vouchers.{code}.Delete; server vẫn kiểm tra lại
 * (quyền, khóa sổ, đã phát sinh...) và lỗi trả về được hiện nguyên văn.
 */
export const useDocumentDelete = <T extends { id: string }>(
  code: string,
  mutation: UseMutationResult<void, Error, Pick<T, 'id'>>,
  numberOf: (item: T) => string,
) => {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const canDelete = can(documentDeletePermission(code));

  const confirmDelete = useCallback(
    (item: T, onDeleted?: () => void) => {
      if (!canDelete) {
        Alert.alert(t('permissions.denied'), t('permissions.deniedAction'));
        return;
      }
      Alert.alert(
        t('documents.delete.title'),
        t('documents.delete.confirm', { no: numberOf(item) }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('documents.delete.action'),
            style: 'destructive',
            onPress: () =>
              mutation.mutate(item, {
                onSuccess: () => onDeleted?.(),
                onError: e =>
                  Alert.alert(
                    t('documents.delete.failed'),
                    e?.message || t('common.loadError'),
                  ),
              }),
          },
        ],
      );
    },
    [canDelete, mutation, numberOf, t],
  );

  return {
    canDelete,
    confirmDelete,
    isDeleting: mutation.isPending,
    deletingId: mutation.isPending ? mutation.variables?.id : undefined,
  };
};

/** Menu nhấn giữ: Xem / Xóa (Xóa chỉ khi có quyền). Android Alert tối đa 3 nút. */
export const useDocumentMenu = () => {
  const { t } = useTranslation();
  return useCallback(
    (
      title: string,
      canDelete: boolean,
      view: () => void,
      remove: () => void,
    ) => {
      if (Platform.OS === 'ios') {
        const options = [
          t('documents.actions.view'),
          ...(canDelete ? [t('documents.delete.action')] : []),
          t('common.cancel'),
        ];
        ActionSheetIOS.showActionSheetWithOptions(
          {
            title,
            options,
            cancelButtonIndex: options.length - 1,
            destructiveButtonIndex: canDelete ? 1 : undefined,
          },
          index => {
            if (index === 0) {
              view();
            } else if (canDelete && index === 1) {
              remove();
            }
          },
        );
        return;
      }
      Alert.alert(
        title,
        undefined,
        [
          { text: t('common.cancel'), style: 'cancel' as const },
          ...(canDelete
            ? [
                {
                  text: t('documents.delete.action'),
                  style: 'destructive' as const,
                  onPress: remove,
                },
              ]
            : []),
          { text: t('documents.actions.view'), onPress: view },
        ],
        { cancelable: true },
      );
    },
    [t],
  );
};
