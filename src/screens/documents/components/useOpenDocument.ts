import { useCallback } from 'react';
import { StackActions, useNavigation } from '@react-navigation/native';
import {
  documentDetailRoute,
  hasDocumentDetail,
} from '@/constants/documentTypes';

/** Mã + id mở được màn chi tiết trên mobile (mã đã khai báo trong documentTypes) */
export const canOpenDocument = (code?: string | null, id?: string | null) =>
  !!id && hasDocumentDetail(code);

/**
 * Mở chi tiết 1 chứng từ theo mã web (web: useVoucherEdit().onEditVoucher(code, id)).
 * Dùng `push` để mở chồng được cả chứng từ cùng loại (VD phiếu thu → phiếu thu).
 * Voucher sinh từ order tự chuyển sang màn order (xem VoucherDetailScreen).
 */
export const useOpenDocument = () => {
  const navigation = useNavigation();
  return useCallback(
    (code?: string | null, id?: string | null) => {
      if (!code || !id || !canOpenDocument(code, id)) {
        return;
      }
      navigation.dispatch(
        StackActions.push(documentDetailRoute(code), { id, code }),
      );
    },
    [navigation],
  );
};
