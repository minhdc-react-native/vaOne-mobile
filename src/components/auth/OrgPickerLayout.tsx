import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { appAlert } from '@/components/common/appAlert';
import {
  ChevronLeft,
  ChevronRight,
  IconType,
  LogOut,
  RefreshCw,
  Search,
} from '@/theme/icons';
import { AppButton } from '@/components/common';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing } from '@/theme';

export interface PickerItem {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  /** Chuỗi dùng để tìm kiếm (đã gộp các trường) */
  searchText: string;
}

interface Props {
  title: string;
  subtitle: string;
  countLabel?: string;
  searchPlaceholder: string;
  emptyText?: string;
  icon: IconType;
  items: PickerItem[];
  activeId?: string | null;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onSelect: (id: string) => Promise<void> | void;
  onBack?: () => void;
}

/** Khung chung cho màn Chọn công ty / Chọn đơn vị cơ sở (giống web) */
export const OrgPickerLayout: React.FC<Props> = ({
  title,
  subtitle,
  countLabel,
  searchPlaceholder,
  emptyText,
  icon: Icon,
  items,
  activeId,
  isLoading,
  isError,
  onRetry,
  onSelect,
  onBack,
}) => {
  const { t } = useTranslation();
  const user = useAuthStore(s => s.user);
  const [keyword, setKeyword] = useState('');
  const [pendingId, setPendingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = keyword.trim().toLowerCase();
    return term ? items.filter(i => i.searchText.includes(term)) : items;
  }, [items, keyword]);

  const handleSelect = useCallback(
    async (id: string) => {
      if (pendingId) {
        return;
      }
      setPendingId(id);
      try {
        await onSelect(id);
      } finally {
        setPendingId(null);
      }
    },
    [onSelect, pendingId],
  );

  const onLogout = () =>
    appAlert.alert(t('common.logout'), t('common.logoutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.ok'),
        style: 'destructive',
        onPress: () => authService.logout(),
      },
    ]);

  const renderItem: ListRenderItem<PickerItem> = ({ item }) => {
    const active = item.id === activeId;
    return (
      <Pressable
        onPress={() => handleSelect(item.id)}
        disabled={!!pendingId}
        style={({ pressed }) => [
          styles.item,
          active && styles.itemActive,
          pressed && styles.itemPressed,
        ]}
      >
        <View style={[styles.itemIcon, active && styles.itemIconActive]}>
          <Icon size={20} color={active ? '#fff' : colors.primary} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.itemTitle} numberOfLines={2}>
            {item.title}
          </Text>
          {item.subtitle ? (
            <Text style={styles.itemSub} numberOfLines={1}>
              {item.subtitle}
            </Text>
          ) : null}
          {item.meta ? (
            <Text style={styles.itemMeta} numberOfLines={1}>
              {item.meta}
            </Text>
          ) : null}
        </View>
        {pendingId === item.id ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <ChevronRight size={18} color={colors.textMuted} />
        )}
      </Pressable>
    );
  };

  const renderEmpty = () => {
    if (isLoading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.centerText}>{t('common.loading')}</Text>
        </View>
      );
    }
    if (isError) {
      return (
        <View style={styles.center}>
          <Text style={[styles.centerText, styles.errorText]}>
            {t('common.loadError')}
          </Text>
          <AppButton
            title={t('common.retry')}
            variant="outline"
            onPress={() => onRetry()}
            style={styles.retry}
          />
        </View>
      );
    }
    return (
      <View style={styles.center}>
        <Text style={styles.centerText}>
          {keyword ? t('common.searchNoResult') : emptyText}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        {onBack ? (
          <Pressable onPress={onBack} hitSlop={10} style={styles.topBtn}>
            <ChevronLeft size={22} color={colors.text} />
          </Pressable>
        ) : null}
        <View style={styles.flex}>
          <Text style={styles.userName} numberOfLines={1}>
            {user?.name || user?.userName}
          </Text>
          {user?.email ? (
            <Text style={styles.userEmail} numberOfLines={1}>
              {user.email}
            </Text>
          ) : null}
        </View>
        <Pressable onPress={onLogout} hitSlop={10} style={styles.logout}>
          <LogOut size={18} color={colors.danger} />
          <Text style={styles.logoutText}>{t('common.logout')}</Text>
        </Pressable>
      </View>

      <View style={styles.head}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{title}</Text>
          {countLabel && !isLoading ? (
            <Text style={styles.badge}>{countLabel}</Text>
          ) : null}
          <View style={styles.flex} />
          <Pressable onPress={() => onRetry()} hitSlop={10}>
            <RefreshCw size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.search}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={keyword}
            onChangeText={setKeyword}
            placeholder={searchPlaceholder}
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            autoCorrect={false}
            autoCapitalize="none"
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={i => i.id}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={12}
        windowSize={7}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  topBtn: { marginRight: spacing.xs },
  userName: { fontSize: 15, fontWeight: '600', color: colors.text },
  userEmail: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  logout: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  logoutText: { color: colors.danger, fontSize: 14, fontWeight: '600' },
  head: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  badge: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 44,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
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
  list: { padding: spacing.lg, gap: spacing.sm, flexGrow: 1 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemActive: { borderColor: colors.primary },
  itemPressed: { backgroundColor: colors.divider },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemIconActive: { backgroundColor: colors.primary },
  itemTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  itemSub: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  itemMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.md,
  },
  centerText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  errorText: { color: colors.danger },
  retry: { minWidth: 140 },
});
