import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  appLock,
  type BiometryType,
  type LockPrompt,
} from '@/services/secureStore';
import { Fingerprint, ScanFace, type IconType } from '@/theme/icons';

const FACE_TYPES = new Set<string>(['FaceID', 'Face', 'OpticID', 'Iris']);

/** Loại sinh trắc học của máy + nhãn / icon hiển thị */
export function useBiometry() {
  const { t } = useTranslation();
  const [state, setState] = useState<{
    biometry: BiometryType | null;
    available: boolean;
    loaded: boolean;
  }>({ biometry: null, available: false, loaded: false });

  // Đọc lại khi quay về app (người dùng vừa đăng ký Face ID / vân tay trong Cài đặt máy)
  useEffect(() => {
    let alive = true;
    const load = () =>
      appLock.availability().then(r => {
        if (alive) {
          setState({ ...r, loaded: true });
        }
      });
    load();
    const sub = AppState.addEventListener('change', next => {
      if (next === 'active') {
        load();
      }
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  const label = t(`security.biometry.${state.biometry ?? 'none'}`);
  const Icon: IconType = !state.biometry
    ? ScanFace
    : FACE_TYPES.has(state.biometry)
    ? ScanFace
    : Fingerprint;
  return { ...state, label, Icon };
}

export function useLockPrompt(titleKey: string): LockPrompt {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      title: t(titleKey),
      subtitle: t('security.unlockSubtitle'),
      cancel: t('common.cancel'),
    }),
    [t, titleKey],
  );
}
