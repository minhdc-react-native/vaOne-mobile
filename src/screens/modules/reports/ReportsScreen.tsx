import React, { useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { appAlert } from '@/components/common/appAlert';
import {
  NavigationProp,
  ParamListBase,
  useNavigation,
} from '@react-navigation/native';
import { Chip, EmptyState } from '@/components/common';
import { REPORT_GROUPS } from '@/screens/reports/catalog';
import { reportKind, reportRoute } from '@/screens/reports/reportNavigation';
import { useReportStore } from '@/store/reportStore';
import { colors, radius, spacing } from '@/theme';
import {
  BookOpenText,
  ChartPie,
  ChevronRight,
  Search,
  Star,
  X,
} from '@/theme/icons';
import { removeDiacritics } from '@/utils/accountTree';

interface Section {
  key: string;
  title: string;
  data: string[];
}

const fold = (s: string) => removeDiacritics(s).toLowerCase();

/**
 * Phân hệ Báo cáo (web: app/pages/app/reports.tsx):
 * tìm kiếm + chip nhóm (Tất cả / Yêu thích / nhóm của web) + danh sách theo nhóm con.
 * Mỗi báo cáo gắn nhãn Tổng hợp / Chi tiết; báo cáo tổng hợp mở tiếp được báo cáo chi tiết.
 */
const ReportsScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const favorites = useReportStore(s => s.favorites);
  const toggleFavorite = useReportStore(s => s.toggleFavorite);
  const [group, setGroup] = useState<string>(() =>
    favorites.length ? 'favorite' : 'all',
  );
  const [keyword, setKeyword] = useState('');
  const deferredKeyword = useDeferredValue(keyword);

  const title = useCallback((id: string) => t(`reports.titles.${id}`), [t]);

  const sections = useMemo<Section[]>(() => {
    const words = fold(deferredKeyword).split(/\s+/).filter(Boolean);
    // Tìm kiếm: trên toàn bộ báo cáo, bỏ dấu, khớp mọi từ (giống web)
    if (words.length) {
      const seen = new Set<string>();
      const data = REPORT_GROUPS.flatMap(g =>
        g.subGroups.flatMap(s => s.reports),
      ).filter(id => {
        if (seen.has(id)) {
          return false;
        }
        seen.add(id);
        const text = fold(`${title(id)} ${id}`);
        return words.every(w => text.includes(w));
      });
      return data.length
        ? [{ key: 'search', title: t('reports.hub.searchResults'), data }]
        : [];
    }
    if (group === 'favorite') {
      return favorites.length
        ? [
            {
              key: 'favorite',
              title: t('reports.hub.favorites'),
              data: favorites,
            },
          ]
        : [];
    }
    return REPORT_GROUPS.filter(g => group === 'all' || g.id === group).flatMap(
      g =>
        g.subGroups.map(s => ({
          key: `${g.id}:${s.id}`,
          title:
            g.subGroups.length > 1 || group === 'all'
              ? `${t(`reports.groups.${g.id}`)} · ${t(
                  `reports.subGroups.${s.id}`,
                )}`
              : t(`reports.subGroups.${s.id}`),
          data: s.reports,
        })),
    );
  }, [deferredKeyword, group, favorites, t, title]);

  const open = useCallback(
    (id: string) => {
      const target = reportRoute(id);
      if (target) {
        navigation.navigate(target.name, target.params);
      } else {
        appAlert.info(title(id), t('common.comingSoonDesc'));
      }
    },
    [navigation, t, title],
  );

  const renderItem = useCallback(
    ({
      item,
      index,
      section,
    }: {
      item: string;
      index: number;
      section: Section;
    }) => {
      const available = !!reportRoute(item);
      const summary = reportKind(item) === 'summary';
      const fav = favorites.includes(item);
      const Icon = summary ? ChartPie : BookOpenText;
      return (
        <Pressable
          onPress={() => open(item)}
          style={({ pressed }) => [
            styles.row,
            index === 0 && styles.rowFirst,
            index === section.data.length - 1 && styles.rowLast,
            index > 0 && styles.rowBorder,
            pressed && styles.pressed,
          ]}
        >
          <View
            style={[
              styles.icon,
              {
                backgroundColor: summary
                  ? colors.infoLight
                  : colors.primaryLight,
              },
              !available && styles.iconOff,
            ]}
          >
            <Icon
              size={18}
              color={
                !available
                  ? colors.textMuted
                  : summary
                  ? colors.info
                  : colors.primary
              }
            />
          </View>
          <View style={styles.flex}>
            <Text
              style={[styles.title, !available && styles.titleOff]}
              numberOfLines={2}
            >
              {title(item)}
            </Text>
            <Text
              style={[
                styles.badge,
                summary ? styles.badgeSummary : styles.badgeDetail,
                !available && styles.badgeOff,
              ]}
            >
              {available
                ? t(summary ? 'reports.kindSummary' : 'reports.kindDetail')
                : t('common.comingSoon')}
            </Text>
          </View>
          <Pressable
            hitSlop={10}
            onPress={() => toggleFavorite(item)}
            accessibilityLabel={t('reports.hub.favorite')}
          >
            <Star
              size={20}
              color={fav ? colors.warning : colors.textMuted}
              fill={fav ? colors.warning : 'transparent'}
            />
          </Pressable>
          <ChevronRight size={18} color={colors.textMuted} />
        </Pressable>
      );
    },
    [favorites, open, t, title, toggleFavorite],
  );

  const chips = [
    { id: 'all', label: t('reports.hub.all') },
    { id: 'favorite', label: `★ ${t('reports.hub.favorites')}` },
    ...REPORT_GROUPS.map(g => ({
      id: g.id,
      label: t(`reports.groups.${g.id}`),
    })),
  ];

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <View style={styles.search}>
          <Search size={16} color={colors.textMuted} />
          <TextInput
            value={keyword}
            onChangeText={setKeyword}
            placeholder={t('reports.hub.searchPlaceholder')}
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            autoCorrect={false}
            returnKeyType="search"
          />
          {keyword ? (
            <Pressable hitSlop={8} onPress={() => setKeyword('')}>
              <X size={16} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
        {keyword ? null : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            {chips.map(c => (
              <Chip
                key={c.id}
                label={c.label}
                active={group === c.id}
                onPress={() => setGroup(c.id)}
              />
            ))}
          </ScrollView>
        )}
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(id, i) => `${id}:${i}`}
        renderItem={renderItem}
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionTitle}>{section.title}</Text>
        )}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <Text style={styles.hint}>{t('reports.hub.hint')}</Text>
        }
        ListEmptyComponent={
          <EmptyState
            icon={group === 'favorite' && !keyword ? Star : Search}
            title={
              group === 'favorite' && !keyword
                ? t('reports.hub.noFavorites')
                : t('common.searchNoResult')
            }
            description={
              group === 'favorite' && !keyword
                ? t('reports.hub.noFavoritesDesc')
                : undefined
            }
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  top: {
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
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.sm,
    fontSize: 15,
    color: colors.text,
  },
  chips: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  list: { padding: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },
  hint: { fontSize: 12, color: colors.textMuted, marginBottom: spacing.xs },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
  },
  rowFirst: { borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md },
  rowLast: {
    borderBottomLeftRadius: radius.md,
    borderBottomRightRadius: radius.md,
  },
  rowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  pressed: { backgroundColor: colors.divider },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconOff: { backgroundColor: colors.background },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  titleOff: { color: colors.textMuted },
  badge: {
    alignSelf: 'flex-start',
    marginTop: 4,
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  badgeSummary: { color: colors.info, backgroundColor: colors.infoLight },
  badgeDetail: {
    color: colors.primaryDark,
    backgroundColor: colors.primaryLight,
  },
  badgeOff: { color: colors.textMuted, backgroundColor: colors.background },
});

export default ReportsScreen;
