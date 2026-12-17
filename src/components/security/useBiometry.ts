import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { appLock, type BiometryType, type LockPrompt } from '@/services/secureStore';
import { Fingerprint, ScanFace, LockKeyhole, type IconType } from '@/theme/icons';

const FACE_TYPES = new Set<string>(['FaceID', 'Face', 'OpticID', 'Iris']);

/** Loại sinh trắc học của máy + nhãn / icon hiển thị */
export function useBiometry() {
  const { t } = useTranslation();
  const [state, setState] = useState<{
    biometry: BiometryType | null;
    available: boolean;
    loaded: boolean;
  }>({ biometry: null, available: false, loaded: false });

  useEffect(() => {
    let alive = true;
    appLock.availability().then(r => {
      if (alive) {
        setState({ ...r, loaded: true });
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const label = t(`security.biometry.${state.biometry ?? 'passcode'}`);
  const Icon: IconType = !state.biometry
    ? LockKeyhole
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
