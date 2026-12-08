import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getDocumentType } from '@/constants/documentTypes';
import type { DocumentScreenProps } from '@/navigation/types';
import {
  useAssetVoucherList,
  useDeleteAssetVoucher,
} from '@/services/fixedAssetService';
import type { FixedAssetVoucher } from '@/types/fixedAsset';
import type { TimeRangeKey } from '@/utils/timeRange';
import { DocumentListView, useDebounced } from '../components/DocumentListView';
import {
  useDocumentDelete,
  useDocumentMenu,
} from '../components/documentActions';
import { AssetVoucherItem } from './components/AssetVoucherItem';

type Props = DocumentScreenProps<'AssetVoucherList'>;

const voucherDate = (x: FixedAssetVoucher) => x.voucherDate;

const voucherNo = (v: FixedAssetVoucher) => v.voucherNo;

/** Danh sách chứng từ tài sản / công cụ (Điều chuyển, Đánh giá lại, Ghi giảm, Kiểm kê) — web: fixedAssetVoucherPage */
const AssetVoucherListScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const type = getDocumentType(route.params.code)!;
  const [keyword, setKeyword] = useState('');
  const [period, setPeriod] = useState<TimeRangeKey>('all');
  const quickSearch = useDebounced(keyword.trim());

  const query = useAssetVoucherList({
    voucherCode: type.code,
    period,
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
  const showMenu = useDocumentMenu();

  const onPressItem = useCallback(
    (item: FixedAssetVoucher) =>
      navigation.navigate('AssetVoucherDetail', {
        id: item.id,
        code: type.code,
      }),
    [navigation, type.code],
  );
  const onLongPressItem = useCallback(
    (item: FixedAssetVoucher) =>
      showMenu(
        `${t(type.titleKey)} ${item.voucherNo}`,
        canDelete,
        () => onPressItem(item),
        () => confirmDelete(item),
      ),
    [canDelete, confirmDelete, onPressItem, showMenu, t, type.titleKey],
  );

  const renderItem = useCallback(
    ({ item }: { item: FixedAssetVoucher }) => (
      <AssetVoucherItem
        item={item}
        type={type}
        onPress={onPressItem}
        onLongPress={onLongPressItem}
        deleting={deletingId === item.id}
      />
    ),
    [deletingId, onLongPressItem, onPressItem, type],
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
      longPressHint={canDelete}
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
