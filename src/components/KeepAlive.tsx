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
} from "react";
import { Activity } from "./Activity";

export interface KeepAliveProps {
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
		 * 刷新指定 key 的缓存
		 */
		refreshCache: (key: string) => void;
		/**
		 * 清理指定 key 的缓存
		 */
		clearCache: (key: string) => void;
		/**
		 * 清理所有缓存
		 */
		clearAllCache: () => void;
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
			ref,
		) => {
			const cacheMap = useRef<Map<string, CacheItem>>(new Map());
			const accessOrder = useRef<string[]>([]);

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
					}
				}
			}, [maxCacheSize]);

			// 刷新指定缓存
			const refreshCache = useCallback((key: string) => {
				const currentCache = cacheMap.current.get(key);

				if (currentCache) {
					currentCache.lastAccessTime = Date.now();
					updateAccessOrder(key);
				}
			}, []);

			// 清理指定缓存
			const clearCache = useCallback((key: string) => {
				cacheMap.current.delete(key);
				const index = accessOrder.current.indexOf(key);
				if (index > -1) {
					accessOrder.current.splice(index, 1);
				}
			}, []);

			// 清理所有缓存
			const clearAllCache = useCallback(() => {
				cacheMap.current.clear();
				accessOrder.current = [];
			}, []);

			// 暴露 ref 方法
			useImperativeHandle(
				ref,
				() => ({
					refreshCache,
					clearCache,
					clearAllCache,
					getCacheKeys: () => Array.from(cacheMap.current.keys()),
					getCacheSize: () => cacheMap.current.size,
				}),
				[clearCache, clearAllCache],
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
					return true;
				} else {
					// 更新访问时间
					currentCache.lastAccessTime = now;
					updateAccessOrder(activeKey);
					return false;
				}
			}, [activeKey, children, updateAccessOrder, cleanOldestCache]);

			// 组件卸载时清理缓存
			useEffect(() => {
				return () => {
					if (cleanOnUnmount) {
						clearAllCache();
					}
				};
			}, [cleanOnUnmount, clearAllCache]);

			// 使用 useMemo 优化渲染性能
			const cachedElements = useMemo(() => {
				return Array.from(cacheMap.current.values()).map(({ key, node }) => (
					<Activity key={key} mode={key === activeKey ? "visible" : "hidden"}>
						{node}
					</Activity>
				));
			}, [activeKey, cacheUpdated]); // 依赖 cacheUpdated 确保缓存变化时重新渲染

			return <>{cachedElements}</>;
		},
	),
);

KeepAlive.displayName = "KeepAlive";
