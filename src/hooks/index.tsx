import { useEffect, useCallback, useMemo } from "react";
import { NavigateOptions, useLocation, useNavigate } from "react-router-dom";
import { useKeepAliveContext } from "@/components/KeepAliveContext";

/**
 * 注册一个回调函数，若路由是 KeepAlive，则在首次挂载和从缓存中激活时调用
 * 时机与 Vue 的 onActivated 相同
 */
export const useActivated = (callback: () => void) => {
	const location = useLocation();
	const { registerActivatedCallback } = useKeepAliveContext();

	const activeKey = useMemo(
		() => location.pathname + location.search,
		[location.pathname, location.search],
	);

	useEffect(() => {
		const unregister = registerActivatedCallback(activeKey, callback);
		return unregister;
	}, [activeKey, callback, registerActivatedCallback]);
};

/**
 * 注册一个回调函数，若路由是 KeepAlive，则在路由卸载和进入缓存时调用
 * 时机与 Vue 的 onDeactivated 相同
 */
export const useDeactivated = (callback: () => void) => {
	const location = useLocation();
	const { registerDeactivatedCallback } = useKeepAliveContext();

	const activeKey = useMemo(
		() => location.pathname + location.search,
		[location.pathname, location.search],
	);

	useEffect(() => {
		const unregister = registerDeactivatedCallback(activeKey, callback);
		return unregister;
	}, [activeKey, callback, registerDeactivatedCallback]);
};

/**
 * 获取路由缓存和控制缓存的方法
 * 提供 destroy / destroyAll / refresh 等方法
 */
export const useKeepAlive = () => {
	const location = useLocation();
	const navigate = useNavigate();
	const { keepAliveRef, activeKey: currentActiveKey } = useKeepAliveContext();

	const activeKey = useMemo(
		() => location.pathname + location.search,
		[location.pathname, location.search],
	);

	const destroy = useCallback(
		(key?: string) => {
			const targetKey = key || activeKey;
			keepAliveRef.current?.clearCache(targetKey);
		},
		[keepAliveRef, activeKey],
	);

	const destroyAll = useCallback(() => {
		keepAliveRef.current?.clearAllCache();
	}, [keepAliveRef]);

	const refresh = useCallback(
		(key?: string, options?: NavigateOptions) => {
			const targetKey = key || activeKey;
			keepAliveRef.current?.clearCache(targetKey);

			// 如果刷新的是当前活跃的路由，则需要重新加载
			if (targetKey === currentActiveKey) {
				navigate(targetKey, {
					...options,
					replace: true,
				});
			}
		},
		[keepAliveRef, activeKey, currentActiveKey],
	);

	const getCacheKeys = useCallback(() => {
		return keepAliveRef.current?.getCacheKeys() || [];
	}, [keepAliveRef]);

	const getCacheSize = useCallback(() => {
		return keepAliveRef.current?.getCacheSize() || 0;
	}, [keepAliveRef]);

	const isActive = useCallback(
		(key?: string) => {
			const targetKey = key || activeKey;
			return targetKey === currentActiveKey;
		},
		[activeKey, currentActiveKey],
	);

	const isCached = useCallback(
		(key?: string) => {
			const targetKey = key || activeKey;
			const cacheKeys = getCacheKeys();
			return cacheKeys.includes(targetKey);
		},
		[activeKey, getCacheKeys],
	);

	return {
		/**
		 * 当前路由的缓存 key
		 */
		activeKey,
		/**
		 * 全局当前活跃的缓存 key
		 */
		currentActiveKey,
		/**
		 * 销毁指定路由的缓存
		 * @param key 缓存 key，不传则销毁当前路由
		 */
		destroy,
		/**
		 * 销毁所有缓存
		 */
		destroyAll,
		/**
		 * 刷新指定路由的缓存
		 * @param key 缓存 key，不传则刷新当前路由
		 */
		refresh,
		/**
		 * 获取所有缓存的 keys
		 */
		getCacheKeys,
		/**
		 * 获取缓存数量
		 */
		getCacheSize,
		/**
		 * 检查指定路由是否为当前活跃路由
		 * @param key 缓存 key，不传则检查当前路由
		 */
		isActive,
		/**
		 * 检查指定路由是否已被缓存
		 * @param key 缓存 key，不传则检查当前路由
		 */
		isCached,
	};
};
