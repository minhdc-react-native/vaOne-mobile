import { useSelectedYear } from '@/store/periodStore';
import React, { useCallback, useMemo, useState } from 'react';
import { useSwipeActions } from '@/components/common';
import { useVoucherList } from '@/services/voucherService';
import { useAuthStore } from '@/store/authStore';
import type { DocumentScreenProps } from '@/navigation/types';
import type { Voucher } from '@/types/voucher';
import type { TimeRangeKey } from '@/utils/timeRange';
import { getDocumentType, linkedOrderParams } from '@/constants/documentTypes';
import { DocumentListView, useDebounced } from '../components/DocumentListView';
import { StatusChips, StatusFilter } from '../components/StatusChips';
import { VoucherItem } from './components/VoucherItem';
import { useVoucherDelete } from './hooks/useVoucherDelete';

type Props = DocumentScreenProps<'VoucherList'>;

const voucherDate = (v: Voucher) => v.voucherDate;

/** Danh sách voucher (Phiếu thu, Phiếu chi, Nhận hóa đơn, Bù trừ công nợ...) */
const VoucherListScreen: React.FC<Props> = ({ navigation, route }) => {
  const type = getDocumentType(route.params.code)!;
  const baseCurrency = useAuthStore(
    s => s.selectedOrgUnit?.currencyCode ?? 'VND',
  );
  const [keyword, setKeyword] = useState('');
  const [period, setPeriod] = useState<TimeRangeKey>('all');
  const year = useSelectedYear();
  const [status, setStatus] = useState<StatusFilter>('all');
  const quickSearch = useDebounced(keyword.trim());

  const query = useVoucherList({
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

  /** Voucher sinh từ order (có orderInfo) → mở màn order gốc, giống web */
  const onPressItem = useCallback(
    (item: Voucher) => {
      const order = linkedOrderParams(item.orderInfo);
      if (order) {
        navigation.navigate('OrderDetail', order);
      } else {
        navigation.navigate('VoucherDetail', { id: item.id, code: type.code });
      }
    },
    [navigation, type.code],
  );

  const { canDelete, confirmDelete, deletingId } = useVoucherDelete(type.code);

  /** Vuốt dòng sang trái: Xem / Xóa (Xóa chỉ có khi được cấp quyền Delete) */
  const actions = useSwipeActions({
    view: onPressItem,
    remove: canDelete ? confirmDelete : undefined,
  });

  const renderItem = useCallback(
    ({ item }: { item: Voucher }) => (
      <VoucherItem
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
      getDate={voucherDate}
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

export default VoucherListScreen;
