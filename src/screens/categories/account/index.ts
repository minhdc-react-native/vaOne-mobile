import { withPermission } from '@/permissions/withPermission';
import { PERMISSIONS } from '@/permissions/rules';
import AccountListScreen from './AccountListScreen';
import AccountDetailScreen from './AccountDetailScreen';
import AccountEditScreen from './AccountEditScreen';

/** Màn danh mục tài khoản đã gắn kiểm tra quyền — đăng ký vào stack phân hệ bất kỳ */
export const GuardedAccountList = withPermission(
  AccountListScreen,
  PERMISSIONS.Account.View,
  'account.deniedView',
);
export const GuardedAccountDetail = withPermission(
  AccountDetailScreen,
  PERMISSIONS.Account.View,
  'account.deniedView',
);
export const GuardedAccountEdit = withPermission(
  AccountEditScreen,
  PERMISSIONS.Account.Update,
);
