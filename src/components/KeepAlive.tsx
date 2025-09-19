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
	useRef,
	useState,
} from "react";
import { LRUCache } from "../lru-cache";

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
}

const foreverPromise: Promise<never> = new Promise(() => {
	/* intentionally empty */
});

const SuspenseOffscreen = ({ children }: { children: ReactNode }) => {
	void children;
	throw foreverPromise;
};

export const KeepAlive = memo(
	forwardRef<KeepAliveRef, PropsWithChildren<KeepAliveProps>>(
		(
			{ activeKey, children, maxCacheSize = 10, cleanOnUnmount = true },
			ref,
		) => {
			const cacheRef = useRef(new LRUCache<string, CacheEntry>(maxCacheSize));
			const [cacheKeys, setCacheKeys] = useState<string[]>(
				cacheRef.current.keys(),
			);

			const syncRenderedCacheKeys = useCallback(() => {
				setCacheKeys((prev) => {
					const next = cacheRef.current.keys();

					if (
						prev.length === next.length &&
						prev.every((key, idx) => key === next[idx])
					) {
						return prev;
					}

					return next;
				});
			}, []);

			useEffect(() => {
				cacheRef.current.setCapacity(maxCacheSize);
				syncRenderedCacheKeys();
			}, [maxCacheSize, syncRenderedCacheKeys]);

			useEffect(() => {
				const cache = cacheRef.current;
				const existing = cache.peek(activeKey);

				if (existing) {
					if (existing.node !== children) {
						cache.set(activeKey, { key: activeKey, node: children });
					} else {
						cache.get(activeKey);
					}
				} else {
					cache.set(activeKey, { key: activeKey, node: children });
				}

				syncRenderedCacheKeys();
			}, [activeKey, children, syncRenderedCacheKeys]);

			useEffect(() => {
				return () => {
					if (cleanOnUnmount) {
						cacheRef.current.clear();
						syncRenderedCacheKeys();
					}
				};
			}, [cleanOnUnmount, syncRenderedCacheKeys]);

			const refresh = useCallback(
				(key?: string) => {
					const target = key ?? activeKey;
					const cache = cacheRef.current;
					const entry = cache.peek(target);

					if (!entry) return;

					cache.delete(target);
					cache.set(target, entry);
					syncRenderedCacheKeys();
				},
				[activeKey, syncRenderedCacheKeys],
			);

			const destroy = useCallback(
				(key?: string | string[]) => {
					const cache = cacheRef.current;

					if (typeof key === "undefined") {
						if (cache.delete(activeKey)) {
							syncRenderedCacheKeys();
						}

						return;
					}

					const keys = Array.isArray(key) ? key : [key];
					let touched = false;
					keys.forEach((item) => {
						touched = cache.delete(item) || touched;
					});
					if (touched) {
						syncRenderedCacheKeys();
					}
				},
				[activeKey, syncRenderedCacheKeys],
			);

			const destroyOther = useCallback(
				(key?: string) => {
					const cache = cacheRef.current;
					const target = key ?? activeKey;
					const keys = cache.keys();

					let touched = false;
					keys.forEach((item) => {
						if (item !== target) {
							touched = cache.delete(item) || touched;
						}
					});

					if (touched) {
						syncRenderedCacheKeys();
					}
				},
				[activeKey, syncRenderedCacheKeys],
			);

			const destroyAll = useCallback(() => {
				cacheRef.current.clear();
				syncRenderedCacheKeys();
			}, [syncRenderedCacheKeys]);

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
				return cacheKeys.map((key) => {
					const entry = cacheRef.current.peek(key);
					if (!entry) return null;

					const isActive = key === activeKey;

					return (
						<Suspense key={key} fallback={null}>
							{isActive ? (
								entry.node
							) : (
								<SuspenseOffscreen>{entry.node}</SuspenseOffscreen>
							)}
						</Suspense>
					);
				});
			}, [activeKey, cacheKeys]);

			return <>{rendered}</>;
		},
	),
	(prev, next) =>
		prev.activeKey === next.activeKey &&
		prev.maxCacheSize === next.maxCacheSize &&
		prev.cleanOnUnmount === next.cleanOnUnmount &&
		prev.children === next.children,
);

KeepAlive.displayName = "KeepAlive";
