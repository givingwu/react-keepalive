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
 * KeepAlive 缓存组件
 */
export const KeepAlive = forwardRef<
	KeepAliveRef,
	PropsWithChildren<KeepAliveProps>
>(function KeepAlive(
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
	 * 删除缓存项
	 */
	const removeCacheItem = useCallback((key: string) => {
		// 1. 通过 key 删除缓存
		cacheMap.current.delete(key);
		// 2. 并执行重新渲染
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
			const targetKey = key || activeKey;
			const cacheKeys = Array.isArray(targetKey) ? targetKey : [targetKey];

			for (const key of cacheKeys) {
				removeCacheItem(key);
			}
		},
		[activeKey, removeCacheItem],
	);
	/**
	 * 清理所有缓存
	 */
	const destroyAll = useCallback(() => {
		// clear static cache
		cacheMap.current.clear();
		// rerender state
		setRefreshCount(new Map());
	}, []);
	/**
	 * 清理所有除 key 之外的其他缓存
	 */
	const destroyOther = useCallback(
		(key?: string) => {
			const targetKey = key || activeKey;
			const cacheKeys = getCacheKeys();
			const destroyKeys = cacheKeys.filter((key) => key !== targetKey);

			destroy(destroyKeys);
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
		[],
	);

	// 组件卸载时清理全部缓存
	useEffect(() => {
		return () => {
			if (cleanOnUnmount) {
				destroyAll();
			}
		};
	}, [cleanOnUnmount, destroyAll]);

	// 确保当前活跃项始终在缓存中（使用 useMemo 避免重复计算）
	const cacheUpdated = useMemo(() => {
		const now = Date.now();
		const currentCache = cacheMap.current.get(activeKey);

		/**
		 * - 如果缓存不存在，或者缓存节点与当前节点不相同，则更新缓存
		 * - 如果缓存存在，且缓存节点与当前节点相同，则不更新缓存
		 * - 如果缓存存在，则更新访问时间，并返回 false
		 */
		if (!currentCache) {
			// 只在 children 真正变化时才更新缓存
			// 有新的节点进来且 children 发生了改变
			cacheMap.current.set(activeKey, {
				key: activeKey,
				node: children,
				lastAccessTime: now,
			});
			// 如果有过时的缓存则清除
			cleanOldestCache();

			return true;
		} else {
			// 非新节点，则更新访问时间
			currentCache.lastAccessTime = now;

			return false;
		}
	}, [activeKey, children, cleanOldestCache]);

	// 使用 useMemo 优化渲染性能，依赖 refreshCount 状态
	const cachedElements = useMemo(() => {
		return Array.from(cacheMap.current.values()).map(({ key, node }) => {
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
	}, [activeKey, cacheUpdated, refreshCount]);

	return cachedElements;
});

KeepAlive.displayName = "KeepAlive";