import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Trash2 } from '@/theme/icons';
import {
  AppButton,
  Card,
  ImageGallery,
  SectionHeader,
} from '@/components/common';
import { parseFileIds } from '@/utils/fileIds';
import { colors, radius, spacing } from '@/theme';
import type { CategoryScreenProps } from '@/navigation/types';
import { useCategoryDetail, useCategoryTree } from '@/services/categoryService';
import type { CategoryConfig, CategoryField } from '@/types/category';
import { flattenCategoryTree } from '@/utils/categoryTree';
import { AUDIT_FIELDS, subtitleKeyOf, titleKeyOf } from './categoryConfigs';
import { fieldLabelKey, useCategoryFormat } from './useCategoryFormat';
import { useCategoryDelete } from './useCategoryDelete';

type Props = CategoryScreenProps<'CategoryDetail'> & { config: CategoryConfig };

const InfoRow: React.FC<{ label: string; value?: string }> = ({
  label,
  value,
}) =>
  value ? (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  ) : null;

/** Xem 1 bản ghi danh mục (chỉ đọc) + nút Xóa ở cuối màn */
const CategoryDetailScreen: React.FC<Props> = ({
  navigation,
  route,
  config,
}) => {
  const { t } = useTranslation();
  const { id } = route.params;
  const format = useCategoryFormat();
  const { data, isLoading, isError, error, refetch, isRefetching } =
    useCategoryDetail(config, id);
  const { canDelete, confirmDelete, isDeleting } = useCategoryDelete(config);

  // Danh mục cây: lấy cha / số con từ cây (thường đã có trong cache của màn danh sách)
  const tree = useCategoryTree(config, config.kind === 'tree');
  const node = useMemo(
    () => flattenCategoryTree(tree.data).find(r => r.item.id === id),
    [id, tree.data],
  );

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (isError || !data) {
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

  const item = data;
  const title = item[titleKeyOf(config)];
  const subtitle = item[subtitleKeyOf(config)];
  const active = item.isActive !== false;
  const renderRows = (fields: CategoryField[]) =>
    fields.map(f => (
      <InfoRow
        key={f.key}
        label={t(fieldLabelKey(f))}
        value={format(f, item)}
      />
    ));
  const audit = AUDIT_FIELDS.some(f => format(f, item));
  const parent = node?.parent;
  const imageIds = config.images ? parseFileIds(item[config.images]) : [];
  const childCount = node?.item.children?.length ?? 0;

  return (
    <ScrollView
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
    >
      <Card style={styles.hero}>
        <Text style={styles.heroTitle}>
          {title == null ? '' : String(title)}
        </Text>
        {subtitle ? (
          <Text style={styles.heroSubtitle}>{String(subtitle)}</Text>
        ) : null}
        <View style={styles.badges}>
          <Text
            style={[
              styles.badge,
              active ? styles.badgeActive : styles.badgeInactive,
            ]}
          >
            {t(
              active
                ? 'categories.status.active'
                : 'categories.status.inactive',
            )}
          </Text>
          {childCount ? (
            <Text style={[styles.badge, styles.badgeInfo]}>
              {t('categories.childCount', { count: childCount })}
            </Text>
          ) : null}
        </View>
      </Card>

      {imageIds.length ? (
        <>
          <SectionHeader title={t('categories.sections.images')} />
          <Card style={styles.images}>
            <ImageGallery fileIds={imageIds} resizeMode={config.imageFit} />
          </Card>
        </>
      ) : null}

      {config.fields.length || parent ? (
        <>
          <SectionHeader title={t('categories.sections.info')} />
          <Card style={styles.info}>
            <InfoRow
              label={t('categories.fields.parent')}
              value={
                parent
                  ? [parent.code, parent.name].filter(Boolean).join(' - ')
                  : undefined
              }
            />
            {renderRows(config.fields)}
          </Card>
        </>
      ) : null}

      {audit ? (
        <>
          <SectionHeader title={t('categories.sections.audit')} />
          <Card style={styles.info}>{renderRows(AUDIT_FIELDS)}</Card>
        </>
      ) : null}

      {canDelete ? (
        <Pressable
          onPress={() =>
            confirmDelete(
              { ...item, children: node?.item.children ?? item.children },
              () => navigation.goBack(),
            )
          }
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
                {t('categories.actions.delete')}
              </Text>
            </>
          )}
        </Pressable>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  error: { color: colors.danger, textAlign: 'center', fontSize: 14 },
  hero: { padding: spacing.lg },
  heroTitle: { fontSize: 22, fontWeight: '800', color: colors.primaryDark },
  heroSubtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.xs,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  badge: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  badgeActive: { color: colors.success, backgroundColor: colors.successLight },
  badgeInactive: {
    color: colors.warning,
    backgroundColor: colors.warningLight,
  },
  badgeInfo: { color: colors.info, backgroundColor: colors.infoLight },
  images: { padding: spacing.md },
  info: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  infoRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  infoLabel: { width: 128, fontSize: 13, color: colors.textSecondary },
  infoValue: { flex: 1, fontSize: 14, color: colors.text },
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
});

export default CategoryDetailScreen;
