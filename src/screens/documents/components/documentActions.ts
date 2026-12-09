import { useCallback } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { documentDeletePermission } from '@/constants/documentTypes';
import { usePermissions } from '@/permissions/usePermissions';
import { appAlert, errorText } from '@/components/common/appAlert';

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
        appAlert.warning(t('permissions.denied'), t('permissions.deniedAction'));
        return;
      }
      appAlert.alert(
        t('documents.delete.title'),
        t('documents.delete.confirm', { no: numberOf(item) }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('documents.delete.action'),
            style: 'destructive',
            // Giữ hộp thoại (nút xoay) đến khi server trả lời
            onPressAsync: () =>
              mutation.mutateAsync(item).catch(e => {
                appAlert.error(
                  t('documents.delete.failed'),
                  errorText(e, t('common.loadError')),
                );
                throw e;
              }),
            onPress: onDeleted,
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
