import React, { memo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';
import { SwipeAction, SwipeableRow } from '@/components/common';
import { FileImage } from '@/components/common/FileImage';
import { parseFileIds } from '@/utils/fileIds';
import type { CategoryConfig, CategoryItem } from '@/types/category';
import { subtitleKeyOf, titleKeyOf } from '../categoryConfigs';
import { fieldLabelKey, useCategoryFormat } from '../useCategoryFormat';

interface Props {
  config: CategoryConfig;
  item: CategoryItem;
  /** Cấp trong cây (0 với danh sách phân trang / khi đang tìm) */
  level?: number;
  hasChildren?: boolean;
  deleting?: boolean;
  onPress: (item: CategoryItem) => void;
  /** Nút hiện ra khi vuốt dòng sang trái (Xem / Xóa) */
  actions?: SwipeAction<CategoryItem>[];
}

const INDENT = 16;
const NO_ACTIONS: SwipeAction<CategoryItem>[] = [];

/** 1 dòng danh mục: mã (đậm) + tên + nhãn phụ khai báo trong `config.row.tags` */
export const CategoryRow = memo<Props>(
  ({
    config,
    item,
    level = 0,
    hasChildren,
    deleting,
    onPress,
    actions = NO_ACTIONS,
  }) => {
    const { t } = useTranslation();
    const format = useCategoryFormat();
    const inactive = item.isActive === false;
    const title = item[titleKeyOf(config)];
    const subtitle = item[subtitleKeyOf(config)];

    const tags = (config.row.tags ?? [])
      .map(tag => {
        if (tag.format === 'bool') {
          return item[tag.key] ? t(fieldLabelKey(tag)) : '';
        }
        const v = format(tag, item);
        return v && tag.showLabel ? `${t(fieldLabelKey(tag))}: ${v}` : v;
      })
      .filter(Boolean);

    return (
      <SwipeableRow item={item} actions={actions} enabled={!deleting} hiddenText={config.hiddenTextAction}>
        <Pressable
          onPress={() => onPress(item)}
          disabled={deleting}
          style={({ pressed }) => [
            styles.row,
            { paddingLeft: spacing.lg + level * INDENT },
            pressed && styles.pressed,
            deleting && styles.deleting,
          ]}
        >
          {config.images ? (
            <FileImage
              fileId={parseFileIds(item[config.images])[0]}
              style={styles.thumb}
              resizeMode={config.imageFit}
            />
          ) : null}
          <View style={styles.body}>
            <View style={styles.line}>
              <Text
                style={[
                  styles.title,
                  hasChildren && styles.bold,
                  inactive && styles.muted,
                ]}
                numberOfLines={1}
              >
                {title == null ? '' : String(title)}
              </Text>
              {inactive ? (
                <Text style={styles.inactive}>
                  {t('categories.status.inactive')}
                </Text>
              ) : null}
            </View>
            {subtitle ? (
              <Text
                style={[styles.subtitle, inactive && styles.muted]}
                numberOfLines={2}
              >
                {String(subtitle)}
              </Text>
            ) : null}
            {tags.length ? (
              <View style={styles.tags}>
                {tags.map((label, i) => (
                  <Text key={i} style={styles.tag} numberOfLines={1}>
                    {label}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
          {deleting ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <ChevronRight size={16} color={colors.textMuted} />
          )}
        </Pressable>
      </SwipeableRow>
    );
  },
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingRight: spacing.lg,
    paddingVertical: spacing.md - 2,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: { backgroundColor: colors.divider },
  deleting: { opacity: 0.5 },
  body: { flex: 1, gap: 2 },
  thumb: { width: 44, height: 44 },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  bold: { fontWeight: '700' },
  muted: { color: colors.textMuted },
  subtitle: { fontSize: 14, color: colors.textSecondary },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 2,
  },
  tag: {
    fontSize: 11,
    color: colors.textSecondary,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  inactive: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.warning,
    backgroundColor: colors.warningLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
});
