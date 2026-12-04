import type { CategoryStackParamList } from '@/navigation/types';
import type { EntryRoute, SharedScreen } from '@/navigation/sharedScreens';
import {
  GuardedAccountDetail,
  GuardedAccountEdit,
  GuardedAccountList,
} from './account';

/**
 * Danh mục dùng chung cho mọi phân hệ (đã gắn kiểm tra quyền).
 * Thêm danh mục mới: tạo `screens/categories/<tên>/`, thêm route vào
 * `CategoryStackParamList`, rồi khai báo ở đây.
 */
export const CATEGORY_SCREENS: SharedScreen<keyof CategoryStackParamList>[] = [
  {
    name: 'AccountList',
    component: GuardedAccountList,
    options: t => ({ title: t('account.title') }),
  },
  {
    name: 'AccountDetail',
    component: GuardedAccountDetail,
    options: (t, params) => ({ title: params?.code ?? t('account.title') }),
  },
  {
    name: 'AccountEdit',
    component: GuardedAccountEdit,
    options: t => ({
      title: t('account.editTitle'),
      // Menu nhấn giữ nút Back (iOS) bỏ qua usePreventRemove -> tắt cho màn có form
      headerBackButtonMenuEnabled: false,
    }),
  },
];

/** Mã danh mục (giống web) -> màn danh sách trên mobile. Không có = chưa làm */
export const CATEGORY_ROUTES: Partial<
  Record<string, EntryRoute<CategoryStackParamList>>
> = {
  account: 'AccountList',
};
