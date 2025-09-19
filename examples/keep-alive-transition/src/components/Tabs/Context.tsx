import type { KeepAliveOutletProps, KeepAliveRef } from '@feoe/react-keepalive';
import {
  createContext,
  memo,
  type PropsWithChildren,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * ActivityItem 接口定义
 */
export interface ActivityItem {
  key: string;
  timeStamp: string;
  label: string;
  path: string;
  search?: string;
  closable?: boolean;
  keepAlive?: boolean;
}

/**
 * TabsKeepAlive Context 接口
 */
export interface TabsKeepAliveContextType {
  // Tab 相关状态 - 与 useActivities 保持一致的命名
  isPending: boolean;
  tabs: ActivityItem[];
  activeKey: string;
  aliveRef: RefObject<KeepAliveRef | null>;

  // 核心操作方法 - 与 useActivities API 保持一致
  clickTab: (key: string) => void;
  pushTab: (pathOrTab: string | Omit<ActivityItem, 'timeStamp'>) => void;
  closeTab: (path?: string) => void;
  refreshTab: (path?: string) => void;
  closeOthersTab: (path?: string) => void;
  closeAll: () => void;
  closeLeft: (path: string) => void;
  closeRight: (path: string) => void;
  handleSort: (activeId: string, overId: string) => void;
  updateTitleByKey: (newTitle: string, key: string) => void;
}

export const TabsKeepAliveContext =
  createContext<TabsKeepAliveContextType | null>(null);

export interface TabsKeepAliveProviderProps extends KeepAliveOutletProps {
  defaultActiveKey?: string;
  defaultActivities?: ActivityItem[];
}

export const TabsKeepAliveProvider = memo(function TabsKeepAliveProvider({
  children,
  keepAliveRef,
  defaultActiveKey = '',
  defaultActivities = [],
}: PropsWithChildren<TabsKeepAliveProviderProps>) {
  const navigate = useNavigate();
  const [isPending, startTransition] = useTransition();
  const [tabs, setTabs] = useState<ActivityItem[]>(defaultActivities);

  const location = useLocation();
  const activeKey = useMemo(
    () => defaultActiveKey || location.pathname + location.search,
    [defaultActiveKey, location],
  );

  useEffect(() => {
    startTransition(() => {
      setTabs((prev: ActivityItem[]) => {
        const filtered = prev.filter(tab => tab.keepAlive);
        const currentTab = filtered.find(tab => tab.key === activeKey);

        if (!currentTab) {
          // add new tab
          const newTab: ActivityItem = {
            label: activeKey,
            closable: true,
            keepAlive: true,
            path: activeKey,
            search: location.search,
            key: activeKey,
            timeStamp: new Date().getTime().toString(),
          };

          return [...filtered, newTab];
        }

        return filtered;
      });
    });
  }, [activeKey]);
  // clickTab - 切换标签
  const clickTab = useCallback((key: string) => {
    navigate(key);
  }, []);

  // pushTab - 添加新标签
  const pushTab = useCallback(
    (pathOrTab: string | Omit<ActivityItem, 'timeStamp'>) => {
      const activity: ActivityItem =
        typeof pathOrTab === 'string'
          ? {
              key: pathOrTab,
              label: pathOrTab,
              path: pathOrTab,
              timeStamp: new Date().toISOString(),
              closable: true,
              keepAlive: true,
            }
          : {
              ...pathOrTab,
              timeStamp: new Date().toISOString(),
            };

      setTabs(prev => {
        const exists = prev.find(item => item.key === activity.key);

        if (exists) {
          // 如果已存在，更新时间戳和其他信息
          const newTabs = prev.map(item =>
            item.key === activity.key
              ? { ...item, ...activity, timeStamp: new Date().toISOString() }
              : item,
          );
          return newTabs;
        }
        const newTabs = [...prev, activity];
        return newTabs;
      });
    },
    [],
  );

  // closeTab - 关闭标签
  const closeTab = useCallback(
    (path?: string) => {
      const targetKey = path || activeKey;

      setTabs(prev => {
        const newTabs = prev.filter(item => item.key !== targetKey);

        if (newTabs.length > 0) {
          navigate(newTabs[newTabs.length - 1].key);
        }

        return newTabs;
      });

      // 同时从 KeepAlive 中销毁
      keepAliveRef?.current?.destroy(targetKey);
    },
    [activeKey, keepAliveRef, navigate],
  );

  // refreshTab - 刷新标签
  const refreshTab = useCallback(
    (path?: string) => {
      const targetKey = path || activeKey;
      keepAliveRef?.current?.refresh(targetKey);
    },
    [activeKey],
  );

  // closeOthersTab - 关闭其他标签
  const closeOthersTab = useCallback(
    (path?: string) => {
      const targetKey = path || activeKey;

      setTabs(prev => {
        const newTabs = prev.filter(item => item.key === targetKey);
        return newTabs;
      });

      // 从 KeepAlive 中销毁其他标签
      keepAliveRef?.current?.destroyOther(targetKey);
    },
    [activeKey],
  );

  // closeAll - 关闭所有标签
  const closeAll = useCallback(() => {
    setTabs([]);
    keepAliveRef?.current?.destroyAll();
  }, []);

  // closeLeft - 关闭左侧标签
  const closeLeft = useCallback((path: string) => {
    const targetIndex = tabs.findIndex(item => item.key === path);

    if (targetIndex > 0) {
      const leftTabs = tabs.slice(0, targetIndex);
      const leftKeys = leftTabs.map(item => item.key);

      setTabs(prev => {
        const newTabs = prev.slice(targetIndex);
        return newTabs;
      });

      if (leftKeys.length > 0) {
        keepAliveRef?.current?.destroy(leftKeys);
      }
    }
  }, []);

  // closeRight - 关闭右侧标签
  const closeRight = useCallback((path: string) => {
    const targetIndex = tabs.findIndex(item => item.key === path);

    if (targetIndex !== -1 && targetIndex < tabs.length - 1) {
      const rightTabs = tabs.slice(targetIndex + 1);
      const rightKeys = rightTabs.map(item => item.key);

      setTabs(prev => {
        const newTabs = prev.slice(0, targetIndex + 1);
        return newTabs;
      });

      if (rightKeys.length > 0) {
        keepAliveRef?.current?.destroy(rightKeys);
      }
    }
  }, []);

  // handleSort - 处理拖拽排序
  const handleSort = useCallback((activeId: string, overId: string) => {
    setTabs(prev => {
      const activeIndex = prev.findIndex(item => item.key === activeId);
      const overIndex = prev.findIndex(item => item.key === overId);

      if (activeIndex !== -1 && overIndex !== -1) {
        const newTabs = [...prev];
        const [removed] = newTabs.splice(activeIndex, 1);

        newTabs.splice(overIndex, 0, removed);

        return newTabs;
      }

      return prev;
    });
  }, []);

  // updateTitleByKey - 更新标签标题
  const updateTitleByKey = useCallback((newTitle: string, key: string) => {
    setTabs(prev => {
      const newTabs = prev.map(item =>
        item.key === key ? { ...item, label: newTitle } : item,
      );
      return newTabs;
    });
  }, []);

  const contextValue: TabsKeepAliveContextType = useMemo(
    () => ({
      tabs,
      isPending,
      activeKey,
      aliveRef: keepAliveRef,
      clickTab,
      pushTab,
      closeTab,
      refreshTab,
      closeOthersTab,
      closeAll,
      closeLeft,
      closeRight,
      handleSort,
      updateTitleByKey,
    }),
    [tabs, isPending, activeKey],
  );

  return (
    <TabsKeepAliveContext.Provider value={contextValue}>
      {children}
    </TabsKeepAliveContext.Provider>
  );
});

TabsKeepAliveProvider.displayName = 'TabsKeepAliveProvider';

/**
 * 使用 TabsKeepAlive Context 的 Hook
 */
export function useTabsKeepAlive() {
  const context = useContext(TabsKeepAliveContext);

  if (!context) {
    throw new Error(
      'useTabsKeepAlive must be used within a TabsKeepAliveProvider',
    );
  }

  return context;
}

export default TabsKeepAliveContext;
