import React from 'react';
import { useTranslation } from 'react-i18next';
import { Inbox, ShieldOff } from '@/theme/icons';
import { EmptyState, ScreenContainer } from '@/components/common';
import { usePermissions } from '@/permissions/usePermissions';
import type { CategoryConfig } from '@/types/category';
import { getCategoryConfig } from './categoryConfigs';
import CategoryListScreen from './CategoryListScreen';
import CategoryDetailScreen from './CategoryDetailScreen';

export { CATEGORY_CONFIGS, getCategoryConfig } from './categoryConfigs';

/**
 * Lấy cấu hình theo `route.params.category` và chặn màn khi không có quyền xem
 * (VD: quyền bị thu hồi khi đang mở, hoặc mở từ deep link).
 */
function withCategoryConfig<
  P extends { route: { params: { category: string } } },
>(Screen: React.ComponentType<P & { config: CategoryConfig }>) {
  const Guarded: React.FC<P> = props => {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const config = getCategoryConfig(props.route.params.category);
    if (!config) {
      return (
        <ScreenContainer>
          <EmptyState
            icon={Inbox}
            title={t('common.comingSoon')}
            description={t('common.comingSoonDesc')}
          />
        </ScreenContainer>
      );
    }
    if (!can(config.permission.view)) {
      return (
        <ScreenContainer>
          <EmptyState
            icon={ShieldOff}
            title={t('permissions.denied')}
            description={t('categories.deniedView')}
          />
        </ScreenContainer>
      );
    }
    return <Screen {...props} config={config} />;
  };
  Guarded.displayName = `withCategoryConfig(${
    Screen.displayName || Screen.name || 'Screen'
  })`;
  return Guarded;
}

export const GuardedCategoryList = withCategoryConfig(CategoryListScreen);
export const GuardedCategoryDetail = withCategoryConfig(CategoryDetailScreen);
