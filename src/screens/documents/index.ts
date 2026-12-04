import type { DocumentStackParamList } from '@/navigation/types';
import type { SharedScreen } from '@/navigation/sharedScreens';
import { getDocumentType } from '@/constants/documentTypes';
import { withDocumentPermission } from './components/DocumentPermissionGuard';
import VoucherListScreen from './voucher/VoucherListScreen';
import VoucherDetailScreen from './voucher/VoucherDetailScreen';
import OrderListScreen from './order/OrderListScreen';
import OrderDetailScreen from './order/OrderDetailScreen';
import AssetVoucherListScreen from './assetVoucher/AssetVoucherListScreen';
import AssetVoucherDetailScreen from './assetVoucher/AssetVoucherDetailScreen';
import AssetListScreen from './asset/AssetListScreen';
import AssetDetailScreen from './asset/AssetDetailScreen';

const title = (t: (k: string) => string, params?: { code?: string }) => {
  const type = getDocumentType(params?.code);
  return { title: type ? t(type.titleKey) : '' };
};

/**
 * Màn chứng từ dùng chung (voucher + order), đã gắn kiểm tra quyền xem theo mã.
 * Đăng ký vào stack phân hệ cùng CATEGORY_SCREENS / REPORT_SCREENS.
 */
export const DOCUMENT_SCREENS: SharedScreen<keyof DocumentStackParamList>[] = [
  {
    name: 'VoucherList',
    component: withDocumentPermission(VoucherListScreen),
    options: title,
  },
  {
    name: 'VoucherDetail',
    component: withDocumentPermission(VoucherDetailScreen),
    options: title,
  },
  {
    name: 'OrderList',
    component: withDocumentPermission(OrderListScreen),
    options: title,
  },
  {
    name: 'OrderDetail',
    component: withDocumentPermission(OrderDetailScreen),
    options: title,
  },
  {
    name: 'AssetVoucherList',
    component: withDocumentPermission(AssetVoucherListScreen),
    options: title,
  },
  {
    name: 'AssetVoucherDetail',
    component: withDocumentPermission(AssetVoucherDetailScreen),
    options: title,
  },
  {
    name: 'AssetList',
    component: withDocumentPermission(AssetListScreen),
    options: title,
  },
  {
    name: 'AssetDetail',
    component: withDocumentPermission(AssetDetailScreen),
    options: title,
  },
];
