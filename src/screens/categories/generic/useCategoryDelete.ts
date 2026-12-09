import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { appAlert, errorText } from '@/components/common/appAlert';
import { usePermissions } from '@/permissions/usePermissions';
import { useDeleteCategory } from '@/services/categoryService';
import type { CategoryConfig, CategoryItem } from '@/types/category';
import { subtitleKeyOf, titleKeyOf } from './categoryConfigs';

/** "Mã - Tên" của bản ghi để hiện trong hộp thoại */
export const categoryItemLabel = (c: CategoryConfig, item: CategoryItem) =>
  [item[titleKeyOf(c)], item[subtitleKeyOf(c)]]
    .filter(v => v != null && v !== '')
    .map(String)
    .join(' - ');

/**
 * Xóa 1 bản ghi danh mục (web: <tên>Page onClick 'delete' -> confirm -> DELETE).
 * Danh mục cây: chặn xóa nút còn con. Server vẫn kiểm tra lại (quyền, dữ liệu
 * đã phát sinh...) và lỗi được hiện nguyên văn.
 */
export const useCategoryDelete = (config: CategoryConfig) => {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const mutation = useDeleteCategory(config);
  const canDelete = can(config.permission.delete);

  const confirmDelete = useCallback(
    (item: CategoryItem, onDeleted?: () => void) => {
      if (!canDelete) {
        appAlert.warning(t('permissions.denied'), t('permissions.deniedAction'));
        return;
      }
      if (item.children?.length) {
        appAlert.warning(
          t('categories.delete.failed'),
          t('categories.delete.hasChildren'),
        );
        return;
      }
      appAlert.alert(
        t('categories.delete.title'),
        t('categories.delete.confirm', {
          label: categoryItemLabel(config, item),
          category: t(`categories.titles.${config.id}`),
        }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('categories.actions.delete'),
            style: 'destructive',
            // Giữ hộp thoại (nút xoay) đến khi server trả lời
            onPressAsync: () =>
              mutation.mutateAsync(item).catch(e => {
                appAlert.error(t('categories.delete.failed'), errorText(e, t('common.loadError')));
                throw e;
              }),
            onPress: onDeleted,
          },
        ],
      );
    },
    [canDelete, config, mutation, t],
  );

  return {
    canDelete,
    confirmDelete,
    isDeleting: mutation.isPending,
    deletingId: mutation.isPending ? mutation.variables?.id : undefined,
  };
};
