import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Inbox, Search } from '@/theme/icons';
import {
  AppButton,
  Chip,
  closeOpenSwipeRow,
  EmptyState,
  useSwipeActions,
} from '@/components/common';
import { colors, radius, spacing } from '@/theme';
import type { CategoryScreenProps } from '@/navigation/types';
import { useDebounced } from '@/screens/documents/components/DocumentListView';
import { useCategoryPage, useCategoryTree } from '@/services/categoryService';
import type {
  CategoryConfig,
  CategoryItem,
  CategoryStatusFilter,
} from '@/types/category';
import {
  CategoryTreeRow,
  filterCategoryRows,
  flattenCategoryTree,
} from '@/utils/categoryTree';
import { CategoryRow } from './components/CategoryRow';
import { subtitleKeyOf, titleKeyOf } from './categoryConfigs';
import { useCategoryDelete } from './useCategoryDelete';

type Props = CategoryScreenProps<'CategoryList'> & { config: CategoryConfig };

const STATUS_FILTERS: CategoryStatusFilter[] = ['all', 'active', 'inactive'];

/**
 * Danh sách danh mục dùng chung (web: features/categories/<tên>/<tên>Page.tsx).
 * - tree: tải cả cây 1 lần, thụt lề theo cấp, tìm / lọc tại máy (tức thì)
 * - page: tìm trên server (quickSearch), lọc trạng thái, tải thêm khi cuộn
 * Chạm: xem chi tiết. Vuốt trái: Xem / Xóa (Xóa nếu có quyền).
 */
const CategoryListScreen: React.FC<Props> = ({ navigation, config }) => {
  const { t } = useTranslation();
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<CategoryStatusFilter>('all');
  const isTree = config.kind === 'tree';
  const debounced = useDebounced(keyword.trim());

  const tree = useCategoryTree(config, isTree);
  const page = useCategoryPage(config, { keyword: debounced, status }, !isTree);
  const query = isTree ? tree : page;
  const { canDelete, confirmDelete, deletingId } = useCategoryDelete(config);

  const searchKeys = useMemo(
    () => [titleKeyOf(config), subtitleKeyOf(config)],
    [config],
  );
  const allTreeRows = useMemo(
    () => flattenCategoryTree(tree.data),
    [tree.data],
  );
  const rows: CategoryTreeRow[] = useMemo(() => {
    if (isTree) {
      return filterCategoryRows(allTreeRows, keyword, status, searchKeys);
    }
    return (page.data?.pages ?? []).flatMap(p =>
      (p.data ?? []).map(item => ({ item, level: 0, hasChildren: false })),
    );
  }, [allTreeRows, isTree, keyword, page.data, searchKeys, status]);

  const total = isTree ? rows.length : page.data?.pages[0]?.total ?? 0;
  // Đang tìm thì bỏ thụt lề cho dễ đọc
  const indent = isTree && !keyword.trim();

  const openDetail = useCallback(
    (item: CategoryItem) =>
      navigation.navigate('CategoryDetail', {
        category: config.id,
        id: item.id,
        title: item[titleKeyOf(config)] as string | undefined,
      }),
    [config, navigation],
  );

  const deleteItem = useCallback(
    (item: CategoryItem) => confirmDelete(item),
    [confirmDelete],
  );
  const actions = useSwipeActions({
    view: openDetail,
    remove: canDelete ? deleteItem : undefined,
  });

  const renderItem: ListRenderItem<CategoryTreeRow> = useCallback(
    ({ item: row }) => (
      <CategoryRow
        config={config}
        item={row.item}
        level={indent ? row.level : 0}
        hasChildren={row.hasChildren}
        deleting={deletingId === row.item.id}
        onPress={openDetail}
        actions={actions}
      />
    ),
    [actions, config, deletingId, indent, openDetail],
  );

  const renderEmpty = () => {
    if (query.isLoading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      );
    }
    if (query.isError) {
      return (
        <View style={styles.center}>
          <Text style={styles.error}>
            {(query.error as Error)?.message || t('common.loadError')}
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
      <EmptyState
        icon={Inbox}
        title={t('categories.empty')}
        description={t('categories.emptyDesc')}
      />
    );
  };

  const onEndReached = () => {
    if (!isTree && page.hasNextPage && !page.isFetchingNextPage) {
      page.fetchNextPage();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.filters}>
        <View style={styles.search}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={keyword}
            onChangeText={setKeyword}
            placeholder={t('categories.searchPlaceholder')}
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
        <View style={styles.statusRow}>
          {STATUS_FILTERS.map(s => (
            <Chip
              key={s}
              label={t(`categories.status.${s}`)}
              active={status === s}
              onPress={() => setStatus(s)}
            />
          ))}
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.hint}>{t('categories.swipeHint')}</Text>
          <View style={styles.flex} />
          {!query.isLoading && !query.isError ? (
            <Text style={styles.total}>
              {t('categories.total', { count: total })}
            </Text>
          ) : null}
        </View>
      </View>

      <FlatList
        data={rows}
        keyExtractor={r => r.item.id}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          page.isFetchingNextPage ? (
            <ActivityIndicator style={styles.more} color={colors.primary} />
          ) : undefined
        }
        contentContainerStyle={styles.list}
        refreshing={query.isRefetching && !page.isFetchingNextPage}
        onRefresh={() => {
          query.refetch();
        }}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.4}
        keyboardDismissMode="on-drag"
        onScrollBeginDrag={closeOpenSwipeRow}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={20}
        windowSize={11}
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
    gap: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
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
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  total: { fontSize: 12, color: colors.textSecondary },
  hint: {
    paddingHorizontal: spacing.lg,
    fontSize: 12,
    color: colors.textMuted,
  },
  list: { flexGrow: 1, paddingBottom: spacing.xxl },
  more: { paddingVertical: spacing.lg },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.lg,
  },
  error: { color: colors.danger, textAlign: 'center' },
});

export default CategoryListScreen;
