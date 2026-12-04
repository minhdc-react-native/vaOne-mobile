import type React from 'react';
import type { TFunction } from 'i18next';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';

/**
 * Màn hình dùng chung (danh mục, báo cáo) đăng ký được vào stack của mọi phân hệ.
 * Trong stack phân hệ:
 *   {SHARED_SCREENS.map(s => (
 *     <Stack.Screen key={s.name} name={s.name} component={s.component}
 *       options={({ route }) => s.options(t, route.params)} />
 *   ))}
 * và gộp `CategoryStackParamList & ReportStackParamList` vào ParamList của stack.
 */
export interface SharedScreen<Name extends string = string> {
  name: Name;
  component: React.ComponentType<any>;
  options: (t: TFunction, params?: any) => NativeStackNavigationOptions;
}

/** Route mở được không cần tham số (dùng làm điểm vào từ menu phân hệ) */
export type EntryRoute<P> = {
  [K in keyof P]: undefined extends P[K] ? K : never;
}[keyof P];
