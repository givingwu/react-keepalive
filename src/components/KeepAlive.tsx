import {
  forwardRef,
  memo,
  type PropsWithChildren,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { LRUCache } from '../lru-cache';

type KeyMatcher = RegExp | ((key: string) => boolean);

const getWindow = (): typeof window | undefined =>
  typeof window === 'undefined' ? undefined : window;

/**
 * KeepAlive 组件的 props
 */
export interface KeepAliveProps {
  /** 当前激活的 key */
  activeKey: string;
  /** 最大缓存数量 */
  maxCacheSize?: number;
  /** 卸载时是否清空缓存 */
  cleanOnUnmount?: boolean;
  /**
   * 仅缓存满足条件的 key
   * @example /ticket|order/
   */
  include?: KeyMatcher;
  /**
   * 排除不需要缓存的 key
   * @example key => key.startsWith('temp-')
   */
  exclude?: KeyMatcher;
}

/**
 * KeepAlive 组件暴露的命令式 API
 */
export interface KeepAliveRef {
  /**
   * 刷新指定 key 的缓存（保持组件状态）
   */
  refresh: (key?: string) => void;
  /**
   * 清理指定 key 的缓存
   */
  destroy: (key?: string | string[]) => void;
  /**
   * 清理所有除 key 之外的其他缓存
   */
  destroyOther: (key?: string) => void;
  /**
   * 清理所有缓存
   */
  destroyAll: () => void;
  /**
   * 是否已经缓存
   */
  isCached: (key?: string) => boolean;
  /**
   * 获取当前缓存的 keys
   */
  getCacheKeys: () => string[];
  /**
   * 获取缓存数量
   */
  getCacheSize: () => number;
}

/**
 * 缓存节点
 */
interface CacheEntry {
  /** 缓存 Key  */
  key: string;
  /** 缓存节点 */
  node: ReactNode;
  /** 强制刷新时递增的版本号 */
  revision: number;
}

const foreverPromise: Promise<never> = new Promise(() => {
  /* intentionally empty */
});

const SuspenseOffscreen = ({ children }: { children: ReactNode }) => {
  void children;
  throw foreverPromise;
};

type FrameHandle = number | ReturnType<typeof setTimeout>;

const scheduleFrame = (callback: () => void): FrameHandle => {
  const w = getWindow();

  if (w?.requestAnimationFrame) {
    return w.requestAnimationFrame(() => {
      callback();
    });
  }

  return setTimeout(callback, 16);
};

const cancelFrame = (handle: FrameHandle | null) => {
  if (handle === null) {
    return;
  }

  const w = getWindow();

  if (typeof handle === 'number' && w?.cancelAnimationFrame) {
    w.cancelAnimationFrame(handle);
    return;
  }

  clearTimeout(handle as ReturnType<typeof setTimeout>);
};

const normalizeMatcher = (
  matcher?: KeyMatcher,
): ((key: string) => boolean) | null => {
  if (!matcher) {
    return null;
  }

  if (typeof matcher === 'function') {
    return matcher;
  }

  return key => matcher.test(key);
};

export const KeepAlive = memo(
  forwardRef<KeepAliveRef, PropsWithChildren<KeepAliveProps>>(
    (
      {
        activeKey,
        children,
        maxCacheSize = 10,
        cleanOnUnmount = true,
        include,
        exclude,
      },
      ref,
    ) => {
      const cacheRef = useRef(new LRUCache<string, CacheEntry>(maxCacheSize));
      const [renderRevision, bumpRevision] = useReducer(count => count + 1, 0);
      const [displayActiveKey, setDisplayActiveKey] = useState(activeKey);
      const frameHandleRef = useRef<FrameHandle | null>(null);

      const includeMatcher = useMemo(
        () => normalizeMatcher(include),
        [include],
      );
      const excludeMatcher = useMemo(
        () => normalizeMatcher(exclude),
        [exclude],
      );
      const shouldCacheKey = useCallback(
        (key: string) => {
          const passesInclude = includeMatcher ? includeMatcher(key) : true;
          const blockedByExclude = excludeMatcher ? excludeMatcher(key) : false;

          if (!passesInclude) {
            return false;
          }

          if (blockedByExclude) {
            return false;
          }

          return true;
        },
        [excludeMatcher, includeMatcher],
      );

      const shouldCacheActive = shouldCacheKey(activeKey);
      const cache = cacheRef.current;
      const cachedEntry = cache.peek(activeKey);

      if (!shouldCacheActive) {
        if (cachedEntry) {
          cache.delete(activeKey);
        }
      } else if (!cachedEntry) {
        cache.set(activeKey, {
          key: activeKey,
          node: children,
          revision: 0,
        });
      } else if (cachedEntry.node !== children) {
        cache.set(activeKey, {
          key: activeKey,
          node: children,
          revision: cachedEntry.revision,
        });
      } else {
        cache.get(activeKey);
      }

      useEffect(() => {
        const pendingHandle = frameHandleRef.current;

        if (pendingHandle !== null) {
          cancelFrame(pendingHandle);
          frameHandleRef.current = null;
        }

        if (!shouldCacheActive) {
          if (displayActiveKey !== activeKey) {
            setDisplayActiveKey(activeKey);
          }

          return;
        }

        if (activeKey === displayActiveKey) {
          return;
        }

        frameHandleRef.current = scheduleFrame(() => {
          frameHandleRef.current = null;
          setDisplayActiveKey(activeKey);
        });

        return () => {
          if (frameHandleRef.current !== null) {
            cancelFrame(frameHandleRef.current);
            frameHandleRef.current = null;
          }
        };
      }, [activeKey, displayActiveKey, shouldCacheActive]);

      useEffect(() => {
        return () => {
          if (frameHandleRef.current !== null) {
            cancelFrame(frameHandleRef.current);
            frameHandleRef.current = null;
          }
        };
      }, []);

      useEffect(() => {
        if (maxCacheSize !== cacheRef.current.getCapacity()) {
          cacheRef.current.setCapacity(maxCacheSize);
          bumpRevision();
        }
      }, [maxCacheSize]);

      useEffect(() => {
        return () => {
          if (cleanOnUnmount) {
            cacheRef.current.clear();
          }
        };
      }, [cleanOnUnmount]);

      const refresh = useCallback(
        (key?: string) => {
          const target = key ?? activeKey;
          const cacheInstance = cacheRef.current;

          if (!shouldCacheKey(target)) {
            cacheInstance.delete(target);
            return;
          }

          const entry = cacheInstance.peek(target);

          if (!entry) {
            return;
          }

          cacheInstance.set(target, {
            key: entry.key,
            node: entry.node,
            revision: entry.revision + 1,
          });
          bumpRevision();
        },
        [activeKey, shouldCacheKey],
      );

      const destroy = useCallback(
        (key?: string | string[]) => {
          const cacheInstance = cacheRef.current;

          if (typeof key === 'undefined') {
            if (cacheInstance.delete(activeKey)) {
              bumpRevision();
            }

            return;
          }

          const targets = Array.isArray(key) ? key : [key];
          let touched = false;

          targets.forEach(item => {
            touched = cacheInstance.delete(item) || touched;
          });

          if (touched) {
            bumpRevision();
          }
        },
        [activeKey],
      );

      const destroyOther = useCallback(
        (key?: string) => {
          const cacheInstance = cacheRef.current;
          const keys = Array.from(cacheInstance.keysIterable());
          const target = key ?? activeKey;
          let touched = false;

          for (const existingKey of keys) {
            if (existingKey !== target) {
              cacheInstance.delete(existingKey);
              touched = true;
            }
          }

          if (touched) {
            bumpRevision();
          }
        },
        [activeKey],
      );

      const destroyAll = useCallback(() => {
        const cacheInstance = cacheRef.current;

        if (cacheInstance.size() > 0) {
          cacheInstance.clear();
          bumpRevision();
        }
      }, []);

      const isCached = useCallback(
        (key?: string) => {
          const target = key ?? activeKey;
          return cacheRef.current.has(target);
        },
        [activeKey],
      );

      const getCacheKeys = useCallback(() => cacheRef.current.keys(), []);
      const getCacheSize = useCallback(() => cacheRef.current.size(), []);

      useImperativeHandle(
        ref,
        () => ({
          refresh,
          destroy,
          destroyOther,
          destroyAll,
          isCached,
          getCacheKeys,
          getCacheSize,
        }),
        [
          destroy,
          destroyAll,
          destroyOther,
          getCacheKeys,
          getCacheSize,
          isCached,
          refresh,
        ],
      );

      // biome-ignore lint/correctness/useExhaustiveDependencies: <we need to rerender when revision changes>
      const rendered = useMemo(() => {
        const nodes: ReactNode[] = [];
        const cacheInstance = cacheRef.current;
        const entries = Array.from(cacheInstance.entries());

        for (const [key, entry] of entries) {
          if (!shouldCacheKey(key)) {
            cacheInstance.delete(key);
            continue;
          }

          const isActive = key === displayActiveKey;

          nodes.push(
            <Suspense key={`${key}:${entry.revision}`} fallback={null}>
              {isActive ? (
                entry.node
              ) : (
                <SuspenseOffscreen>{entry.node}</SuspenseOffscreen>
              )}
            </Suspense>,
          );
        }

        return nodes;
      }, [displayActiveKey, renderRevision, shouldCacheKey]);

      return (
        <>
          {rendered}
          {!shouldCacheActive && displayActiveKey === activeKey
            ? children
            : null}
        </>
      );
    },
  ),
  (prev, next) =>
    prev.activeKey === next.activeKey &&
    prev.maxCacheSize === next.maxCacheSize &&
    prev.cleanOnUnmount === next.cleanOnUnmount &&
    prev.include === next.include &&
    prev.exclude === next.exclude &&
    prev.children === next.children,
);

KeepAlive.displayName = 'KeepAlive';
