import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '@/permissions/usePermissions';
import { useDeleteOrder } from '@/services/orderService';
import type { Order } from '@/types/order';
import { documentDeletePermission } from '@/constants/documentTypes';

/**
 * Xóa order có hỏi xác nhận (giống web: "Bạn có chắc chắn muốn xóa ...").
 * `canDelete` = có quyền VaOneApi.Vouchers.{code}.Delete; server vẫn kiểm tra lại
 * (quyền, khóa sổ...) và lỗi trả về được hiện nguyên văn.
 */
export const useOrderDelete = (code: string) => {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const mutation = useDeleteOrder();
  const canDelete = can(documentDeletePermission(code));

  const confirmDelete = useCallback(
    (order: Pick<Order, 'id' | 'orderNo'>, onDeleted?: () => void) => {
      if (!canDelete) {
        Alert.alert(t('permissions.denied'), t('permissions.deniedAction'));
        return;
      }
      Alert.alert(
        t('documents.delete.title'),
        t('documents.delete.confirm', { no: order.orderNo }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('documents.delete.action'),
            style: 'destructive',
            onPress: () =>
              mutation.mutate(order, {
                onSuccess: () => onDeleted?.(),
                onError: e =>
                  Alert.alert(
                    t('documents.delete.failed'),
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

  return {
    canDelete,
    confirmDelete,
    isDeleting: mutation.isPending,
    deletingId: mutation.isPending ? mutation.variables?.id : undefined,
  };
};
