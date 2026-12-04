import React, { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Building2 } from '@/theme/icons';
import { OrgPickerLayout, PickerItem } from '@/components/auth/OrgPickerLayout';
import { orgUnitService, useMyCompanies } from '@/services/orgUnitService';
import { useAuthStore } from '@/store/authStore';
import type { RootStackScreenProps } from '@/navigation/types';

/**
 * Bước 2 sau đăng nhập (giống web /select-company).
 * Công ty chỉ có 1 ĐVCS -> chọn luôn và vào màn hình chính.
 */
const SelectCompanyScreen: React.FC<RootStackScreenProps<'SelectCompany'>> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const selectedOrg = useAuthStore(s => s.selectedOrg);
  const setSelectedOrg = useAuthStore(s => s.setSelectedOrg);
  const setSelectedOrgUnit = useAuthStore(s => s.setSelectedOrgUnit);
  const {
    data: companies = [],
    isLoading,
    isError,
    refetch,
  } = useMyCompanies();

  const items = useMemo<PickerItem[]>(
    () =>
      companies.map(c => ({
        id: c.taxCode,
        title: c.companyName,
        subtitle: `MST: ${c.taxCode}`,
        meta: t('selectCompany.unitCount', { count: c.units.length }),
        searchText: `${c.companyName} ${c.taxCode}`.toLowerCase(),
      })),
    [companies, t],
  );

  const onSelect = useCallback(
    async (taxCode: string) => {
      const company = companies.find(c => c.taxCode === taxCode);
      if (!company) {
        return;
      }
      setSelectedOrg({
        id: company.taxCode,
        name: company.companyName,
        taxCode: company.taxCode,
        orgUnitCount: company.units.length,
      });
      if (company.units.length === 1) {
        // RootNavigator tự chuyển sang Main khi đã có ĐVCS
        setSelectedOrgUnit(await orgUnitService.toSelected(company.units[0]));
      } else {
        setSelectedOrgUnit(null);
        navigation.navigate('SelectOrgUnit');
      }
    },
    [companies, navigation, setSelectedOrg, setSelectedOrgUnit],
  );

  return (
    <OrgPickerLayout
      title={t('selectCompany.title')}
      subtitle={t('selectCompany.subtitle')}
      countLabel={t('selectCompany.count', { count: companies.length })}
      searchPlaceholder={t('selectCompany.searchPlaceholder')}
      emptyText={t('selectCompany.empty')}
      icon={Building2}
      items={items}
      activeId={selectedOrg?.taxCode}
      isLoading={isLoading}
      isError={isError}
      onRetry={refetch}
      onSelect={onSelect}
    />
  );
};

export default SelectCompanyScreen;
