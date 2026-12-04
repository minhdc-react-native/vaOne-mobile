import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton, EmptyState, TimeRangeSelect } from '@/components/common';
import { colors, radius, spacing } from '@/theme';
import { Inbox, Search } from '@/theme/icons';
import type { TimeRangeKey } from '@/utils/timeRange';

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
  renderItem: ListRenderItem<T>;
  keyword: string;
  onKeywordChange: (v: string) => void;
  period: TimeRangeKey;
  onPeriodChange: (v: TimeRangeKey) => void;
  /** Bộ lọc thêm (VD: trạng thái ghi sổ) hiển thị cạnh tổng số */
  extraFilters?: React.ReactNode;
  /** Hiện gợi ý "nhấn giữ để xem thao tác" */
  longPressHint?: boolean;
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
 * + FlatList tải thêm khi cuộn + trạng thái tải / lỗi / trống.
 */
export function DocumentListView<T>(p: Props<T>) {
  const { t } = useTranslation();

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
          <View style={styles.flex} />
          {!p.isLoading && !p.isError ? (
            <Text style={styles.total}>
              {t('documents.list.total', { count: p.total })}
            </Text>
          ) : null}
        </View>
        {p.longPressHint ? (
          <Text style={styles.hint}>{t('documents.list.longPressHint')}</Text>
        ) : null}
      </View>

      <FlatList
        data={p.items}
        keyExtractor={p.keyExtractor}
        renderItem={p.renderItem}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.list}
        onEndReached={() =>
          p.hasNextPage && !p.isFetchingNextPage && p.fetchNextPage()
        }
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          p.isFetchingNextPage ? (
            <ActivityIndicator color={colors.primary} style={styles.more} />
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
        initialNumToRender={10}
        windowSize={9}
        removeClippedSubviews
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
