import type React from 'react';
import {
  createContext,
  memo,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import type { KeepAliveRef } from './KeepAlive';

export type KeepAliveContextRef = RefObject<KeepAliveRef | null>;

export interface IKeepAliveContext {
  activeKey: string;
  keepAliveRef: KeepAliveContextRef;
  // 注册/注销回调函数
  registerActivatedCallback: (key: string, callback: () => void) => () => void;
  registerDeactivatedCallback: (
    key: string,
    callback: () => void,
  ) => () => void;
  // 触发回调函数
  triggerActivatedCallbacks: (key: string) => void;
  triggerDeactivatedCallbacks: (key: string) => void;
}

export const KeepAliveContext = createContext<IKeepAliveContext | undefined>(
  undefined,
);

export interface KeepAliveProviderProps {
  children: React.ReactNode;
  activeKey: string;
  keepAliveRef: KeepAliveContextRef;
}

export const KeepAliveProvider = memo(function KeepAliveProvider({
  children,
  activeKey,
  keepAliveRef,
}: KeepAliveProviderProps) {
  const activatedCallbacks = useRef<Map<string, Set<() => void>>>(new Map());
  const deactivatedCallbacks = useRef<Map<string, Set<() => void>>>(new Map());
  // 初始化为空字符串，确保首次挂载时能触发激活回调
  const prevActiveKey = useRef<string>(activeKey);

  // 注册激活回调
  const registerActivatedCallback = useCallback(
    (key: string, callback: () => void) => {
      if (!activatedCallbacks.current.has(key)) {
        activatedCallbacks.current.set(key, new Set());
      }

      activatedCallbacks.current.get(key)?.add(callback);

      // 返回注销函数
      return () => {
        const callbacks = activatedCallbacks.current.get(key);

        if (callbacks) {
          callbacks.delete(callback);

          if (callbacks.size === 0) {
            activatedCallbacks.current.delete(key);
          }
        }
      };
    },
    [],
  );

  // 注册失活回调
  const registerDeactivatedCallback = useCallback(
    (key: string, callback: () => void) => {
      if (!deactivatedCallbacks.current.has(key)) {
        deactivatedCallbacks.current.set(key, new Set());
      }

      deactivatedCallbacks.current.get(key)?.add(callback);

      // 返回注销函数
      return () => {
        const callbacks = deactivatedCallbacks.current.get(key);

        if (callbacks) {
          callbacks.delete(callback);

          if (callbacks.size === 0) {
            deactivatedCallbacks.current.delete(key);
          }
        }
      };
    },
    [],
  );

  // 触发激活回调
  const triggerActivatedCallbacks = useCallback((key: string) => {
    const callbacks = activatedCallbacks.current.get(key);

    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback();
        } catch (error) {
          console.error(`Error in activated callback for key ${key}:`, error);
        }
      });
    }
  }, []);

  // 触发失活回调
  const triggerDeactivatedCallbacks = useCallback((key: string) => {
    const callbacks = deactivatedCallbacks.current.get(key);

    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback();
        } catch (error) {
          console.error(`Error in deactivated callback for key ${key}:`, error);
        }
      });
    }
  }, []);

  // 监听 activeKey 变化，触发相应的回调
  useEffect(() => {
    let activationTimer: ReturnType<typeof setTimeout> | undefined;

    if (prevActiveKey.current !== activeKey) {
      // 触发前一个路由的失活回调
      if (prevActiveKey.current) {
        triggerDeactivatedCallbacks(prevActiveKey.current);
      }

      activationTimer = setTimeout(() => {
        // 触发当前路由的激活回调
        triggerActivatedCallbacks(activeKey);
        // 更新前一个路由的 activeKey
        prevActiveKey.current = activeKey;
      });
    }

    return () => {
      if (activationTimer !== undefined) {
        clearTimeout(activationTimer);
        activationTimer = undefined;
      }
    };
  }, [activeKey, triggerActivatedCallbacks, triggerDeactivatedCallbacks]);

  const contextValue: IKeepAliveContext = useMemo(() => {
    return {
      activeKey,
      keepAliveRef,
      registerActivatedCallback,
      registerDeactivatedCallback,
      triggerActivatedCallbacks,
      triggerDeactivatedCallbacks,
    };
  }, [
    activeKey,
    keepAliveRef,
    registerActivatedCallback,
    registerDeactivatedCallback,
    triggerActivatedCallbacks,
    triggerDeactivatedCallbacks,
  ]);

  return (
    <KeepAliveContext.Provider value={contextValue}>
      {children}
    </KeepAliveContext.Provider>
  );
});

KeepAliveProvider.displayName = 'KeepAliveProvider';

/**
 * 获取 KeepAliveContext 上下文
 * @returns KeepAliveContext
 */
export const useKeepAliveContext = () => {
  const context = useContext(KeepAliveContext);

  if (!context) {
    throw new Error(
      'useKeepAliveContext must be used within a KeepAliveProvider',
    );
  }

  return context;
};
