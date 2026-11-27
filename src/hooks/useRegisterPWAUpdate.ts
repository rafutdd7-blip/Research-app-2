import { useRegisterSW } from 'virtual:pwa-register/react';

export function useRegisterPWAUpdate() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(registration) {
      if (registration) {
        // Foreground safe check hook; avoids claiming persistent closed-app execution
        void registration.update().catch(() => undefined);
      }
    },
    onRegisterError() {
      // Handled gracefully without console clutter
    },
  });

  return {
    needRefresh,
    offlineReady,
    dismissRefresh: () => setNeedRefresh(false),
    dismissOfflineReady: () => setOfflineReady(false),
    applySafeRestartUpdate: () => updateServiceWorker(true),
  };
}
