import React from 'react';
import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useReportStore } from '@/store/reportStore';
import { colors } from '@/theme';
import { Star } from '@/theme/icons';

/** Nút ★ trên header màn báo cáo (web: nút yêu thích trên tiêu đề báo cáo) */
export const FavoriteButton: React.FC<{ id: string }> = ({ id }) => {
  const { t } = useTranslation();
  const isFavorite = useReportStore(s => s.favorites.includes(id));
  const toggleFavorite = useReportStore(s => s.toggleFavorite);
  return (
    <Pressable
      hitSlop={10}
      onPress={() => toggleFavorite(id)}
      accessibilityLabel={t('reports.hub.favorite')}
    >
      <Star
        size={22}
        color={colors.textOnPrimary}
        fill={isFavorite ? colors.textOnPrimary : 'transparent'}
      />
    </Pressable>
  );
};
