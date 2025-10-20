import type { EffectCallback } from 'react';
import { type DependencyList, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useKeepAliveContext } from '../components/KeepAliveContext';

export const useKeepAliveEffect = (
  effect: EffectCallback,
  deps?: DependencyList,
) => {
  const location = useLocation();
  const {
    activeKey: currentActiveKey,
    registerActivatedCallback,
    registerDeactivatedCallback,
  } = useKeepAliveContext();

  const activeKey = useMemo(
    () => `${location.pathname}${location.search}`,
    [location.pathname, location.search],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: <registerActivatedCallback & registerDeactivatedCallback were cached callbacks guaranteed to be stable>
  useEffect(() => {
    let cleanup: ReturnType<EffectCallback>;
    let unregisterActivated: (() => void) | undefined;
    let unregisterDeactivated: (() => void) | undefined;

    const runEffect = () => {
      cleanup = effect();
    };

    const runCleanup = () => {
      if (typeof cleanup === 'function') {
        cleanup();
      }
      cleanup = undefined;
    };

    if (activeKey === currentActiveKey) {
      unregisterActivated = registerActivatedCallback(activeKey, () => {
        runCleanup();
        runEffect();
      });
      unregisterDeactivated = registerDeactivatedCallback(
        activeKey,
        runCleanup,
      );

      const timer = setTimeout(() => {
        runEffect();
      });

      return () => {
        clearTimeout(timer);
        unregisterActivated?.();
        unregisterDeactivated?.();
        runCleanup();
      };
    }

    unregisterActivated = registerActivatedCallback(activeKey, () => {
      runCleanup();
      runEffect();
    });
    unregisterDeactivated = registerDeactivatedCallback(activeKey, runCleanup);

    return () => {
      unregisterActivated?.();
      unregisterDeactivated?.();
      runCleanup();
    };
  }, [activeKey, currentActiveKey, ...(deps ?? [])]);
};

export const useActiveEffect = (
  effect: EffectCallback,
  deps?: DependencyList,
) => {
  useKeepAliveEffect(effect, deps);
};

export const useKeepAliveRef = () => {
  const { keepAliveRef } = useKeepAliveContext();

  if (!keepAliveRef.current) {
    throw new Error('KeepAlive ref is not available yet.');
  }

  return keepAliveRef.current;
};
