import React, { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin } from '@/theme/icons';
import { OrgPickerLayout, PickerItem } from '@/components/auth/OrgPickerLayout';
import { orgUnitService, useMyCompanies } from '@/services/orgUnitService';
import { useAuthStore } from '@/store/authStore';
import type { RootStackScreenProps } from '@/navigation/types';

/** Bước 3 sau đăng nhập (giống web /select-org-unit) */
const SelectOrgUnitScreen: React.FC<RootStackScreenProps<'SelectOrgUnit'>> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const selectedOrg = useAuthStore(s => s.selectedOrg);
  const selectedOrgUnit = useAuthStore(s => s.selectedOrgUnit);
  const setSelectedOrgUnit = useAuthStore(s => s.setSelectedOrgUnit);
  const {
    data: companies = [],
    isLoading,
    isError,
    refetch,
  } = useMyCompanies();

  const units = useMemo(
    () => companies.find(c => c.taxCode === selectedOrg?.taxCode)?.units ?? [],
    [companies, selectedOrg],
  );

  const items = useMemo<PickerItem[]>(
    () =>
      units.map(u => ({
        id: u.id,
        title: u.name,
        subtitle: u.code,
        meta: u.address ?? undefined,
        searchText: `${u.name} ${u.code}`.toLowerCase(),
      })),
    [units],
  );

  const onSelect = useCallback(
    async (id: string) => {
      const unit = units.find(u => u.id === id);
      if (unit) {
        // RootNavigator tự chuyển sang Main
        setSelectedOrgUnit(await orgUnitService.toSelected(unit));
      }
    },
    [setSelectedOrgUnit, units],
  );

  return (
    <OrgPickerLayout
      title={t('selectOrgUnit.title')}
      subtitle={
        selectedOrg
          ? `${selectedOrg.name} · MST: ${selectedOrg.taxCode}`
          : t('selectOrgUnit.subtitle')
      }
      countLabel={t('selectOrgUnit.count', { count: units.length })}
      searchPlaceholder={t('selectOrgUnit.searchPlaceholder')}
      icon={MapPin}
      items={items}
      activeId={selectedOrgUnit?.id}
      isLoading={isLoading}
      isError={isError}
      onRetry={refetch}
      onSelect={onSelect}
      onBack={navigation.canGoBack() ? navigation.goBack : undefined}
    />
  );
};

export default SelectOrgUnitScreen;
