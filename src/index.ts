import KeepAlive, { KeepAliveProps, KeepAliveRef, useKeepAliveRef } from "./components/KeepAlive";
import useEffectOnActive from "./hooks/useEffectOnActive";
import useKeepAliveContext from "./hooks/useKeepAliveContext";
import useLayoutEffectOnActive from "./hooks/useLayoutEffectOnActive";
import KeepAliveRouteOutlet from "./components/KeepAliveRouteOutlet";

// 新增 Tabs 相关导出
import { Tabs, TabsProps, TabItemProps } from "./components/Tabs";
import TabsKeepAlive, {
    TabsKeepAliveProps,
} from "./components/TabsKeepAlive";
import {
    TabsKeepAliveProvider,
    TabsKeepAliveProviderProps,
    useTabsKeepAlive,
    ActivityItem,
    TabsKeepAliveContextType,
} from "./components/TabsKeepAliveContext";

/**
 * @deprecated since version 3.0.2. Use `useKeepAliveRef` instead.
 */
const useKeepaliveRef = useKeepAliveRef;

export {
    // 原有导出
    KeepAlive as default,
    KeepAlive,
    useKeepAliveRef,
    useKeepaliveRef,
    useEffectOnActive,
    useLayoutEffectOnActive,
    useKeepAliveContext,
    KeepAliveRouteOutlet,

    // 新增 Tabs 相关导出
    Tabs,
    TabsKeepAlive,
    TabsKeepAliveProvider,
    useTabsKeepAlive,
};

export type {
    // 原有类型
    KeepAliveRef,
    KeepAliveProps,

    // 新增类型
    TabsProps,
    TabItemProps,
    TabsKeepAliveProps,
    TabsKeepAliveProviderProps,
    TabsKeepAliveContextType,
    ActivityItem,
};
