import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  SectionList,
  SectionListData,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AppButton,
  closeOpenSwipeRow,
  EmptyState,
  TimeRangeSelect,
} from '@/components/common';
import { colors, radius, spacing } from '@/theme';
import { Inbox, Search } from '@/theme/icons';
import type { TimeRangeKey } from '@/utils/timeRange';
import { formatDate } from '@/utils/format';
import { DateSection, groupByDate } from '@/utils/groupByDate';

/** Debounce đơn giản cho ô tìm kiếm (không cần thư viện) */
export const useDebounced = <T,>(value: T, ms = 400) => {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
};

interface Props<T> {
  items: T[];
  total: number;
  keyExtractor: (item: T) => string;
  renderItem: (info: { item: T }) => React.ReactElement | null;
  /** Ngày chứng từ của dòng: gom nhóm theo ngày, tiêu đề ngày dính trên đầu khi cuộn */
  getDate: (item: T) => string | null | undefined;
  keyword: string;
  onKeywordChange: (v: string) => void;
  period: TimeRangeKey;
  onPeriodChange: (v: TimeRangeKey) => void;
  /** Bộ lọc thêm (VD: trạng thái ghi sổ) hiển thị cạnh tổng số */
  extraFilters?: React.ReactNode;
  /** Hiện gợi ý "vuốt sang trái để xem thao tác" */
  swipeHint?: boolean;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isRefetching: boolean;
  refetch: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
}

/**
 * Khung danh sách chứng từ dùng chung: ô tìm + combo thời gian + bộ lọc thêm
 * + SectionList nhóm theo ngày (tiêu đề ngày sticky) tải thêm khi cuộn
 * + trạng thái tải / lỗi / trống.
 */
export function DocumentListView<T>(p: Props<T>) {
  const { t } = useTranslation();
  const { items, getDate } = p;
  const sections = useMemo(() => groupByDate(items, getDate), [items, getDate]);
  const renderSectionHeader = useCallback(
    ({ section }: { section: SectionListData<T, DateSection<T>> }) => (
      <View style={styles.dateHeader}>
        <Text style={styles.dateHeaderText}>{formatDate(section.key)}</Text>
      </View>
    ),
    [],
  );

  const renderEmpty = () => {
    if (p.isLoading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      );
    }
    if (p.isError) {
      return (
        <View style={styles.center}>
          <Text style={styles.error}>
            {(p.error as Error)?.message || t('common.loadError')}
          </Text>
          <AppButton
            title={t('common.retry')}
            variant="outline"
            onPress={() => p.refetch()}
          />
        </View>
      );
    }
    return (
      <EmptyState
        icon={Inbox}
        title={t('documents.list.empty')}
        description={t('documents.list.emptyDesc')}
      />
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.filters}>
        <View style={styles.search}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={p.keyword}
            onChangeText={p.onKeywordChange}
            placeholder={t('documents.list.searchPlaceholder')}
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
        <TimeRangeSelect
          value={p.period}
          onChange={p.onPeriodChange}
          allowAll
          style={styles.timeRange}
        />
        <View style={styles.row}>
          {p.extraFilters}
          {!p.extraFilters && p.swipeHint ? (
            <Text style={styles.hint}>{t('documents.list.swipeHint')}</Text>
          ) : null}
          <View style={styles.flex} />
          {!p.isLoading && !p.isError ? (
            <Text style={styles.total}>
              {t('documents.list.total', { count: p.total })}
            </Text>
          ) : null}
        </View>
        {p.extraFilters && p.swipeHint ? (
          <Text style={styles.hint}>{t('documents.list.swipeHint')}</Text>
        ) : null}
      </View>

      <SectionList
        sections={sections}
        keyExtractor={p.keyExtractor}
        renderItem={p.renderItem}
        renderSectionHeader={renderSectionHeader}
        stickySectionHeadersEnabled
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.list}
        onEndReached={() =>
          p.hasNextPage && !p.isFetchingNextPage && p.fetchNextPage()
        }
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          // Giữ chiều cao footer cố định khi còn trang: spinner hiện/ẩn không
          // làm co giãn nội dung (gây nháy lúc nảy ở đáy danh sách)
          p.hasNextPage || p.isFetchingNextPage ? (
            <View style={styles.more}>
              {p.isFetchingNextPage ? (
                <ActivityIndicator color={colors.primary} />
              ) : null}
            </View>
          ) : undefined
        }
        refreshControl={
          <RefreshControl
            refreshing={p.isRefetching && !p.isFetchingNextPage}
            onRefresh={() => p.refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        keyboardDismissMode="on-drag"
        onScrollBeginDrag={closeOpenSwipeRow}
        initialNumToRender={10}
        // windowSize ≥ 15: với 9, khi nảy ở cuối danh sách SectionList liên tục
        // gỡ / dựng lại các dòng ngoài cửa sổ (dòng có SwipeableRow, sticky
        // header tính lại vị trí) → nháy. Cùng lý do: không bật
        // removeClippedSubviews (iOS + sticky header).
        windowSize={15}
      />
    </View>
  );
}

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
  timeRange: { marginHorizontal: spacing.lg },
  row: {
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
  dateHeader: {
    backgroundColor: colors.background,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs + 2,
    paddingLeft: spacing.xs,
  },
  dateHeaderText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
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
  more: { height: 56, alignItems: 'center', justifyContent: 'center' },
});
