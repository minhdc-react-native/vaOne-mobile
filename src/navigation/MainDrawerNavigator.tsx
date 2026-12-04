import React, { useMemo } from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { useTranslation } from 'react-i18next';
import { MENU_ITEMS } from '@/constants/menu';
import {
  usePermissions,
  usePermissionSync,
} from '@/permissions/usePermissions';
import { useParamSystemSync } from '@/services/tenantSettingService';
import { colors } from '@/theme';
import { CustomDrawerContent } from './CustomDrawerContent';
import type { DrawerParamList } from './types';

const Drawer = createDrawerNavigator<DrawerParamList>();

const renderDrawerContent = (props: any) => <CustomDrawerContent {...props} />;

export const MainDrawerNavigator: React.FC = () => {
  const { t } = useTranslation();
  usePermissionSync();
  useParamSystemSync();
  const { canModule } = usePermissions();

  // Chỉ đăng ký phân hệ có quyền -> không thể điều hướng vào phân hệ bị ẩn.
  // Phân hệ đang mở bị thu hồi quyền thì drawer tự về Trang chủ.
  const items = useMemo(
    () => MENU_ITEMS.filter(item => canModule(item.route)),
    [canModule],
  );

  return (
    <Drawer.Navigator
      initialRouteName="Home"
      drawerContent={renderDrawerContent}
      screenOptions={{
        drawerType: 'front', // side bar ẩn bên trái, trượt đè lên nội dung
        drawerStyle: { width: '80%', maxWidth: 250 },
        swipeEdgeWidth: 40,
        lazy: true, // chỉ mount màn hình khi mở lần đầu
        freezeOnBlur: true, // tab ẩn không re-render (react-native-screens)
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.textOnPrimary,
        headerTitleStyle: { fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {items.map(item => (
        <Drawer.Screen
          key={item.route}
          name={item.route}
          component={item.component}
          options={{
            title: t(item.titleKey),
            headerShown: item.headerShown ?? true,
          }}
        />
      ))}
    </Drawer.Navigator>
  );
};
