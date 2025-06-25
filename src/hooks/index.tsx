import { useEffect, useCallback, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useKeepAliveContext } from "../components/KeepAliveContext";

/**
 * useActiveEffect
 * @description 类似 useEffect 的 API，但针对 KeepAlive 组件的激活/失活生命周期
 * @param onActivated 激活时的回调函数
 * @returns 返回一个用于注册失活回调的函数
 *
 * 使用方式：
 * ```tsx
 * useActiveEffect(() => {
 *   // 激活时的逻辑
 *   console.log('组件激活');
 *
 *   return () => {
 *     // 失活时的清理逻辑
 *     console.log('组件失活');
 *   };
 * });
 * ```
 */
export const useActiveEffect = (onActivated: React.EffectCallback) => {
	const location = useLocation();
	const {
		activeKey: currentActiveKey,
		registerActivatedCallback,
		registerDeactivatedCallback,
	} = useKeepAliveContext();

	const activeKey = useMemo(
		() => location.pathname + location.search,
		[location.pathname, location.search],
	);

	// 首次挂载时立即执行（如果当前路由是活跃的）
	useEffect(() => {
		let onDeactivated: ReturnType<React.EffectCallback> = undefined;
		let unregisterActivatedCallback: ReturnType<React.EffectCallback> =
			undefined;
		let unregisterDeactivatedCallback: ReturnType<React.EffectCallback> =
			undefined;

		if (activeKey === currentActiveKey) {
			setTimeout(() => {
				onDeactivated = onActivated();
				unregisterActivatedCallback = registerActivatedCallback(
					activeKey,
					onActivated,
				);

				// 如果返回的 onDeactivated 是个函数
				if (typeof onDeactivated === "function") {
					unregisterDeactivatedCallback = registerDeactivatedCallback(
						activeKey,
						onDeactivated,
					);
				}
			});

			return () => {
				if (typeof onDeactivated === "function") {
					onDeactivated();
				}
				unregisterActivatedCallback?.();
				unregisterDeactivatedCallback?.();
			};
		}
	}, [activeKey, currentActiveKey]);
};

/**
 * useKeepAlive
 * @description 获取路由缓存和控制缓存的方法，提供 destroy / destroyAll / refresh 等方法
 */
export const useKeepAlive = () => {
	const { keepAliveRef, activeKey } = useKeepAliveContext();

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
		(key?: string) => {
			const targetKey = key || activeKey;
			keepAliveRef.current?.refreshCache(targetKey);
		},
		[keepAliveRef, activeKey],
	);

	const getCacheKeys = useCallback(() => {
		return keepAliveRef.current?.getCacheKeys() || [];
	}, [keepAliveRef]);

	const getCacheSize = useCallback(() => {
		return keepAliveRef.current?.getCacheSize() || 0;
	}, [keepAliveRef]);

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
		 * 全局当前活跃的缓存 key
		 */
		activeKey,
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
		 * 刷新指定路由的缓存（保持组件状态）
		 * @param key 缓存 key，不传则刷新当前路由
		 */
		refresh,
		/**
		 * 检查指定路由是否已被缓存
		 * @param key 缓存 key，不传则检查当前路由
		 */
		isCached,
		/**
		 * 获取所有缓存的 keys
		 */
		getCacheKeys,
		/**
		 * 获取缓存数量
		 */
		getCacheSize,
	};
};
