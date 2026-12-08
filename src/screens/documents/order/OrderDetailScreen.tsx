import React, {
  useCallback,
  useDeferredValue,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton, Card, SectionHeader } from '@/components/common';
import { getDocumentType } from '@/constants/documentTypes';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { useOrderDetail } from '@/services/orderService';
import { colors, radius, spacing } from '@/theme';
import { ArrowUp, Search, Trash2 } from '@/theme/icons';
import type { DocumentScreenProps } from '@/navigation/types';
import type { OrderDetail } from '@/types/order';
import { removeDiacritics } from '@/utils/accountTree';
import { formatDate } from '@/utils/format';
import { StatusBadge } from '../components/StatusBadge';
import { ReferenceDocuments } from '../components/ReferenceDocuments';
import { OrderLineRow } from './components/OrderLineRow';
import { isRevenueVoucher } from './orderLineUtils';
import { useOrderDelete } from './hooks/useOrderDelete';

type Props = DocumentScreenProps<'OrderDetail'>;

/** Hiện ô tìm trong chi tiết khi order có nhiều hơn số dòng này */
const SEARCH_THRESHOLD = 20;
/** Cuộn quá khoảng này (pt) thì hiện nút "Lên đầu" */
const SCROLL_TOP_THRESHOLD = 1200;

interface Line {
  d: OrderDetail;
  /** Số thứ tự gốc (1-based) — giữ nguyên khi lọc */
  no: number;
  /** Chuỗi tìm kiếm đã bỏ dấu, tính 1 lần */
  search: string;
}

const normalize = (s: string) => removeDiacritics(s).toLowerCase();

const InfoRow: React.FC<{ label: string; value?: string | null }> = ({
  label,
  value,
}) =>
  value ? (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  ) : null;

const TotalRow: React.FC<{
  label: string;
  value: string;
  strong?: boolean;
}> = ({ label, value, strong }) => (
  <View style={styles.totalRow}>
    <Text style={strong ? styles.totalLabel : styles.subTotalLabel}>
      {label}
    </Text>
    <Text style={strong ? styles.totalValue : styles.subTotalValue}>
      {value}
    </Text>
  </View>
);

/**
 * Xem order (chỉ đọc): thông tin chung + chi tiết hàng hóa + khối tổng tiền.
 * Thuế chỉ thể hiện ở khối tổng tiền (không hiện taxDetails).
 *
 * Order có thể ~1000 dòng chi tiết -> dùng FlatList (ảo hóa): chỉ dựng các dòng
 * gần vùng nhìn thấy; thông tin chung là header, tổng tiền là footer của list.
 */
const OrderDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { fmt, money, baseCurrency } = useNumberFormat();
  const { id, code } = route.params;
  const type = getDocumentType(code)!;
  const {
    data: o,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useOrderDetail(id);
  const { canDelete, confirmDelete, isDeleting } = useOrderDelete(code);

  const listRef = useRef<FlatList<Line>>(null);
  const [keyword, setKeyword] = useState('');
  // Lọc 1000 dòng không chặn lúc gõ phím
  const deferredKeyword = useDeferredValue(keyword);
  const [showTop, setShowTop] = useState(false);

  const lines = useMemo<Line[]>(
    () =>
      (o?.details ?? []).map((d, i) => ({
        d,
        no: i + 1,
        search: normalize(
          [d.productCode, d.productName, d.description]
            .filter(Boolean)
            .join(' '),
        ),
      })),
    [o?.details],
  );
  const filtered = useMemo(() => {
    const q = normalize(deferredKeyword.trim());
    return q ? lines.filter(l => l.search.includes(q)) : lines;
  }, [lines, deferredKeyword]);

  const currency = o?.currencyCode || baseCurrency;
  const priceType = currency !== baseCurrency ? 'foreignPrice' : 'price';

  const revenue = isRevenueVoucher(code);

  const renderItem: ListRenderItem<Line> = useCallback(
    ({ item, index }) => (
      <OrderLineRow
        line={item.d}
        index={item.no}
        currency={currency}
        priceType={priceType}
        revenue={revenue}
        first={index === 0}
        last={index === filtered.length - 1}
      />
    ),
    [currency, priceType, revenue, filtered.length],
  );

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = e.nativeEvent.contentOffset.y > SCROLL_TOP_THRESHOLD;
    setShowTop(prev => (prev === next ? prev : next));
  }, []);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (isError || !o) {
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

  const foreign = currency !== baseCurrency;
  const Icon = type.icon;
  const discount = o.totalDiscountAmount ?? 0;
  const tax = o.totalTaxAmount ?? 0;
  const searchable = lines.length > SEARCH_THRESHOLD;
  const searching = deferredKeyword.trim().length > 0;

  const header = (
    <View>
      <Card style={styles.hero}>
        <View style={[styles.heroIcon, { backgroundColor: type.tint }]}>
          <Icon size={24} color={type.color} />
        </View>
        <Text style={styles.heroNo}>{o.orderNo}</Text>
        <Text style={styles.heroDate}>{formatDate(o.orderDate)}</Text>
        <Text style={[styles.heroAmount, { color: type.color }]}>
          {money(o.totalAmount, currency, { keepZero: true })} {currency}
        </Text>
        {foreign ? (
          <Text style={styles.heroSub}>
            {t('documents.voucher.exchange', {
              rate: fmt(o.exchangeRate, 'exchange'),
              amount: money(o.totalAmountLC),
              base: baseCurrency,
            })}
          </Text>
        ) : null}
        <View style={styles.heroBadge}>
          <StatusBadge status={o.status} />
        </View>
      </Card>

      <SectionHeader title={t('documents.voucher.info')} />
      <Card style={styles.info}>
        <InfoRow
          label={t('documents.voucher.partner')}
          value={
            o.partnerName
              ? `${o.partnerCode ? `${o.partnerCode} - ` : ''}${o.partnerName}`
              : null
          }
        />
        <InfoRow
          label={t('documents.voucher.address')}
          value={o.partnerAddress}
        />
        <InfoRow
          label={t('documents.voucher.taxCode')}
          value={o.partnerTaxCode}
        />
        <InfoRow label={t('documents.order.contact')} value={o.contactName} />
        <InfoRow label={t('documents.order.employee')} value={o.employeeCode} />
        <InfoRow
          label={t('documents.order.description')}
          value={o.description}
        />
        <InfoRow
          label={t('documents.order.deliveryDate')}
          value={o.deliveryDate ? formatDate(o.deliveryDate) : null}
        />
        <InfoRow
          label={t('documents.order.deliveryLocation')}
          value={o.deliveryLocation}
        />
        <InfoRow
          label={t('documents.voucher.createdBy')}
          value={
            o.userNewCode
              ? `${o.userNewCode}${
                  o.dateNew ? ` · ${formatDate(o.dateNew)}` : ''
                }`
              : null
          }
        />
      </Card>

      <ReferenceDocuments items={o.referenceIds} />

      <SectionHeader
        title={t('documents.order.details', { count: lines.length })}
        right={
          searching ? (
            <Text style={styles.shown}>
              {t('documents.order.shownLines', {
                shown: filtered.length,
                total: lines.length,
              })}
            </Text>
          ) : null
        }
      />
      {searchable ? (
        <View style={styles.search}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={keyword}
            onChangeText={setKeyword}
            placeholder={t('documents.order.searchLines')}
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
      ) : null}
    </View>
  );

  const footer = (
    <View>
      <Card style={styles.totalsCard}>
        <View style={styles.totals}>
          <TotalRow
            label={t('documents.order.goodsAmount')}
            value={money(o.totalGoodsAmount, currency, { keepZero: true })}
          />
          {discount ? (
            <TotalRow
              label={t('documents.order.discount')}
              value={`−${money(discount, currency)}`}
            />
          ) : null}
          {tax ? (
            <TotalRow
              label={t('documents.order.tax')}
              value={money(tax, currency)}
            />
          ) : null}
          <TotalRow
            strong
            label={t('documents.order.total')}
            value={`${money(o.totalAmount, currency, {
              keepZero: true,
            })} ${currency}`}
          />
        </View>
      </Card>

      {canDelete ? (
        <Pressable
          onPress={() => confirmDelete(o, () => navigation.goBack())}
          disabled={isDeleting}
          style={({ pressed }) => [
            styles.deleteBtn,
            (pressed || isDeleting) && styles.deletePressed,
          ]}
        >
          {isDeleting ? (
            <ActivityIndicator color={colors.danger} />
          ) : (
            <>
              <Trash2 size={18} color={colors.danger} />
              <Text style={styles.deleteText}>
                {t('documents.delete.button')}
              </Text>
            </>
          )}
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={filtered}
        keyExtractor={l => l.d.id ?? String(l.no)}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={
          <Card>
            <Text style={styles.noLines}>
              {t(
                searching
                  ? 'documents.order.noMatch'
                  : 'documents.order.noDetails',
              )}
            </Text>
          </Card>
        }
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        onScroll={onScroll}
        scrollEventThrottle={100}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        // Ảo hóa cho danh sách lớn
        initialNumToRender={12}
        maxToRenderPerBatch={20}
        updateCellsBatchingPeriod={50}
        windowSize={11}
        removeClippedSubviews={Platform.OS === 'android'}
      />

      {showTop ? (
        <Pressable
          onPress={() =>
            listRef.current?.scrollToOffset({ offset: 0, animated: true })
          }
          style={({ pressed }) => [styles.topBtn, pressed && styles.topPressed]}
          accessibilityRole="button"
          accessibilityLabel={t('documents.order.backToTop')}
          hitSlop={8}
        >
          <ArrowUp size={20} color={colors.textOnPrimary} />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl + spacing.xl },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  error: { color: colors.danger, textAlign: 'center', fontSize: 14 },
  hero: { alignItems: 'center', padding: spacing.xl },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroNo: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.md,
  },
  heroDate: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  heroAmount: {
    fontSize: 26,
    fontWeight: '800',
    marginTop: spacing.md,
    fontVariant: ['tabular-nums'],
  },
  heroSub: { fontSize: 12, color: colors.textMuted, marginTop: spacing.xs },
  heroBadge: { marginTop: spacing.md },
  info: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  infoRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  infoLabel: { width: 112, fontSize: 13, color: colors.textSecondary },
  infoValue: { flex: 1, fontSize: 14, color: colors.text },
  shown: { fontSize: 12, color: colors.textSecondary },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 42,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    paddingVertical: 0,
  },
  noLines: {
    padding: spacing.lg,
    textAlign: 'center',
    color: colors.textMuted,
  },
  totalsCard: { marginTop: spacing.md },
  totals: {
    backgroundColor: colors.background,
    padding: spacing.md,
    gap: spacing.xs + 2,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subTotalLabel: { fontSize: 13, color: colors.textSecondary },
  subTotalValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  totalLabel: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  totalValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 48,
    marginTop: spacing.xl,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.surface,
  },
  deletePressed: { backgroundColor: colors.dangerLight },
  deleteText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
  topBtn: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.xl,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  topPressed: { backgroundColor: colors.primaryDark },
});

export default OrderDetailScreen;
