import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  FlatList,
  ListRenderItem,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Inbox, Search } from '@/theme/icons';
import { AppButton, EmptyState } from '@/components/common';
import { useVoucherList } from '@/services/voucherService';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing } from '@/theme';
import type { CashBankScreenProps } from '@/navigation/types';
import type { Voucher, VoucherStatus } from '@/types/voucher';
import { PERIOD_KEYS, PeriodKey } from '@/utils/format';
import { VOUCHER_TYPES } from './cashBankConfig';
import { Chip } from './components/ui';
import { VoucherItem } from './components/VoucherItem';
import { useVoucherDelete } from './hooks/useVoucherDelete';

type Props = CashBankScreenProps<'VoucherList'>;
type StatusFilter = 'all' | VoucherStatus;

const STATUS_FILTERS: { key: StatusFilter; labelKey: string }[] = [
  { key: 'all', labelKey: 'cashBank.status.all' },
  { key: 1, labelKey: 'cashBank.status.posted' },
  { key: 0, labelKey: 'cashBank.status.draft' },
];

/** Debounce đơn giản cho ô tìm kiếm (không cần thư viện) */
const useDebounced = <T,>(value: T, ms = 400) => {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
};

/** Danh sách chứng từ (Phiếu thu / Phiếu chi / Báo có / Báo nợ) */
const VoucherListScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const type = VOUCHER_TYPES[route.params.code];
  const baseCurrency = useAuthStore(
    s => s.selectedOrgUnit?.currencyCode ?? 'VND',
  );
  const [keyword, setKeyword] = useState('');
  const [period, setPeriod] = useState<PeriodKey>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const quickSearch = useDebounced(keyword.trim());

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useVoucherList({
    voucherCode: type.code,
    period,
    status: status === 'all' ? undefined : status,
    quickSearch,
  });

  const items = useMemo(
    () => data?.pages.flatMap(p => p.data ?? []) ?? [],
    [data],
  );
  const total = data?.pages[0]?.total ?? 0;

  const onPressItem = useCallback(
    (item: Voucher) =>
      navigation.navigate('VoucherDetail', { id: item.id, code: type.code }),
    [navigation, type.code],
  );

  const { canDelete, confirmDelete, deletingId } = useVoucherDelete(type.code);

  /** Nhấn giữ: menu Xem / Xóa (Xóa chỉ có khi được cấp quyền Delete) */
  const onLongPressItem = useCallback(
    (item: Voucher) => {
      const title = `${t(type.titleKey)} ${item.voucherNo}`;
      const view = () => onPressItem(item);
      const remove = () => confirmDelete(item);
      if (Platform.OS === 'ios') {
        const options = [
          t('cashBank.actions.view'),
          ...(canDelete ? [t('cashBank.delete.action')] : []),
          t('common.cancel'),
        ];
        ActionSheetIOS.showActionSheetWithOptions(
          {
            title,
            options,
            cancelButtonIndex: options.length - 1,
            destructiveButtonIndex: canDelete ? 1 : undefined,
          },
          index => {
            if (index === 0) {
              view();
            } else if (canDelete && index === 1) {
              remove();
            }
          },
        );
        return;
      }
      Alert.alert(
        title,
        undefined,
        [
          { text: t('common.cancel'), style: 'cancel' as const },
          ...(canDelete
            ? [
                {
                  text: t('cashBank.delete.action'),
                  style: 'destructive' as const,
                  onPress: remove,
                },
              ]
            : []),
          { text: t('cashBank.actions.view'), onPress: view },
        ],
        { cancelable: true },
      );
    },
    [canDelete, confirmDelete, onPressItem, t, type.titleKey],
  );

  const renderItem: ListRenderItem<Voucher> = useCallback(
    ({ item, index }) => (
      <VoucherItem
        item={item}
        type={type}
        baseCurrency={baseCurrency}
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
    [baseCurrency, deletingId, items, onLongPressItem, onPressItem, type],
  );

  const renderEmpty = () => {
    if (isLoading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      );
    }
    if (isError) {
      return (
        <View style={styles.center}>
          <Text style={styles.error}>
            {(error as Error)?.message || t('common.loadError')}
          </Text>
          <AppButton
            title={t('common.retry')}
            variant="outline"
            onPress={() => refetch()}
          />
        </View>
      );
    }
    return (
      <EmptyState
        icon={Inbox}
        title={t('cashBank.list.empty')}
        description={t('cashBank.list.emptyDesc')}
      />
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.filters}>
        <View style={styles.search}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={keyword}
            onChangeText={setKeyword}
            placeholder={t('cashBank.list.searchPlaceholder')}
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {PERIOD_KEYS.map(k => (
            <Chip
              key={k}
              label={t(`cashBank.period.${k}`)}
              active={period === k}
              onPress={() => setPeriod(k)}
            />
          ))}
        </ScrollView>
        <View style={styles.statusRow}>
          {STATUS_FILTERS.map(s => (
            <Chip
              key={String(s.key)}
              label={t(s.labelKey)}
              active={status === s.key}
              onPress={() => setStatus(s.key)}
            />
          ))}
          <View style={styles.flex} />
          {!isLoading && !isError ? (
            <Text style={styles.total}>
              {t('cashBank.list.total', { count: total })}
            </Text>
          ) : null}
        </View>
        {canDelete ? (
          <Text style={styles.hint}>{t('cashBank.list.longPressHint')}</Text>
        ) : null}
      </View>

      <FlatList
        data={items}
        keyExtractor={i => i.id}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.list}
        onEndReached={() =>
          hasNextPage && !isFetchingNextPage && fetchNextPage()
        }
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          isFetchingNextPage ? (
            <ActivityIndicator color={colors.primary} style={styles.more} />
          ) : undefined
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && !isFetchingNextPage}
            onRefresh={() => {
              refetch();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        keyboardDismissMode="on-drag"
        initialNumToRender={10}
        windowSize={9}
        removeClippedSubviews
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  filters: {
    backgroundColor: colors.surface,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 42,
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    paddingVertical: 0,
  },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  total: { fontSize: 12, color: colors.textSecondary },
  hint: {
    fontSize: 11,
    color: colors.textMuted,
    paddingHorizontal: spacing.lg,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    flexGrow: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxl,
  },
  error: { color: colors.danger, textAlign: 'center', fontSize: 14 },
  more: { marginVertical: spacing.lg },
});

export default VoucherListScreen;
