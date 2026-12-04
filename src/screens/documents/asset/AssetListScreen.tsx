import React, { useCallback, useMemo, useState } from 'react';
import type { ListRenderItem } from 'react-native';
import { getDocumentType } from '@/constants/documentTypes';
import type { DocumentScreenProps } from '@/navigation/types';
import { useAssetList, useDeleteAsset } from '@/services/fixedAssetService';
import type { FixedAsset } from '@/types/fixedAsset';
import type { TimeRangeKey } from '@/utils/timeRange';
import { DocumentListView, useDebounced } from '../components/DocumentListView';
import {
  useDocumentDelete,
  useDocumentMenu,
} from '../components/documentActions';
import { AssetItem } from './components/AssetItem';

type Props = DocumentScreenProps<'AssetList'>;

const assetCode = (a: FixedAsset) => a.code;

/** Sổ tài sản cố định / công cụ dụng cụ (web: fixedAssetToolsPage, lọc type) — mở từ "Ghi tăng" */
const AssetListScreen: React.FC<Props> = ({ navigation, route }) => {
  const type = getDocumentType(route.params.code)!;
  const [keyword, setKeyword] = useState('');
  const [period, setPeriod] = useState<TimeRangeKey>('all');
  const quickSearch = useDebounced(keyword.trim());

  const query = useAssetList({
    type: type.assetType ?? 1,
    period,
    quickSearch,
  });
  const items = useMemo(
    () => query.data?.pages.flatMap(p => p.data ?? []) ?? [],
    [query.data],
  );

  const { canDelete, confirmDelete, deletingId } = useDocumentDelete(
    type.code,
    useDeleteAsset(),
    assetCode,
  );
  const showMenu = useDocumentMenu();

  const onPressItem = useCallback(
    (item: FixedAsset) =>
      navigation.navigate('AssetDetail', { id: item.id, code: type.code }),
    [navigation, type.code],
  );
  const onLongPressItem = useCallback(
    (item: FixedAsset) =>
      showMenu(
        `${item.code} - ${item.name}`,
        canDelete,
        () => onPressItem(item),
        () => confirmDelete(item),
      ),
    [canDelete, confirmDelete, onPressItem, showMenu],
  );

  const renderItem: ListRenderItem<FixedAsset> = useCallback(
    ({ item, index }) => (
      <AssetItem
        item={item}
        type={type}
        showDateHeader={
          index === 0 ||
          items[index - 1]?.voucherDate?.slice(0, 10) !==
            item.voucherDate?.slice(0, 10)
        }
        onPress={onPressItem}
        onLongPress={onLongPressItem}
        deleting={deletingId === item.id}
      />
    ),
    [deletingId, items, onLongPressItem, onPressItem, type],
  );

  return (
    <DocumentListView
      items={items}
      total={query.data?.pages[0]?.total ?? 0}
      keyExtractor={i => i.id}
      renderItem={renderItem}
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

export default AssetListScreen;
