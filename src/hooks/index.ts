import type { EffectCallback } from "react";
import {
  type DependencyList,
  useEffect,
  useMemo,
} from "react";
import { useLocation } from "react-router-dom";
import type { KeepAliveRef } from "../components/KeepAlive";
import { useKeepAliveContext } from "../components/KeepAliveContext";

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

  useEffect(() => {
    let cleanup: ReturnType<EffectCallback>;
    let unregisterActivated: (() => void) | undefined;
    let unregisterDeactivated: (() => void) | undefined;

    const runEffect = () => {
      cleanup = effect();
    };

    const runCleanup = () => {
      if (typeof cleanup === "function") {
        cleanup();
      }
      cleanup = undefined;
    };

    if (activeKey === currentActiveKey) {
      const timer = setTimeout(() => {
        runEffect();
        unregisterActivated = registerActivatedCallback(activeKey, () => {
          runCleanup();
          runEffect();
        });
        unregisterDeactivated = registerDeactivatedCallback(activeKey, runCleanup);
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
  },
    deps && deps.length > 0
      ? [activeKey, currentActiveKey, ...deps]
      : [activeKey, currentActiveKey],
  );
};

export const useActiveEffect = (
  effect: EffectCallback,
  deps?: DependencyList,
) => {
  useKeepAliveEffect(effect, deps);
};

export const useKeepAliveRef = () => {
  const { keepAliveRef } = useKeepAliveContext();

  return keepAliveRef.current as KeepAliveRef;
};
