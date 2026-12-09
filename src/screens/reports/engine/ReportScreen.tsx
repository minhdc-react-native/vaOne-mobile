import { useSelectedYear } from '@/store/periodStore';
import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { StackActions } from '@react-navigation/native';
import { AppButton, EmptyState } from '@/components/common';
import { hasDocumentDetail } from '@/constants/documentTypes';
import { useOpenDocument } from '@/screens/documents/components/useOpenDocument';
import { api } from '@/services/api/client';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing } from '@/theme';
import { FileSearch, Inbox, Search, X } from '@/theme/icons';
import type { ReportScreenProps } from '@/navigation/types';
import { REPORT_DEFS } from '../definitions';
import { reportRoute } from '../reportNavigation';
import { ReportFilterBar } from './ReportFilterBar';
import { ReportRowCard } from './ReportRowCard';
import { DrillOption, RowDetailSheet } from './RowDetailSheet';
import {
  defaultRowKind,
  filterKey,
  getVoucherNo,
  getVoucherRef,
  missingRequired,
  pendingDefaults,
  searchRows,
  splitTotal,
  sumRows,
} from './reportUtils';
import type { FilterValue, FilterValues, Row } from './types';

type Props = ReportScreenProps<'Report'>;

/** Hiện ô tìm khi báo cáo nhiều dòng hơn mức này */
const SEARCH_MIN_ROWS = 8;

/**
 * Màn báo cáo dùng chung (web: features/reports/Report.tsx + useReport.tsx).
 * Thanh lọc -> thẻ tổng (dòng tổng cộng) -> danh sách dòng.
 * Tổng hợp: chạm dòng mở bảng chi tiết + báo cáo chi tiết.
 * Chi tiết: chạm dòng mở chứng từ gốc.
 */
const ReportScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { id, filter: initialFilter } = route.params;
  const def = REPORT_DEFS[id];
  const orgId = useAuthStore(s => s.selectedOrgUnit?.id ?? null);
  const openDocument = useOpenDocument();

  // Năm làm việc chung: ghi vào `timeYear` để mọi kỳ của báo cáo dùng cùng năm
  const year = useSelectedYear();
  const [filter, setFilter] = useState<FilterValues>(() => ({
    time: 'this_month',
    ...def?.defaults,
    ...initialFilter,
    timeYear: year,
  }));
  useEffect(() => {
    setFilter(f => (f.timeYear === year ? f : { ...f, timeYear: year }));
  }, [year]);
  const missing = def ? missingRequired(def.filters, filter) : undefined;
  // Ô `defaultFirst` đang trống -> lấy mục đầu tiên trước khi chạy báo cáo
  const [resolving, setResolving] = useState(
    () => !!def && pendingDefaults(def.filters, filter).length > 0,
  );
  // Vào báo cáo mà thiếu ô bắt buộc (VD tài khoản) -> mở sẵn bảng chọn
  const [openKey, setOpenKey] = useState<string | null>(
    resolving ? null : missing?.key ?? null,
  );

  useEffect(() => {
    if (!resolving || !def) {
      return;
    }
    let alive = true;
    const pending = pendingDefaults(def.filters, filter);
    Promise.all(
      pending.map(f =>
        f.source
          .fetchPage('', 0)
          .then(p => [f.key, p.data.slice(0, 1)] as const)
          .catch(() => [f.key, []] as const),
      ),
    ).then(found => {
      if (!alive) {
        return;
      }
      const picked = Object.fromEntries(found.filter(([, l]) => l.length));
      // Chỉ điền ô vẫn còn trống (người dùng có thể đã chọn trong lúc chờ)
      const merge = (cur: FilterValues) => ({
        ...cur,
        ...Object.fromEntries(
          pendingDefaults(def.filters, cur)
            .filter(f => picked[f.key])
            .map(f => [f.key, picked[f.key]]),
        ),
      });
      setFilter(merge);
      setResolving(false);
      // Không tìm được mục nào cho ô bắt buộc -> mở bảng chọn như trước
      setOpenKey(missingRequired(def.filters, merge(filter))?.key ?? null);
    });
    return () => {
      alive = false;
    };
    // Chỉ chạy 1 lần khi mở màn (bộ lọc lúc đó)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolving, def]);
  const [keyword, setKeyword] = useState('');
  const deferredKeyword = useDeferredValue(keyword);
  const [selected, setSelected] = useState<Row | null>(null);

  const query = useQuery({
    queryKey: ['report', orgId, id, filterKey(filter)],
    queryFn: async () => {
      const parameter = await def!.param(filter);
      const res = await api.post<{ data?: Row[]; parameter?: Row }>(
        `/api/app/report/${def!.endpoint}`,
        { type: 'json', parameter },
      );
      const param = { ...(parameter as Row), ...res?.parameter };
      const rows = res?.data ?? [];
      return {
        rows: def!.normalize ? def!.normalize(rows, param) : rows,
        parameter: param,
      };
    },
    enabled: !!orgId && !!def && !missing && !resolving,
  });

  const kindOf = useMemo(() => {
    const base = def?.row.kind ?? defaultRowKind;
    return (r: Row) => (r.isTotal === true && r.__computed ? 'total' : base(r));
  }, [def]);
  const { total, rows } = useMemo(() => {
    const split = splitTotal(query.data?.rows ?? [], kindOf);
    // Server không trả dòng tổng -> tự cộng (web: prepareData thêm "Tổng cộng")
    if (!split.total && split.rows.length) {
      const computed = def?.summarize
        ? def.summarize(split.rows)
        : def?.totals
          ? sumRows(split.rows, def.totals, kindOf)
          : null;
      if (computed) {
        return { rows: split.rows, total: { ...computed, __computed: true } };
      }
    }
    return split;
  }, [query.data, kindOf, def]);
  const visibleRows = useMemo(
    () =>
      searchRows(rows, deferredKeyword, kindOf, r =>
        [
          def?.row.title(r),
          def?.row.subtitle?.(r),
          def?.row.voucherNo?.(r),
          getVoucherNo(r),
        ]
          .filter(Boolean)
          .join(' '),
      ),
    [rows, deferredKeyword, kindOf, def],
  );

  useEffect(() => {
    setKeyword('');
  }, [filter]);

  const onChange = useCallback((key: string, v: FilterValue) => {
    setFilter(f => ({ ...f, [key]: v }));
  }, []);

  const drillContext = useMemo(
    () => ({ filter, parameter: query.data?.parameter ?? {} }),
    [filter, query.data?.parameter],
  );

  const drillsFor = useCallback(
    (r: Row): DrillOption[] =>
      (def?.drill ?? []).flatMap(d => {
        if (d.visible && !d.visible(r, drillContext)) {
          return [];
        }
        if ('route' in d) {
          return [
            {
              key: d.route,
              title: t(d.labelKey),
              onPress: () => {
                setSelected(null);
                navigation.dispatch(
                  StackActions.push(d.route, d.params(r, drillContext)),
                );
              },
            },
          ];
        }
        const target = reportRoute(d.report, d.filter(r, drillContext));
        return target
          ? [
            {
              key: d.report,
              title: t(`reports.titles.${d.report}`),
              onPress: () => {
                setSelected(null);
                navigation.dispatch(
                  StackActions.push(target.name, target.params),
                );
              },
            },
          ]
          : [];
      }),
    [def, drillContext, navigation, t],
  );

  const routeNames = navigation.getState().routeNames as string[];
  const canOpenVoucher = routeNames.includes('VoucherDetail');
  const voucherOf = useCallback(
    (r: Row) => {
      const ref = getVoucherRef(r);
      return ref && canOpenVoucher && hasDocumentDetail(ref.code) ? ref : null;
    },
    [canOpenVoucher],
  );

  const onPressRow = useCallback(
    (r: Row) => {
      if (def?.kind === 'detail') {
        const ref = voucherOf(r);
        if (ref) {
          openDocument(ref.code, ref.id);
          return;
        }
      }
      setSelected(r);
    },
    [def?.kind, openDocument, voucherOf],
  );

  /** Dòng có thao tác: chi tiết -> có chứng từ; tổng hợp -> có báo cáo chi tiết */
  const pressable = useCallback(
    (r: Row) =>
      def?.kind === 'detail'
        ? !!voucherOf(r) || drillsFor(r).length > 0
        : kindOf(r) !== 'total',
    [def?.kind, voucherOf, drillsFor, kindOf],
  );

  const renderItem = useCallback(
    ({ item }: { item: Row }) => (
      <ReportRowCard
        row={item}
        kind={kindOf(item)}
        layout={def!.row}
        onPress={pressable(item) ? onPressRow : undefined}
      />
    ),
    [def, kindOf, pressable, onPressRow],
  );

  if (!def) {
    return (
      <EmptyState
        icon={FileSearch}
        title={t('common.comingSoon')}
        description={t('common.comingSoonDesc')}
      />
    );
  }

  const header = (
    <View style={styles.header}>
      {total ? (
        <ReportRowCard
          row={total}
          kind="total"
          layout={def.totalRow ?? def.row}
          hero
        />
      ) : null}
      <Text style={styles.hint}>
        {t('reports.rowCount', { count: visibleRows.length })}
        {' · '}
        {t(
          def.kind === 'detail' ? 'reports.hintDetail' : 'reports.hintSummary',
        )}
      </Text>
    </View>
  );

  const renderBody = () => {
    if (resolving) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      );
    }
    if (missing) {
      return (
        <EmptyState
          icon={FileSearch}
          title={t('reports.needFilter', {
            label: t(missing.labelKey ?? '').toLowerCase(),
          })}
          description={t('reports.needFilterDesc')}
        />
      );
    }
    if (query.isLoading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      );
    }
    if (query.error) {
      return (
        <View style={styles.center}>
          <Text style={styles.error}>
            {(query.error as Error).message || t('common.loadError')}
          </Text>
          <AppButton
            title={t('common.retry')}
            variant="outline"
            onPress={() => query.refetch()}
          />
        </View>
      );
    }
    return (
      <FlatList
        data={visibleRows}
        keyExtractor={(r, i) => `${i}:${r.id ?? ''}`}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            icon={Inbox}
            title={t('reports.empty')}
            description={t('reports.emptyDesc')}
          />
        }
        ItemSeparatorComponent={Separator}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => {
              query.refetch();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        initialNumToRender={12}
        windowSize={9}
        removeClippedSubviews
      />
    );
  };

  return (
    <View style={styles.container}>
      <ReportFilterBar
        fields={def.filters}
        value={filter}
        onChange={onChange}
        missingKey={missing?.key}
        openKey={openKey}
        onOpenHandled={() => setOpenKey(null)}
      />
      {rows.length > SEARCH_MIN_ROWS ? (
        <View style={styles.search}>
          <Search size={16} color={colors.textMuted} />
          <TextInput
            value={keyword}
            onChangeText={setKeyword}
            placeholder={t('reports.searchInReport')}
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            returnKeyType="search"
            autoCorrect={false}
          />
          {keyword ? (
            <Pressable hitSlop={8} onPress={() => setKeyword('')}>
              <X size={16} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {renderBody()}
      {selected ? (
        <RowDetailSheet
          row={selected}
          layout={def.row}
          drills={drillsFor(selected)}
          onOpenVoucher={
            voucherOf(selected)
              ? () => {
                const ref = voucherOf(selected)!;
                setSelected(null);
                openDocument(ref.code, ref.id);
              }
              : undefined
          }
          onClose={() => setSelected(null)}
        />
      ) : null}
    </View>
  );
};

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { gap: spacing.sm, marginBottom: spacing.sm },
  hint: { fontSize: 12, color: colors.textMuted, marginTop: spacing.xs },
  list: { padding: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },
  separator: { height: spacing.sm },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.sm,
    fontSize: 14,
    color: colors.text,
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

export default ReportScreen;
