import { useSelectedYear } from '@/store/periodStore';
import React, { useCallback, useMemo, useState } from 'react';
import { useSwipeActions } from '@/components/common';
import { getDocumentType } from '@/constants/documentTypes';
import type { DocumentScreenProps } from '@/navigation/types';
import {
  useAssetVoucherList,
  useDeleteAssetVoucher,
} from '@/services/fixedAssetService';
import type { FixedAssetVoucher } from '@/types/fixedAsset';
import type { TimeRangeKey } from '@/utils/timeRange';
import { DocumentListView, useDebounced } from '../components/DocumentListView';
import { useDocumentDelete } from '../components/documentActions';
import { AssetVoucherItem } from './components/AssetVoucherItem';

type Props = DocumentScreenProps<'AssetVoucherList'>;

const voucherDate = (x: FixedAssetVoucher) => x.voucherDate;

const voucherNo = (v: FixedAssetVoucher) => v.voucherNo;

/** Danh sách chứng từ tài sản / công cụ (Điều chuyển, Đánh giá lại, Ghi giảm, Kiểm kê) — web: fixedAssetVoucherPage */
const AssetVoucherListScreen: React.FC<Props> = ({ navigation, route }) => {
  const type = getDocumentType(route.params.code)!;
  const [keyword, setKeyword] = useState('');
  const [period, setPeriod] = useState<TimeRangeKey>('all');
  const year = useSelectedYear();
  const quickSearch = useDebounced(keyword.trim());

  const query = useAssetVoucherList({
    voucherCode: type.code,
    period,
    year,
    quickSearch,
  });
  const items = useMemo(
    () => query.data?.pages.flatMap(p => p.data ?? []) ?? [],
    [query.data],
  );

  const { canDelete, confirmDelete, deletingId } = useDocumentDelete(
    type.code,
    useDeleteAssetVoucher(),
    voucherNo,
  );

  const onPressItem = useCallback(
    (item: FixedAssetVoucher) =>
      navigation.navigate('AssetVoucherDetail', {
        id: item.id,
        code: type.code,
      }),
    [navigation, type.code],
  );
  /** Vuốt dòng sang trái: Xem / Xóa (Xóa chỉ có khi được cấp quyền Delete) */
  const actions = useSwipeActions({
    view: onPressItem,
    remove: canDelete ? confirmDelete : undefined,
  });

  const renderItem = useCallback(
    ({ item }: { item: FixedAssetVoucher }) => (
      <AssetVoucherItem
        item={item}
        type={type}
        onPress={onPressItem}
        actions={actions}
        deleting={deletingId === item.id}
      />
    ),
    [deletingId, actions, onPressItem, type],
  );

  return (
    <DocumentListView
      items={items}
      total={query.data?.pages[0]?.total ?? 0}
      keyExtractor={i => i.id}
      renderItem={renderItem}
      getDate={voucherDate}
      keyword={keyword}
      onKeywordChange={setKeyword}
      period={period}
      onPeriodChange={setPeriod}
      swipeHint
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      isRefetching={query.isRefetching}
      refetch={() => {
        query.refetch();
      }}
      hasNextPage={query.hasNextPage}
      isFetchingNextPage={query.isFetchingNextPage}
      fetchNextPage={() => {
        query.fetchNextPage();
      }}
    />
  );
};

export default AssetVoucherListScreen;
