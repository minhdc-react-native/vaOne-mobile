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
  closeOpenSwipeRow,
  EmptyState,
  useSwipeActions,
} from '@/components/common';
import { useAccountTree } from '@/services/accountService';
import { colors, radius, spacing } from '@/theme';
import type { CategoryScreenProps } from '@/navigation/types';
import {
  AccountRow as Row,
  AccountStatusFilter,
  filterAccountRows,
  flattenAccountTree,
} from '@/utils/accountTree';
import { Chip } from '@/components/common';
import { AccountRow } from './components/AccountRow';
import { useAccountActions } from './hooks/useAccountActions';

type Props = CategoryScreenProps<'AccountList'>;

const STATUS_FILTERS: AccountStatusFilter[] = ['all', 'active', 'inactive'];

/** Danh mục Hệ thống tài khoản (web: features/categories/account/accountPage) */
const AccountListScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<AccountStatusFilter>('all');
  const { data, isLoading, isError, error, refetch, isRefetching } =
    useAccountTree();
  const { canEdit, canDelete, confirmDelete, deletingId } = useAccountActions();

  const allRows = useMemo(() => flattenAccountTree(data), [data]);
  // Lọc tại máy: cây đã tải đủ nên tìm tức thì, không gọi server mỗi lần gõ
  const rows = useMemo(
    () => filterAccountRows(allRows, keyword, status),
    [allRows, keyword, status],
  );
  const searching = keyword.trim().length > 0;

  const openDetail = useCallback(
    (row: Row) =>
      navigation.navigate('AccountDetail', {
        id: row.account.id,
        code: row.account.code,
      }),
    [navigation],
  );

  const editRow = useCallback(
    (row: Row) => navigation.navigate('AccountEdit', { id: row.account.id }),
    [navigation],
  );
  const deleteRow = useCallback(
    (row: Row) => confirmDelete(row.account),
    [confirmDelete],
  );
  /** Vuốt dòng sang trái: Xem / Sửa / Xóa (chỉ hiện thao tác được cấp quyền) */
  const actions = useSwipeActions({
    view: openDetail,
    edit: canEdit ? editRow : undefined,
    remove: canDelete ? deleteRow : undefined,
  });

  const renderItem: ListRenderItem<Row> = useCallback(
    ({ item }) => (
      <AccountRow
        row={item}
        indent={!searching}
        deleting={deletingId === item.account.id}
        onPress={openDetail}
        actions={actions}
      />
    ),
    [actions, deletingId, openDetail, searching],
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
        title={t('account.empty')}
        description={t('account.emptyDesc')}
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
            placeholder={t('account.searchPlaceholder')}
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
              label={t(`account.status.${s}`)}
              active={status === s}
              onPress={() => setStatus(s)}
            />
          ))}
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.hint}>{t('account.swipeHint')}</Text>
          <View style={styles.flex} />
          {!isLoading && !isError ? (
            <Text style={styles.total}>
              {t('account.total', { count: rows.length })}
            </Text>
          ) : null}
        </View>
      </View>

      <FlatList
        data={rows}
        keyExtractor={r => r.account.id}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.list}
        refreshing={isRefetching}
        onRefresh={() => {
          refetch();
        }}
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.lg,
  },
  error: { color: colors.danger, textAlign: 'center' },
});

export default AccountListScreen;
