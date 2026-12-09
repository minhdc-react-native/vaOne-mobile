import { useSelectedYear } from '@/store/periodStore';
import React, { useCallback, useMemo, useState } from 'react';
import { useSwipeActions } from '@/components/common';
import { useOrderList } from '@/services/orderService';
import { useAuthStore } from '@/store/authStore';
import type { DocumentScreenProps } from '@/navigation/types';
import type { Order } from '@/types/order';
import type { TimeRangeKey } from '@/utils/timeRange';
import { getDocumentType } from '@/constants/documentTypes';
import { DocumentListView, useDebounced } from '../components/DocumentListView';
import { StatusChips, StatusFilter } from '../components/StatusChips';
import { OrderItem } from './components/OrderItem';
import { useOrderDelete } from './hooks/useOrderDelete';

type Props = DocumentScreenProps<'OrderList'>;

const orderDate = (o: Order) => o.orderDate;

/** Danh sách order (Đơn mua hàng, Chứng từ mua hàng, Trả lại hàng mua...) — web: orderPage */
const OrderListScreen: React.FC<Props> = ({ navigation, route }) => {
  const type = getDocumentType(route.params.code)!;
  const baseCurrency = useAuthStore(
    s => s.selectedOrgUnit?.currencyCode ?? 'VND',
  );
  const [keyword, setKeyword] = useState('');
  const [period, setPeriod] = useState<TimeRangeKey>('all');
  const year = useSelectedYear();
  const [status, setStatus] = useState<StatusFilter>('all');
  const quickSearch = useDebounced(keyword.trim());

  const query = useOrderList({
    voucherCode: type.code,
    period,
    year,
    status: status === 'all' ? undefined : status,
    quickSearch,
  });
  const items = useMemo(
    () => query.data?.pages.flatMap(p => p.data ?? []) ?? [],
    [query.data],
  );

  const onPressItem = useCallback(
    (item: Order) =>
      navigation.navigate('OrderDetail', { id: item.id, code: type.code }),
    [navigation, type.code],
  );

  const { canDelete, confirmDelete, deletingId } = useOrderDelete(type.code);

  /** Vuốt dòng sang trái: Xem / Xóa (Xóa chỉ có khi được cấp quyền Delete) */
  const actions = useSwipeActions({
    view: onPressItem,
    remove: canDelete ? confirmDelete : undefined,
  });

  const renderItem = useCallback(
    ({ item }: { item: Order }) => (
      <OrderItem
        item={item}
        type={type}
        baseCurrency={baseCurrency}
        onPress={onPressItem}
        actions={actions}
        deleting={deletingId === item.id}
      />
    ),
    [baseCurrency, deletingId, actions, onPressItem, type],
  );

  return (
    <DocumentListView
      items={items}
      total={query.data?.pages[0]?.total ?? 0}
      keyExtractor={i => i.id}
      renderItem={renderItem}
      getDate={orderDate}
      keyword={keyword}
      onKeywordChange={setKeyword}
      period={period}
      onPeriodChange={setPeriod}
      extraFilters={<StatusChips value={status} onChange={setStatus} />}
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

export default OrderListScreen;
