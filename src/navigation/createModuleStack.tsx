import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DrawerToggleButton } from '@react-navigation/drawer';
import { useTranslation } from 'react-i18next';
import { colors } from '@/theme';
import { SHARED_SCREENS } from '@/screens/sharedScreens';

const renderDrawerToggle = () => (
  <DrawerToggleButton tintColor={colors.textOnPrimary} />
);

/**
 * Stack của 1 phân hệ: màn tổng quan + toàn bộ màn dùng chung
 * (chứng từ voucher/order, danh mục, báo cáo).
 * ParamList của phân hệ phải là `{ <HomeRoute>: undefined } & SharedStackParamList`.
 */
export function createModuleStack(
  homeName: string,
  Home: React.ComponentType<any>,
  titleKey: string,
) {
  const Stack = createNativeStackNavigator();

  const ModuleStack: React.FC = () => {
    const { t } = useTranslation();
    return (
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: colors.textOnPrimary,
          headerTitleStyle: { fontWeight: '600' },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.background },
          statusBarStyle: 'light',
        }}
      >
        <Stack.Screen
          name={homeName}
          component={Home}
          options={{ title: t(titleKey), headerLeft: renderDrawerToggle }}
        />
        {SHARED_SCREENS.map(s => (
          <Stack.Screen
            key={s.name}
            name={s.name}
            component={s.component}
            options={({ route }) => s.options(t, route.params)}
          />
        ))}
      </Stack.Navigator>
    );
  };
  ModuleStack.displayName = `ModuleStack(${homeName})`;
  return ModuleStack;
}
