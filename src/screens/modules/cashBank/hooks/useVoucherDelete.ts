import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '@/permissions/usePermissions';
import { useDeleteVoucher } from '@/services/voucherService';
import type { Voucher } from '@/types/voucher';
import { voucherDeletePermission, VoucherCode } from '../cashBankConfig';

/**
 * Xóa chứng từ có hỏi xác nhận (giống web: "Bạn có chắc chắn muốn xóa ...").
 * `canDelete` = có quyền VaOneApi.Vouchers.{code}.Delete; server vẫn kiểm tra lại
 * (quyền, khóa sổ...) và lỗi trả về được hiện nguyên văn.
 */
export const useVoucherDelete = (code: VoucherCode) => {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const mutation = useDeleteVoucher();
  const canDelete = can(voucherDeletePermission(code));

  const confirmDelete = useCallback(
    (voucher: Pick<Voucher, 'id' | 'voucherNo'>, onDeleted?: () => void) => {
      if (!canDelete) {
        Alert.alert(t('permissions.denied'), t('permissions.deniedAction'));
        return;
      }
      Alert.alert(
        t('cashBank.delete.title'),
        t('cashBank.delete.confirm', { no: voucher.voucherNo }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('cashBank.delete.action'),
            style: 'destructive',
            onPress: () =>
              mutation.mutate(voucher, {
                onSuccess: () => onDeleted?.(),
                onError: e =>
                  Alert.alert(
                    t('cashBank.delete.failed'),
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
