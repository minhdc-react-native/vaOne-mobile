import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Inbox, Wallet } from '@/theme/icons';
import {
  AppButton,
  Chip,
  EmptyState,
  TimeRangeSelect,
} from '@/components/common';
import { useCashAccounts, useCashBookReport } from '@/services/reportService';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing } from '@/theme';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import type { ReportScreenProps } from '@/navigation/types';
import { documentDetailRoute } from '@/constants/documentTypes';
import type { Account } from '@/types/report';
import { formatDate } from '@/utils/format';
import { getTimeRange, TimeRangeKey } from '@/utils/timeRange';
import { buildCashBookGroups, CashBookEntry } from './cashBookUtils';
import { AccountPickerSheet } from './components/AccountPickerSheet';
import { CashBookEntryRow } from './components/CashBookEntryRow';
import { CashBookSummary } from './components/CashBookSummary';

type Props = ReportScreenProps<'CashBookReport'>;

/** Ưu tiên 1111 (Tiền Việt Nam), sau đó TK chi tiết đầu tiên */
const pickDefaultAccount = (list: Account[]) =>
  list.find(a => a.code === '1111') ?? list.find(a => a.isEndItem) ?? list[0];

/** Báo cáo: Sổ quỹ tiền mặt (web: cash-book-report) */
const CashBookReportScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const baseCurrency = useAuthStore(
    s => s.selectedOrgUnit?.currencyCode ?? 'VND',
  );

  const [period, setPeriod] = useState<TimeRangeKey>('this_month');
  const [account, setAccount] = useState<Account | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [groupKey, setGroupKey] = useState<string | null>(null);

  const accountsQuery = useCashAccounts();
  const accounts = useMemo(
    () => accountsQuery.data ?? [],
    [accountsQuery.data],
  );

  // Chọn quỹ mặc định khi tải xong danh sách
  useEffect(() => {
    if (!account && accounts.length) {
      setAccount(pickDefaultAccount(accounts) ?? null);
    }
  }, [account, accounts]);

  // Báo cáo bắt buộc có ngày -> combo không có "Tất cả", range luôn có giá trị
  const range = getTimeRange(period)!;
  const params = useMemo(
    () =>
      account
        ? {
            time: period,
            from: range.from,
            to: range.to,
            accountCode: account.code,
          }
        : null,
    [account, period, range.from, range.to],
  );
  const report = useCashBookReport(params);

  const groups = useMemo(
    () =>
      buildCashBookGroups(
        report.data?.data ?? [],
        account?.code ?? '',
        baseCurrency,
      ),
    [report.data, account?.code, baseCurrency],
  );

  // Chọn TK cha (VD: 111) server có thể trả nhiều quỹ -> chọn quỹ bằng chip
  const group = groups.find(g => g.key === groupKey) ?? groups[0];
  useEffect(() => {
    setGroupKey(null);
  }, [params]);

  // Báo cáo dùng chung: chỉ mở được chứng từ khi stack hiện tại có màn chi tiết
  // (stack phân hệ dùng createModuleStack đều có VoucherDetail + OrderDetail)
  const routeNames = navigation.getState().routeNames as string[];
  const canOpenVoucher =
    routeNames.includes('VoucherDetail') && routeNames.includes('OrderDetail');
  const openVoucher = useCallback(
    (e: CashBookEntry) =>
      e.voucher &&
      (navigation as unknown as NavigationProp<ParamListBase>).navigate(
        documentDetailRoute(e.voucher.code),
        { id: e.voucher.id, code: e.voucher.code },
      ),
    [navigation],
  );

  const renderItem = useCallback(
    ({
      item,
      index,
      section,
    }: {
      item: CashBookEntry;
      index: number;
      section: { data: readonly CashBookEntry[] };
    }) => (
      <CashBookEntryRow
        item={item}
        currencyCode={group?.currencyCode ?? baseCurrency}
        baseCurrency={baseCurrency}
        first={index === 0}
        last={index === section.data.length - 1}
        onPress={canOpenVoucher ? openVoucher : undefined}
      />
    ),
    [baseCurrency, canOpenVoucher, group?.currencyCode, openVoucher],
  );

  const filters = (
    <View style={styles.filters}>
      <Pressable
        style={({ pressed }) => [styles.fund, pressed && styles.fundPressed]}
        onPress={() => setPickerOpen(true)}
      >
        <View style={styles.fundIcon}>
          <Wallet size={18} color={colors.primary} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.fundLabel}>{t('reports.cashBook.fund')}</Text>
          <Text style={styles.fundValue} numberOfLines={1}>
            {account
              ? `${account.code} - ${account.name}`
              : accountsQuery.isLoading
              ? t('common.loading')
              : t('reports.cashBook.selectFund')}
          </Text>
        </View>
        <ChevronDown size={20} color={colors.textSecondary} />
      </Pressable>

      <TimeRangeSelect
        value={period}
        onChange={setPeriod}
        style={styles.timeRange}
      />
    </View>
  );

  const header = group ? (
    <View style={styles.headerBlock}>
      {groups.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.groupChips}
        >
          {groups.map(g => (
            <Chip
              key={g.key}
              label={`${g.accountCode} · ${g.currencyCode}`}
              active={g.key === group.key}
              onPress={() => setGroupKey(g.key)}
            />
          ))}
        </ScrollView>
      ) : null}
      <CashBookSummary
        opening={group.opening}
        totalReceipt={group.totalReceipt}
        totalPayment={group.totalPayment}
        closing={group.closing}
        currencyCode={baseCurrency}
        entryCount={group.entryCount}
      />
      {group.entryCount > 0 ? (
        <Text style={styles.listTitle}>
          {t('reports.cashBook.transactions')}
        </Text>
      ) : null}
    </View>
  ) : null;

  const renderBody = () => {
    if (accountsQuery.isLoading || (report.isLoading && !!params)) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      );
    }
    const error = accountsQuery.error ?? report.error;
    if (error) {
      return (
        <View style={styles.center}>
          <Text style={styles.error}>
            {(error as Error).message || t('common.loadError')}
          </Text>
          <AppButton
            title={t('common.retry')}
            variant="outline"
            onPress={() =>
              accountsQuery.error ? accountsQuery.refetch() : report.refetch()
            }
          />
        </View>
      );
    }
    if (!accounts.length) {
      return (
        <EmptyState
          icon={Wallet}
          title={t('reports.cashBook.noFund')}
          description={t('reports.cashBook.noFundDesc')}
        />
      );
    }
    return (
      <SectionList
        sections={group?.sections ?? []}
        keyExtractor={e => e.key}
        renderItem={renderItem}
        renderSectionHeader={({ section }) => (
          <View style={styles.date}>
            <Text style={styles.dateText}>{formatDate(section.title)}</Text>
          </View>
        )}
        ListHeaderComponent={header ?? undefined}
        ListEmptyComponent={
          <EmptyState
            icon={Inbox}
            title={t('reports.cashBook.empty')}
            description={t('reports.cashBook.emptyDesc')}
          />
        }
        // Tiêu đề ngày dính trên đầu khi cuộn (Android mặc định tắt)
        stickySectionHeadersEnabled
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={report.isRefetching}
            onRefresh={() => {
              report.refetch();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        initialNumToRender={12}
        windowSize={9}
      />
    );
  };

  return (
    <View style={styles.container}>
      {filters}
      {renderBody()}
      <AccountPickerSheet
        visible={pickerOpen}
        accounts={accounts}
        loading={accountsQuery.isLoading}
        selectedCode={account?.code}
        onSelect={a => {
          setAccount(a);
          setPickerOpen(false);
        }}
        onClose={() => setPickerOpen(false)}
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
    gap: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  fund: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  fundPressed: { backgroundColor: colors.divider },
  fundIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fundLabel: { fontSize: 12, color: colors.textMuted },
  fundValue: { fontSize: 15, fontWeight: '600', color: colors.text },
  timeRange: { marginHorizontal: spacing.lg },
  list: { padding: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },
  headerBlock: { gap: spacing.md },
  groupChips: { gap: spacing.sm },
  listTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: spacing.sm,
  },
  // Sticky: dùng padding (không margin) + nền để che dòng cuộn bên dưới
  date: {
    backgroundColor: colors.background,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    paddingLeft: spacing.xs,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.lg,
  },
  error: { color: colors.danger, textAlign: 'center' },
});

export default CashBookReportScreen;
