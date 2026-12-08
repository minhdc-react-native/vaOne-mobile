import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import type { CategoryStackParamList } from '@/navigation/types';
import type { SharedScreen } from '@/navigation/sharedScreens';
import {
  GuardedAccountDetail,
  GuardedAccountEdit,
  GuardedAccountList,
} from './account';
import {
  CATEGORY_CONFIGS,
  GuardedCategoryDetail,
  GuardedCategoryList,
} from './generic';

/**
 * Danh mục dùng chung cho mọi phân hệ (đã gắn kiểm tra quyền).
 * - Danh mục chỉ xem + xóa: khai báo 1 mục trong `generic/categoryConfigs.ts`
 *   (dạng tree | page), dùng chung màn CategoryList / CategoryDetail.
 * - Danh mục cần màn riêng (VD: Hệ thống tài khoản có sửa): tạo
 *   `screens/categories/<tên>/`, thêm route vào `CategoryStackParamList`, khai báo ở đây.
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
  {
    name: 'CategoryList',
    component: GuardedCategoryList,
    options: (t, params) => ({
      title: t(`categories.titles.${params?.category}`),
    }),
  },
  {
    name: 'CategoryDetail',
    component: GuardedCategoryDetail,
    options: (t, params) => ({
      title: params?.title || t(`categories.titles.${params?.category}`),
    }),
  },
];

/** Điểm vào 1 danh mục: route + tham số */
export type CategoryEntry = {
  [K in keyof CategoryStackParamList]: {
    name: K;
    params: CategoryStackParamList[K];
  };
}[keyof CategoryStackParamList];

/** Mã danh mục (giống web) -> màn danh sách trên mobile. Không có = chưa làm */
export const CATEGORY_ROUTES: Partial<Record<string, CategoryEntry>> = {
  account: { name: 'AccountList', params: undefined },
  ...Object.fromEntries(
    Object.keys(CATEGORY_CONFIGS).map(id => [
      id,
      { name: 'CategoryList', params: { category: id } },
    ]),
  ),
};

/**
 * Mở danh mục theo mã web. Trả `false` nếu mobile chưa làm danh mục đó
 * (nơi gọi hiện thông báo "đang xây dựng").
 */
export const openCategory = (
  navigation: NavigationProp<ParamListBase>,
  id: string,
): boolean => {
  const entry = CATEGORY_ROUTES[id];
  if (!entry) {
    return false;
  }
  navigation.navigate(entry.name, entry.params);
  return true;
};
