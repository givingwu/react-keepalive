import { KeepAliveRef } from "@/components/KeepAlive";
import { useKeepAliveContext } from "../components/KeepAliveContext";
import { DependencyList, useEffect, useMemo } from "react";
import { useLocation } from "react-router-dom";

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
export const useActiveEffect = (
	onActivated: React.EffectCallback,
	deps?: DependencyList,
) => {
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
	useEffect(
		() => {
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
		},

		deps && deps.length > 0
			? [activeKey, currentActiveKey, ...deps]
			: [activeKey, currentActiveKey],
	);
};

/**
 * useKeepAliveRef
 * 快捷获取 KeepAliveContext 上下文中的 keepAliveRef
 * @returns
 */
export const useKeepAliveRef = () => {
	const { keepAliveRef } = useKeepAliveContext();

	return keepAliveRef.current as KeepAliveRef;
};