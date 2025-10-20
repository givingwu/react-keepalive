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
} from 'react';
import { LRUCache } from '../lru-cache';

type KeyMatcher = RegExp | ((key: string) => boolean);
type TFunction = (...args: unknown[]) => unknown;

const nextTick = (task: TFunction) => {
  if ('function' === typeof queueMicrotask) queueMicrotask(task);
  else if ('undefined' !== typeof Promise) Promise.resolve().then(task);
  else setTimeout(task, 0);
};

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

const normalizeMatcher = (
  matcher?: KeyMatcher,
): ((key: string) => boolean) | null => {
  if (!matcher) {
    return null;
  }

  if (typeof matcher === 'function') {
    return matcher;
  }

  return key => {
    if (matcher.global || matcher.sticky) {
      matcher.lastIndex = 0;
    }
    return matcher.test(key);
  };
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
      const cacheRevisionRef = useRef(0);
      const disabledKeysRef = useRef(new Set<string>());
      const [, forceUpdate] = useReducer(count => count + 1, 0);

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
          if (disabledKeysRef.current.has(key)) {
            return false;
          }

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
          cacheRevisionRef.current += 1;
        }
      } else if (!cachedEntry) {
        cache.set(activeKey, {
          key: activeKey,
          node: children,
          revision: 0,
        });
        cacheRevisionRef.current += 1;
      } else if (cachedEntry.node !== children) {
        cache.set(activeKey, {
          key: activeKey,
          node: children,
          // Keep revision stable so we do not force remounts when only props change.
          revision: cachedEntry.revision,
        });
        cacheRevisionRef.current += 1;
      } else {
        cache.get(activeKey);
      }

      const cachedKeys = cache.keys();
      let pruned = false;

      for (const key of cachedKeys) {
        if (key === activeKey) {
          continue;
        }

        if (!shouldCacheKey(key)) {
          cache.delete(key);
          pruned = true;
        }
      }

      if (pruned) {
        cacheRevisionRef.current += 1;
      }

      const cacheRevision = cacheRevisionRef.current;

      useEffect(() => {
        const disabledKeys = disabledKeysRef.current;

        if (disabledKeys.size === 0) {
          return;
        }

        for (const key of Array.from(disabledKeys)) {
          if (key !== activeKey) {
            disabledKeys.delete(key);
          }
        }
      }, [activeKey]);

      useEffect(() => {
        const cacheInstance = cacheRef.current;

        if (maxCacheSize === cacheInstance.getCapacity()) {
          return;
        }

        const trimmed = cacheInstance.setCapacity(maxCacheSize);

        if (trimmed) {
          cacheRevisionRef.current += 1;
          forceUpdate();
        }
      }, [maxCacheSize]);

      useEffect(() => {
        return () => {
          if (cleanOnUnmount) {
            cacheRef.current.clear();
          }
          disabledKeysRef.current.clear();
        };
      }, [cleanOnUnmount]);

      const bumpCacheRevision = useCallback(() => {
        cacheRevisionRef.current += 1;
        forceUpdate();
      }, []);

      const refresh = useCallback(
        (key?: string) => {
          const target = key ?? activeKey;
          const cacheInstance = cacheRef.current;

          disabledKeysRef.current.delete(target);

          if (!shouldCacheKey(target)) {
            if (cacheInstance.delete(target)) {
              bumpCacheRevision();
            }
            return;
          }

          const entry = cacheInstance.peek(target);

          if (!entry) {
            if (target === activeKey) {
              bumpCacheRevision();
            }
            return;
          }

          cacheInstance.set(target, {
            key: entry.key,
            node: entry.node,
            revision: entry.revision + 1,
          });
          bumpCacheRevision();
        },
        [activeKey, bumpCacheRevision, shouldCacheKey],
      );

      const destroy = useCallback(
        (key?: string | string[]) => {
          nextTick(() => {
            const cacheInstance = cacheRef.current;

            if (typeof key === 'undefined') {
              cacheInstance.delete(activeKey);
              disabledKeysRef.current.add(activeKey);
              bumpCacheRevision();
              return;
            }

            const targets = Array.isArray(key) ? key : [key];
            let touched = false;
            let disabledActive = false;

            targets.forEach(item => {
              touched = cacheInstance.delete(item) || touched;
              if (item === activeKey) {
                disabledActive = true;
                disabledKeysRef.current.add(item);
              }
            });

            if (touched || disabledActive) {
              bumpCacheRevision();
            }
          });
        },
        [activeKey, bumpCacheRevision],
      );

      const destroyOther = useCallback(
        (key?: string) => {
          nextTick(() => {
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
              bumpCacheRevision();
            }
          });
        },
        [activeKey, bumpCacheRevision],
      );

      const destroyAll = useCallback(() => {
        nextTick(() => {
          const cacheInstance = cacheRef.current;

          cacheInstance.clear();
          disabledKeysRef.current.clear();
          disabledKeysRef.current.add(activeKey);
          bumpCacheRevision();
        });
      }, [activeKey, bumpCacheRevision]);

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

      const rendered = useMemo(() => {
        const nodes: ReactNode[] = [];
        const cacheInstance = cacheRef.current;
        // Touch cacheRevision so the memo recomputes when cache mutations occur.
        void cacheRevision;

        for (const [key, entry] of cacheInstance.entries()) {
          const isActive = key === activeKey;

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
      }, [activeKey, cacheRevision]);

      return (
        <>
          {rendered}
          {!shouldCacheActive ? children : null}
        </>
      );
    },
  ),
);

KeepAlive.displayName = 'KeepAlive';
