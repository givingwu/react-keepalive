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
			const [revision, bumpRevision] = useReducer((count) => count + 1, 0);

			const cache = cacheRef.current;
			const cachedEntry = cache.peek(activeKey);

			if (!cachedEntry) {
				cache.set(activeKey, { key: activeKey, node: children });
			} else if (cachedEntry.node !== children) {
				cache.set(activeKey, { key: activeKey, node: children });
			} else {
				cache.get(activeKey);
			}

			useEffect(() => {
				if (cacheRef.current.setCapacity(maxCacheSize)) {
					bumpRevision();
				}
			}, [maxCacheSize, bumpRevision]);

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

					if (cacheRef.current.get(target)) {
						bumpRevision();
					}
				},
				[activeKey, bumpRevision],
			);

			const destroy = useCallback(
				(key?: string | string[]) => {
					const cacheInstance = cacheRef.current;

					if (typeof key === "undefined") {
						if (cacheInstance.delete(activeKey)) {
							bumpRevision();
						}

						return;
					}

					const targets = Array.isArray(key) ? key : [key];
					let touched = false;

					targets.forEach((item) => {
						touched = cacheInstance.delete(item) || touched;
					});

					if (touched) {
						bumpRevision();
					}
				},
				[activeKey, bumpRevision],
			);

			const destroyOther = useCallback(
				(key?: string) => {
					const cacheInstance = cacheRef.current;
					const target = key ?? activeKey;
					let touched = false;

					Array.from(cacheInstance.keysIterable()).forEach((existingKey) => {
						if (existingKey !== target) {
							cacheInstance.delete(existingKey);
							touched = true;
						}
					});

					if (touched) {
						bumpRevision();
					}
				},
				[activeKey, bumpRevision],
			);

			const destroyAll = useCallback(() => {
				const cacheInstance = cacheRef.current;
				if (cacheInstance.size() > 0) {
					cacheInstance.clear();
					bumpRevision();
				}
			}, [bumpRevision]);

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
				const entries = Array.from(cacheRef.current.entries());

				for (const [key, entry] of entries) {
					const isActive = key === activeKey;

					nodes.push(
						<Suspense key={key} fallback={null}>
							{isActive ? (
								entry.node
							) : (
								<SuspenseOffscreen>{entry.node}</SuspenseOffscreen>
							)}
						</Suspense>,
					);
				}

				return nodes;
			}, [activeKey, revision]);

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
