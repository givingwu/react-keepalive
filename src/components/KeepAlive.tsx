import {
	memo,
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

export interface KeepAliveProps {
		/**
		 * 当前活跃的 key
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

export interface KeepAliveRef {
		/**
		 * 清理指定 key 的缓存
		 */
		clearCache: (key: string) => void;
		/**
		 * 清理所有缓存
		 */
		clearAllCache: () => void;
		/**
		 * 刷新指定 key 的缓存（保持组件状态）
		 */
		refreshCache: (key: string) => void;
		/**
		 * 获取当前缓存的 keys
		 */
		getCacheKeys: () => string[];
		/**
		 * 获取缓存数量
		 */
		getCacheSize: () => number;
	}

interface CacheItem {
	key: string;
	node: ReactNode;
	lastAccessTime: number;
}

export const KeepAlive = memo(
	forwardRef<KeepAliveRef, PropsWithChildren<KeepAliveProps>>(
		(
			{ activeKey, children, maxCacheSize = 20, cleanOnUnmount = true },
			keepAliveRef,
		) => {
			const cacheMap = useRef<Map<string, CacheItem>>(new Map());
			const accessOrder = useRef<string[]>([]);
			// 使用 Map 来保存每个 key 的刷新次数
			const [refreshCount, setRefreshCount] = useState<Map<string, number>>(
				new Map(),
			);

			// 更新缓存项的访问时间和顺序
			const updateAccessOrder = useCallback((key: string) => {
				const index = accessOrder.current.indexOf(key);

				if (index > -1) {
					accessOrder.current.splice(index, 1);
				}
				accessOrder.current.push(key);
			}, []);

			// 清理最老的缓存项
			const cleanOldestCache = useCallback(() => {
				if (accessOrder.current.length > maxCacheSize) {
					const oldestKey = accessOrder.current.shift();

					if (oldestKey) {
						cacheMap.current.delete(oldestKey);
						// 同时清理刷新计数
						setRefreshCount((prev) => {
							const newMap = new Map(prev);
							newMap.delete(oldestKey);
							return newMap;
						});
					}
				}
			}, [maxCacheSize]);

			// 清理指定缓存
			const clearCache = useCallback((key: string) => {
				cacheMap.current.delete(key);
				const index = accessOrder.current.indexOf(key);

				if (index > -1) {
					accessOrder.current.splice(index, 1);
				}

				// 同时清理刷新计数
				setRefreshCount((prev) => {
					const newMap = new Map(prev);
					newMap.delete(key);

					return newMap;
				});
			}, []);

			// 刷新指定缓存（保持组件状态，只更新刷新计数）
			const refreshCache = useCallback(
				(key: string) => {
					const cacheItem = cacheMap.current.get(key);

					if (cacheItem) {
						const now = Date.now();
						// 更新 lastAccessTime 到当前时间
						cacheItem.lastAccessTime = now;
						// 更新访问顺序
						updateAccessOrder(key);
						// 更新刷新计数来触发重新渲染
						setRefreshCount((prev) => {
							const newMap = new Map(prev);
							const currentCount = newMap.get(key) || 0;
							newMap.set(key, currentCount + 1);

							return newMap;
						});
					}
				},
				[updateAccessOrder],
			);

			// 清理所有缓存
			const clearAllCache = useCallback(() => {
				cacheMap.current.clear();
				accessOrder.current = [];
				setRefreshCount(new Map());
			}, []);

			// 暴露 ref 方法
			useImperativeHandle(
				keepAliveRef,
				() => ({
					clearCache,
					clearAllCache,
					refreshCache,
					getCacheKeys: () => Array.from(cacheMap.current.keys()),
					getCacheSize: () => cacheMap.current.size,
				}),
				[clearCache, clearAllCache, refreshCache],
			);

			// 确保当前活跃项始终在缓存中（使用 useMemo 避免重复计算）
			const cacheUpdated = useMemo(() => {
				const now = Date.now();
				const currentCache = cacheMap.current.get(activeKey);

				// 只在 children 真正变化时才更新缓存
				if (!currentCache || currentCache.node !== children) {
					cacheMap.current.set(activeKey, {
						key: activeKey,
						node: children,
						lastAccessTime: now,
					});

					updateAccessOrder(activeKey);
					cleanOldestCache();

					// 初始化刷新计数
					setRefreshCount((prev) => {
						if (!prev.has(activeKey)) {
							const newMap = new Map(prev);
							newMap.set(activeKey, 0);
							return newMap;
						}
						return prev;
					});

					return true;
				} else {
					// 更新访问时间
					currentCache.lastAccessTime = now;
					updateAccessOrder(activeKey);
					return false;
				}
			}, [activeKey, children, updateAccessOrder, cleanOldestCache]);

			// 组件卸载时清理全部缓存
			useEffect(() => {
				return () => {
					if (cleanOnUnmount) {
						clearAllCache();
					}
				};
			}, [cleanOnUnmount, clearAllCache]);

			// 使用 useMemo 优化渲染性能，依赖 refreshCount 状态
			const cachedElements = useMemo(() => {
				return Array.from(cacheMap.current.values()).map(({ key, node }) => {
					const currentRefreshCount = refreshCount.get(key) || 0;
					// 使用 key 和刷新次数组合作为 React key，强制重新渲染
					const cachedKey = `${key}:${currentRefreshCount}`;

					return (
						<Activity
							key={cachedKey}
							mode={key === activeKey ? "visible" : "hidden"}
						>
							{node}
						</Activity>
					);
				});
			}, [activeKey, cacheUpdated, refreshCount]);

			return cachedElements;
		},
	),
);

KeepAlive.displayName = "KeepAlive";
