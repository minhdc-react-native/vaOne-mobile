import { AppState, Platform } from 'react-native';
import { focusManager, QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 60 * 1000,
      // Chỉ refetch khi app quay lại foreground nếu query yêu cầu (VD: quyền)
      refetchOnWindowFocus: false,
    },
  },
});

/** React Native không có "window focus" -> báo cho react-query qua AppState */
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', status => {
    focusManager.setFocused(status === 'active');
  });
}
