import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useVoucherList } from '@/services/voucherService';
import { useAuthStore } from '@/store/authStore';
import type { DocumentScreenProps } from '@/navigation/types';
import type { Voucher } from '@/types/voucher';
import type { TimeRangeKey } from '@/utils/timeRange';
import { getDocumentType, linkedOrderParams } from '@/constants/documentTypes';
import { DocumentListView, useDebounced } from '../components/DocumentListView';
import { useDocumentMenu } from '../components/documentActions';
import { StatusChips, StatusFilter } from '../components/StatusChips';
import { VoucherItem } from './components/VoucherItem';
import { useVoucherDelete } from './hooks/useVoucherDelete';

type Props = DocumentScreenProps<'VoucherList'>;

const voucherDate = (v: Voucher) => v.voucherDate;

/** Danh sách voucher (Phiếu thu, Phiếu chi, Nhận hóa đơn, Bù trừ công nợ...) */
const VoucherListScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const type = getDocumentType(route.params.code)!;
  const baseCurrency = useAuthStore(
    s => s.selectedOrgUnit?.currencyCode ?? 'VND',
  );
  const [keyword, setKeyword] = useState('');
  const [period, setPeriod] = useState<TimeRangeKey>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const quickSearch = useDebounced(keyword.trim());

  const query = useVoucherList({
    voucherCode: type.code,
    period,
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
  const showMenu = useDocumentMenu();

  /** Nhấn giữ: menu Xem / Xóa (Xóa chỉ có khi được cấp quyền Delete) */
  const onLongPressItem = useCallback(
    (item: Voucher) =>
      showMenu(
        `${t(type.titleKey)} ${item.voucherNo}`,
        canDelete,
        () => onPressItem(item),
        () => confirmDelete(item),
      ),
    [canDelete, confirmDelete, onPressItem, showMenu, t, type.titleKey],
  );

  const renderItem = useCallback(
    ({ item }: { item: Voucher }) => (
      <VoucherItem
        item={item}
        type={type}
        baseCurrency={baseCurrency}
        onPress={onPressItem}
        onLongPress={onLongPressItem}
        deleting={deletingId === item.id}
      />
    ),
    [baseCurrency, deletingId, onLongPressItem, onPressItem, type],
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

export default VoucherListScreen;
