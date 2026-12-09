import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { appAlert, errorText } from '@/components/common/appAlert';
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
        appAlert.warning(t('permissions.denied'), t('permissions.deniedAction'));
        return;
      }
      appAlert.alert(
        t('documents.delete.title'),
        t('documents.delete.confirm', { no: order.orderNo }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('documents.delete.action'),
            style: 'destructive',
            // Giữ hộp thoại (nút xoay) đến khi server trả lời
            onPressAsync: () =>
              mutation.mutateAsync(order).catch(e => {
                appAlert.error(t('documents.delete.failed'), errorText(e, t('common.loadError')));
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
    canDelete,
    confirmDelete,
    isDeleting: mutation.isPending,
    deletingId: mutation.isPending ? mutation.variables?.id : undefined,
  };
};
