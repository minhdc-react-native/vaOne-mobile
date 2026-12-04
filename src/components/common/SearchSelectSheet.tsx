import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing } from '@/theme';
import { Check, Search } from '@/theme/icons';
import { AppButton } from './AppButton';
import { BottomSheet } from './BottomSheet';

export interface SelectItem {
  id: string;
  code: string;
  name: string;
}

interface Props {
  visible: boolean;
  title: string;
  /** Khóa cache react-query, VD 'warehouse' (tự thêm orgUnitId + từ khóa) */
  queryKey: string;
  /** Lấy 1 trang theo từ khóa (server tìm — danh mục có thể hàng nghìn bản ghi) */
  fetchPage: (
    search: string,
    start: number,
  ) => Promise<{ total: number; data: SelectItem[] }>;
  multiple?: boolean;
  selected: SelectItem[];
  /** Chọn 1: gọi ngay khi chạm; chọn nhiều: gọi khi bấm "Xong" */
  onDone: (items: SelectItem[]) => void;
  onClose: () => void;
}

/**
 * Bảng chọn danh mục có tìm kiếm (thay combobox / multiselect của web):
 * gõ để tìm trên server, cuộn để tải thêm, chọn 1 hoặc nhiều.
 */
export const SearchSelectSheet: React.FC<Props> = ({
  visible,
  title,
  queryKey,
  fetchPage,
  multiple,
  selected,
  onDone,
  onClose,
}) => {
  const { t } = useTranslation();
  const orgId = useAuthStore(s => s.selectedOrgUnit?.id ?? null);
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<SelectItem[]>(selected);

  // Mở lại -> lấy lựa chọn hiện tại của form
  useEffect(() => {
    if (visible) {
      setPicked(selected);
    }
  }, [visible, selected]);

  useEffect(() => {
    const id = setTimeout(() => setSearch(keyword.trim()), 300);
    return () => clearTimeout(id);
  }, [keyword]);

  const query = useInfiniteQuery({
    queryKey: ['lookup', queryKey, orgId, search],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchPage(search, pageParam),
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + (p.data?.length ?? 0), 0);
      return (last.data?.length ?? 0) > 0 && loaded < last.total
        ? loaded
        : undefined;
    },
    enabled: visible && !!orgId,
    staleTime: 5 * 60 * 1000,
  });
  const items = useMemo(
    () => query.data?.pages.flatMap(p => p.data ?? []) ?? [],
    [query.data],
  );
  const pickedIds = useMemo(() => new Set(picked.map(p => p.id)), [picked]);

  const toggle = (item: SelectItem) => {
    if (!multiple) {
      onDone([item]);
      return;
    }
    setPicked(prev =>
      prev.some(p => p.id === item.id)
        ? prev.filter(p => p.id !== item.id)
        : [...prev, item],
    );
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      maxHeight="85%"
    >
      <View style={styles.search}>
        <Search size={18} color={colors.textMuted} />
        <TextInput
          value={keyword}
          onChangeText={setKeyword}
          placeholder={t('picker.searchPlaceholder')}
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>

      <FlatList
        style={styles.list}
        data={items}
        keyExtractor={i => i.id}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => {
          const active = pickedIds.has(item.id);
          return (
            <Pressable
              onPress={() => toggle(item)}
              style={({ pressed }) => [
                styles.row,
                index > 0 && styles.divider,
                pressed && styles.pressed,
              ]}
              accessibilityRole={multiple ? 'checkbox' : 'button'}
              accessibilityState={{ checked: active }}
            >
              {multiple ? (
                <View style={[styles.box, active && styles.boxOn]}>
                  {active ? (
                    <Check size={14} color={colors.textOnPrimary} />
                  ) : null}
                </View>
              ) : null}
              <View style={styles.flex}>
                <Text style={[styles.code, active && styles.active]}>
                  {item.code}
                </Text>
                <Text style={styles.name} numberOfLines={2}>
                  {item.name}
                </Text>
              </View>
              {!multiple && active ? (
                <Check size={20} color={colors.primary} />
              ) : null}
            </Pressable>
          );
        }}
        onEndReached={() =>
          query.hasNextPage &&
          !query.isFetchingNextPage &&
          query.fetchNextPage()
        }
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          query.isLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loading} />
          ) : (
            <Text style={styles.empty}>
              {query.isError
                ? (query.error as Error)?.message || t('common.loadError')
                : t('common.searchNoResult')}
            </Text>
          )
        }
        ListFooterComponent={
          query.isFetchingNextPage ? (
            <ActivityIndicator color={colors.primary} style={styles.loading} />
          ) : undefined
        }
      />

      {multiple ? (
        <View style={styles.footer}>
          <AppButton
            title={t('picker.clear')}
            variant="outline"
            onPress={() => setPicked([])}
            style={styles.flex}
            disabled={!picked.length}
          />
          <AppButton
            title={t('picker.done', { count: picked.length })}
            onPress={() => onDone(picked)}
            style={styles.flex}
          />
        </View>
      ) : null}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 42,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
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
  list: { flexGrow: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md - 2,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  pressed: { backgroundColor: colors.divider },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  code: { fontSize: 15, fontWeight: '600', color: colors.text },
  active: { color: colors.primaryDark },
  name: { fontSize: 13, color: colors.textSecondary },
  loading: { marginVertical: spacing.xl },
  empty: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
