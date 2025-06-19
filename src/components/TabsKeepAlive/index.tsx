import React, { ReactNode, memo } from "react";
import {
  TabsKeepAliveProvider,
  useTabsKeepAlive,
  ActivityItem,
} from "../TabsKeepAliveContext";
import { Tabs, TabsProps } from "../Tabs";
import KeepAlive, { KeepAliveProps } from "../KeepAlive";

export interface TabsKeepAliveProps extends Omit<TabsProps, 'className' | 'style'> {
  // TabsKeepAlive 特有的 props
  activities?: ActivityItem[];
  activeKey?: string;

  // KeepAlive 相关 props
  keepAliveProps?: Omit<KeepAliveProps, 'activeCacheKey' | 'aliveRef' | 'children'>;

  // 渲染相关
  children?: ReactNode;

  // 样式相关
  className?: string;
  style?: React.CSSProperties;
  contentClassName?: string;
  contentStyle?: React.CSSProperties;
}

// 内部组件，用于访问 Context
const TabsKeepAliveContent = memo(function TabsKeepAliveContent({
  keepAliveProps = {},
  children,
  contentClassName = "",
  contentStyle = {},
  ...tabsProps
}: Omit<TabsKeepAliveProps, 'activities' | 'activeKey'>) {
  console.log('TabsKeepAliveContent render')
  const {
    activeKey,
    aliveRef,
  } = useTabsKeepAlive();

  return (
    <div className={`tabs-keepalive ${tabsProps.className || ''}`} style={tabsProps.style}>
      <Tabs {...tabsProps} />

      <KeepAlive
        {...keepAliveProps}
        activeCacheKey={activeKey}
        aliveRef={aliveRef}
      >
        {children}
      </KeepAlive>
    </div>
  );
})

TabsKeepAliveContent.displayName = 'TabsKeepAliveContent'

export const TabsKeepAlive = memo(function TabsKeepAlive({
  activities,
  activeKey,
  ...props
}: TabsKeepAliveProps) {
  console.log('TabsKeepAlive render')
  return (
    <TabsKeepAliveProvider defaultActiveKey={activeKey} defaultActivities={activities}>
      <TabsKeepAliveContent {...props} />
    </TabsKeepAliveProvider>
  );
})

TabsKeepAlive.displayName = 'TabsKeepAlive'

// 导出相关 hooks 和工具函数
export function useActivity() {
  const context = useTabsKeepAlive();

  return {
    ...context,

    // 便捷方法（与原有 API 保持一致）
    addTab: (activity: Omit<ActivityItem, 'timeStamp'>) => {
      context.pushTab(activity);
    },

    switchTab: (key: string) => {
      context.clickTab(key);
    },

    closeOtherTabs: (keepKey?: string) => {
      context.closeOthersTab(keepKey);
    },

    closeAllTabs: () => {
      context.closeAll();
    },

    getTabByKey: (key: string) => {
      return context.tabs.find(item => item.key === key);
    },

    getActiveTab: () => {
      return context.tabs.find(item => item.key === context.activeKey);
    },
  };
}

export default TabsKeepAlive;