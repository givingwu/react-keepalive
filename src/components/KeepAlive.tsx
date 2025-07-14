import {
	PropsWithChildren,
	ReactNode,
	useEffect,
	useRef,
	useMemo,
	forwardRef,
	useImperativeHandle,
	useCallback,
	useState,
	memo,
	isValidElement,
} from "react";
import { Activity } from "./Activity";

/**
 * 缓存组件的 props
 */
export interface KeepAliveProps {
	/**
	 * 当前活跃的 key，用于标识缓存组件的唯一性，当 activeKey 发生变化时，缓存组件会重新渲染
	 */
	activeKey: string;
	/**
	 * 最大缓存数量，超过后会清理最老的缓存项
	 * @default 10
	 */
	maxCacheSize?: number;
	/**
	 * 是否在组件卸载时清理所有缓存
	 * @default true
	 */
	cleanOnUnmount?: boolean;
}

/**
 * 缓存组件的 ref 方法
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
interface CacheItem {
	/** 缓存 Key  */
	key: string;
	/** 缓存节点 */
	node: ReactNode;
	/** 缓存访问时间 */
	lastAccessTime: number;
}

/**
 * 空闲时执行任务
 * @param task 任务
 */
export const idleTask = (task: () => void) => {
	if ("requestIdleCallback" in window) {
		requestIdleCallback(task);
	} else {
		setTimeout(task, 0);
	}
};

/**
 * 下一个 tick 执行任务
 * @param task 任务
 */
export const nextTick = (task: () => void) => {
	if (typeof queueMicrotask === "function") {
		// 优先使用 queueMicrotask，在微任务队列中执行
		queueMicrotask(task);
	} else if (typeof Promise !== "undefined") {
		// 使用 Promise.resolve().then() 作为 queueMicrotask 的 polyfill
		Promise.resolve().then(task);
	} else {
		// 降级到 setTimeout
		setTimeout(task, 0);
	}
};

/**
 * 判断两个 ReactNode 是否相同
 * @param a 第一个 ReactNode
 * @param b 第二个 ReactNode
 * @returns 是否相同
 */
export const isSameElement = (a: ReactNode, b: ReactNode): boolean => {
	// 处理 null、undefined 情况
	if (a === b) return true;
	if (a == null || b == null) return false;

	// 处理基础类型（string、number、boolean）
	if (typeof a !== "object" || typeof b !== "object") {
		return a === b;
	}

	// 处理 ReactElement
	if (isValidElement(a) && isValidElement(b)) {
		return a.type === b.type && a.key === b.key && Object.is(a.props, b.props);
	}

	// 处理 ReactFragment（数组）
	if (Array.isArray(a) && Array.isArray(b)) {
		if (a.length !== b.length) return false;
		return a.every((item, index) => isSameElement(item, b[index]));
	}

	return false;
};

/**
 * KeepAlive 缓存组件
 */
export const KeepAlive = memo(
	forwardRef<KeepAliveRef, PropsWithChildren<KeepAliveProps>>(
		function KeepAlive(
			{ activeKey, children, maxCacheSize = 20, cleanOnUnmount = true },
			keepAliveRef,
		) {
			/**
			 * 静态的缓存表 Map，用来储存已缓存的节点
			 * @type {Map<string, CacheItem>}
			 */
			const cacheMap = useRef<Map<string, CacheItem>>(new Map());
			/**
			 * 是否已经缓存
			 */
			const isCached = useCallback((key?: string) => {
				const targetKey = key || activeKey;

				return cacheMap.current.has(targetKey);
			}, []);
			/**
			 * 获取当前缓存的 keys
			 */
			const getCacheKeys = useCallback(
				() => Array.from(cacheMap.current.keys()),
				[],
			);
			/**
			 * 获取缓存数量
			 */
			const getCacheSize = useCallback(() => cacheMap.current.size, []);

			/**
			 * 动态的刷新次数 Map，用来保存每个 key 的刷新次数，同时重新刷新 state 并渲染
			 */
			const [refreshCount, setRefreshCount] = useState<Map<string, number>>(
				new Map(),
			);

			/**
			 * 添加缓存项
			 */
			const addCacheItem = useCallback((key: string, node: ReactNode) => {
				const now = Date.now();

				// 添加或更新缓存项
				cacheMap.current.set(key, {
					key,
					node,
					lastAccessTime: now,
				});
				// rerender state
				setRefreshCount((prev) => {
					const newMap = new Map(prev);
					newMap.set(key, 0);

					return newMap;
				});
			}, []);
			/**
			 * 删除缓存项
			 */
			const removeCacheItem = useCallback((key: string) => {
				cacheMap.current.delete(key);
				setRefreshCount((prev) => {
					const newMap = new Map(prev);
					newMap.delete(key);

					return newMap;
				});
			}, []);

			/**
			 * 清理最老的缓存项（基于 lastAccessTime）
			 */
			const cleanOldestCache = useCallback(() => {
				if (cacheMap.current.size > maxCacheSize) {
					// 找到访问时间最早的缓存项
					let oldestKey = "";
					let oldestTime = Number.MAX_SAFE_INTEGER;

					// 使用 Array.from 避免迭代器类型问题
					const entries = Array.from(cacheMap.current.entries());

					for (const [key, item] of entries) {
						if (item.lastAccessTime < oldestTime) {
							oldestTime = item.lastAccessTime;
							oldestKey = key;
						}
					}

					if (oldestKey) {
						removeCacheItem(oldestKey);
					}
				}
			}, [maxCacheSize, removeCacheItem]);

			/**
			 * 刷新指定缓存（保持组件状态，只更新刷新计数）
			 */
			const refresh = useCallback((key?: string) => {
				const targetKey = key || activeKey;
				const cacheItem = cacheMap.current.get(targetKey);

				if (cacheItem) {
					// 更新 lastAccessTime 到当前时间
					cacheItem.lastAccessTime = Date.now();
					// 更新刷新计数来触发重新渲染
					setRefreshCount((prev) => {
						const newMap = new Map(prev);
						const currentCount = newMap.get(targetKey) || 0;
						newMap.set(targetKey, currentCount + 1);

						return newMap;
					});
				}
			}, []);
			/**
			 * 清除缓存
			 */
			const destroy = useCallback(
				(key?: string | string[]) => {
					nextTick(() => {
						const targetKey = key || activeKey;
						const cacheKeys = Array.isArray(targetKey) ? targetKey : [targetKey];

						for (const key of cacheKeys) {
							removeCacheItem(key);
						}
					});
				},
				[activeKey, removeCacheItem],
			);
			/**
			 * 清理所有缓存
			 */
			const destroyAll = useCallback(() => {
				nextTick(() => {
					// clear static cache
					cacheMap.current.clear();
					// clear refresh count state
					setRefreshCount(new Map());
				});
			}, []);
			/**
			 * 清理所有除 key 之外的其他缓存
			 */
			const destroyOther = useCallback(
				(key?: string) => {
					nextTick(() => {
						const targetKey = key || activeKey;
						const cacheKeys = getCacheKeys();
						const destroyKeys = cacheKeys.filter((key) => key !== targetKey);

						destroy(destroyKeys);
					});
				},
				[activeKey, destroy],
			);

			// 暴露 ref 方法
			useImperativeHandle(
				keepAliveRef,
				() => ({
					isCached,
					getCacheKeys,
					getCacheSize,
					refresh,
					destroy,
					destroyAll,
					destroyOther,
				}),
				[
					isCached,
					getCacheKeys,
					getCacheSize,
					refresh,
					destroy,
					destroyAll,
					destroyOther,
				],
			);

			// 组件卸载时清理全部缓存
			useEffect(() => {
				return () => {
					if (cleanOnUnmount) {
						destroyAll();
					}
				};
			}, [cleanOnUnmount, destroyAll]);

			// 监听 activeKey 变化，当 activeKey 发生变化且未在缓存中则执行 addCacheItem
			const cachedUpdated = useMemo(() => {
				if (isCached(activeKey)) {
					const currentCache = cacheMap.current.get(activeKey);

					if (currentCache) {
						currentCache.lastAccessTime = Date.now();

						// 如果当前缓存的节点与新的节点不相同，则更新缓存的节点
						if (!isSameElement(currentCache.node, children)) {
							currentCache.node = children;
						}
					}

					return false;
				}

				// 添加缓存项
				addCacheItem(activeKey, children);
				// 清理最老的缓存项
				idleTask(cleanOldestCache);

				return true;
			}, [activeKey, children]);

			// 使用 useMemo 优化渲染性能，依赖 refreshCount 状态
			const cachedElements = useMemo(() => {
				const cacheItems = Array.from(cacheMap.current.values());

				return cacheItems.map(({ key, node }) => {
					// 获取当前节点的刷新次数
					const currentRefreshCount = refreshCount.get(key) || 0;
					// 使用 key 和刷新次数组合作为 React key，强制重新渲染
					return (
						<Activity
							key={`${key}:${currentRefreshCount}`}
							mode={key === activeKey ? "visible" : "hidden"}
						>
							{node}
						</Activity>
					);
				});
			}, [activeKey, refreshCount, cachedUpdated]);

			return cachedElements;
		},
	),
	(
		prevProps: PropsWithChildren<KeepAliveProps>,
		nextProps: PropsWithChildren<KeepAliveProps>,
	) => {
		return (
			prevProps.activeKey === nextProps.activeKey &&
			isSameElement(prevProps.children, nextProps.children) &&
			prevProps.maxCacheSize === nextProps.maxCacheSize &&
			prevProps.cleanOnUnmount === nextProps.cleanOnUnmount
		);
	},
);

KeepAlive.displayName = "KeepAlive";