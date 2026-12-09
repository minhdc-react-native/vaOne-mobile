import { useSelectedYear } from '@/store/periodStore';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { appAlert } from '@/components/common/appAlert';
import { Card, LinkRow, SectionHeader } from '@/components/common';
import { FlowGrid } from './FlowGrid';
import { filterFlowNodes, flowCodes } from './flowTypes';
import {
  documentListRoute,
  documentViewPermission,
} from '@/constants/documentTypes';
import { usePermissions } from '@/permissions/usePermissions';
import { openCategory as openCategoryScreen } from '@/screens/categories';
import { reportRoute } from '@/screens/reports';
import { useDocumentCounts } from '@/services/documentCounts';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing } from '@/theme';
import { BookOpenText, Calendar, FolderOpen, Workflow } from '@/theme/icons';
import {
  NavigationProp,
  ParamListBase,
  useNavigation,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { SharedStackParamList } from '@/navigation/types';
import type { FilterValues } from '@/screens/reports/engine/types';
import type { IconType } from '@/theme/icons';
import type { FlowNode } from './flowTypes';

export interface ModuleLink {
  id: string;
  titleKey: string;
  icon: IconType;
  /** Không khai báo = luôn hiển thị */
  permission?: string;
  /** Báo cáo: bộ lọc mở sẵn */
  filter?: FilterValues;
}

/** Nội dung 1 tab: sơ đồ luồng + báo cáo + danh mục (theo <module>-config.ts của web) */
export interface ModuleHomeSection {
  flow: FlowNode[];
  reports: ModuleLink[];
  categories: ModuleLink[];
}

export interface ModuleHomeTab extends ModuleHomeSection {
  key: string;
  titleKey: string;
}

/**
 * Cấu hình màn tổng quan 1 phân hệ. Phân hệ có nhiều sơ đồ trên web
 * (VD: Tài sản - công cụ có tab "Tài sản" và "Công cụ") khai báo `tabs`.
 */
export type ModuleHomeConfig = { flowTitleKey: string } & (
  | (ModuleHomeSection & { tabs?: undefined })
  | { tabs: ModuleHomeTab[] }
);

/**
 * Màn tổng quan dùng chung cho mọi phân hệ (tab "Nghiệp vụ" của web):
 * hero tháng / ĐVCS -> sơ đồ luồng (lưới 2 cột, nút có submenu mở bảng chọn)
 * -> Báo cáo -> Danh mục. Mỗi phân hệ chỉ khai báo `ModuleHomeConfig`.
 * Dùng trong stack tạo bởi createModuleStack (có đủ màn dùng chung).
 */
export const ModuleHomeScreen: React.FC<{ config: ModuleHomeConfig }> = ({
  config,
}) => {
  const navigation =
    useNavigation<NativeStackNavigationProp<SharedStackParamList>>();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const orgUnit = useAuthStore(s => s.selectedOrgUnit);
  const { can } = usePermissions();
  const [refreshing, setRefreshing] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);
  const section: ModuleHomeSection = config.tabs
    ? config.tabs[tabIndex] ?? config.tabs[0]
    : config;

  // Chỉ giữ mã / nghiệp vụ / danh mục được phép (giống filterNodesByPermission của web)
  const nodes = useMemo(
    () =>
      filterFlowNodes(
        section.flow,
        code => can(documentViewPermission(code)),
        can,
      ),
    [can, section.flow],
  );
  const visibleCodes = useMemo(() => flowCodes(nodes), [nodes]);
  const categories = useMemo(
    () => section.categories.filter(c => can(c.permission)),
    [can, section.categories],
  );
  const year = useSelectedYear();
  const { counts, loading } = useDocumentCounts(
    visibleCodes,
    'this_month',
    year,
  );

  const now = new Date();
  const monthLabel = t('cashBank.home.month', {
    month: now.getMonth() + 1,
    year,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['document-count'] });
    setRefreshing(false);
  }, [queryClient]);

  /** Nghiệp vụ / báo cáo / danh mục chưa làm trên mobile */
  const comingSoon = (titleKey: string) =>
    appAlert.info(t(titleKey), t('common.comingSoonDesc'));

  const openTool = (node: Extract<FlowNode, { kind: 'tool' }>) =>
    node.route
      ? (navigation as unknown as NavigationProp<ParamListBase>).navigate(
          node.route,
          node.routeParams,
        )
      : comingSoon(node.titleKey);

  const openList = (code: string) =>
    navigation.navigate(documentListRoute(code), { code });

  const openReport = (link: ModuleLink) => {
    const target = reportRoute(link.id, link.filter);
    return target
      ? (navigation as unknown as NavigationProp<ParamListBase>).navigate(
          target.name,
          target.params,
        )
      : comingSoon(link.titleKey);
  };

  const openCategory = (id: string, titleKey: string) =>
    openCategoryScreen(
      navigation as unknown as NavigationProp<ParamListBase>,
      id,
    ) || comingSoon(titleKey);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.hero}>
        <View style={styles.heroRow}>
          <Calendar size={16} color={colors.textOnPrimary} />
          <Text style={styles.heroMonth}>{monthLabel}</Text>
        </View>
        <Text style={styles.heroUnit} numberOfLines={1}>
          {orgUnit ? `${orgUnit.code} - ${orgUnit.name}` : ''}
        </Text>
        <Text style={styles.heroHint}>
          {t(
            section.flow.length
              ? 'cashBank.home.hint'
              : 'reports.hub.moduleReportsHint',
          )}
        </Text>
      </View>

      {config.tabs ? (
        <View style={styles.tabs} accessibilityRole="tablist">
          {config.tabs.map((tab, i) => {
            const active = i === tabIndex;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setTabIndex(i)}
                style={[styles.tab, active && styles.tabActive]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {t(tab.titleKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {section.flow.length ? (
        <>
          <SectionHeader title={t(config.flowTitleKey)} icon={Workflow} />
          <FlowGrid
            nodes={nodes}
            counts={counts}
            loading={loading}
            caption={t('cashBank.home.vouchersThisMonth')}
            onOpenCode={openList}
            onTool={openTool}
          />
        </>
      ) : null}

      <SectionHeader title={t('cashBank.home.reports')} icon={BookOpenText} />
      <Card>
        {section.reports.map((r, i) => (
          <LinkRow
            key={r.id}
            title={t(r.titleKey)}
            icon={r.icon}
            color={colors.info}
            tint={colors.infoLight}
            last={i === section.reports.length - 1}
            onPress={() => openReport(r)}
          />
        ))}
      </Card>

      {categories.length ? (
        <>
          <SectionHeader
            title={t('cashBank.home.categories')}
            icon={FolderOpen}
          />
          <Card>
            {categories.map((c, i) => (
              <LinkRow
                key={c.id}
                title={t(c.titleKey)}
                icon={c.icon}
                last={i === categories.length - 1}
                onPress={() => openCategory(c.id, c.titleKey)}
              />
            ))}
          </Card>
        </>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    padding: 3,
    borderRadius: radius.md,
    backgroundColor: colors.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  tabActive: { backgroundColor: colors.surface },
  tabText: { fontSize: 14, color: colors.textSecondary, fontWeight: '500' },
  tabTextActive: { color: colors.primaryDark, fontWeight: '700' },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  hero: {
    backgroundColor: colors.primaryDark,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  heroMonth: { color: colors.textOnPrimary, fontSize: 17, fontWeight: '700' },
  heroUnit: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    marginTop: spacing.xs,
  },
  heroHint: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: spacing.sm,
  },
});
