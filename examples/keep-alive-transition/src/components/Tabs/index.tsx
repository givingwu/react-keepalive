import React, {
  type CSSProperties,
  type MouseEvent,
  memo,
  type ReactNode,
  useCallback,
  useMemo,
} from 'react';
import { type ActivityItem, useTabsKeepAlive } from './Context';

export interface TabItemProps {
  item: ActivityItem;
  active: boolean;
  loading?: boolean;
  onSelect: (key: string) => void;
  onClose?: (key: string, e: MouseEvent) => void;
  className?: string;
  style?: CSSProperties;
  closeIcon?: ReactNode;
  children?: ReactNode;
}

export interface TabsProps {
  className?: string;
  style?: CSSProperties;
  tabBarClassName?: string;
  tabBarStyle?: CSSProperties;
  tabItemClassName?: string;
  tabItemStyle?: CSSProperties;
  activeTabClassName?: string;
  activeTabStyle?: CSSProperties;
  closeIcon?: ReactNode;
  renderTabItem?: (props: TabItemProps) => ReactNode;
  renderTabBar?: (
    tabBarProps: {
      children: ReactNode;
      className?: string;
      style?: CSSProperties;
    },
    DefaultTabBar: React.ComponentType<unknown>,
  ) => ReactNode;
  onTabClick?: (key: string, item: ActivityItem) => void;
  onTabClose?: (key: string, item: ActivityItem) => void;
  showCloseIcon?: boolean;
  maxTabWidth?: number;
  minTabWidth?: number;
}

// 默认的标签项组件
export const TabItem = memo(function TabItem({
  item,
  active,
  loading,
  onSelect,
  onClose,
  className = '',
  style = {},
  closeIcon,
  children,
}: TabItemProps) {
  const handleClick = useCallback(() => {
    onSelect(item.key);
  }, [item.key, onSelect]);

  const handleClose = useCallback(
    (e: MouseEvent) => {
      e.stopPropagation();
      onClose?.(item.key, e);
    },
    [item.key, onClose],
  );

  const baseClassName = `tab-item ${active ? 'tab-item-active' : ''} ${className}`;
  const baseStyle: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '8px 16px',
    cursor: 'pointer',
    borderBottom: active ? '2px solid #1890ff' : '2px solid transparent',
    backgroundColor: active ? '#f0f0f0' : 'transparent',
    userSelect: 'none',
    ...style,
  };

  return (
    <div
      className={baseClassName}
      style={baseStyle}
      onClick={handleClick}
      data-tab-key={item.key}
    >
      {children || (
        <>
          <span
            className="tab-label"
            style={{ marginRight: item.closable ? '8px' : '0' }}
          >
            {item.label}
            {loading && (
              <span className="tab-loading" style={{ marginLeft: '4px' }}>
                ⏳
              </span>
            )}
          </span>
          {item.closable && (
            <span
              className="tab-close"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                backgroundColor: 'rgba(0, 0, 0, 0.1)',
                fontSize: '12px',
                lineHeight: '1',
              }}
              onClick={handleClose}
            >
              {closeIcon || '×'}
            </span>
          )}
        </>
      )}
    </div>
  );
});

TabItem.displayName = 'TabItem';

// 默认的标签栏组件
export const TabBar = memo(function TabBar({
  children,
  className = '',
  style = {},
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const baseStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    borderBottom: '1px solid #d9d9d9',
    backgroundColor: '#fff',
    overflow: 'hidden',
    ...style,
  };

  return (
    <div className={`tab-bar ${className}`} style={baseStyle}>
      {children}
    </div>
  );
});

TabBar.displayName = 'TabBar';

export const Tabs = memo(function Tabs({
  className = '',
  style = {},
  tabBarClassName = '',
  tabBarStyle = {},
  tabItemClassName = '',
  tabItemStyle = {},
  activeTabClassName = '',
  activeTabStyle = {},
  closeIcon,
  renderTabItem,
  renderTabBar,
  onTabClick,
  onTabClose,
  showCloseIcon = true,
  maxTabWidth = 200,
  minTabWidth = 80,
}: TabsProps) {
  const { tabs, isPending, activeKey, clickTab, closeTab } = useTabsKeepAlive();

  const handleTabSelect = useCallback(
    (key: string) => {
      clickTab(key);

      const item = tabs.find(tab => tab.key === key);

      if (item) {
        onTabClick?.(key, item);
      }
    },
    [clickTab, tabs, onTabClick],
  );

  const handleTabClose = useCallback(
    (key: string, e: MouseEvent) => {
      e.stopPropagation();
      const item = tabs.find(tab => tab.key === key);

      if (item) {
        onTabClose?.(key, item);
      }
      closeTab(key);
    },
    [tabs, onTabClose, closeTab],
  );

  // 渲染标签项
  const renderTabItems = useCallback(() => {
    console.log('tabs: ', tabs);
    return tabs.map(item => {
      const isActive = item.key === activeKey;
      const itemClassName = `${tabItemClassName} ${isActive ? activeTabClassName : ''}`;
      const itemStyle = {
        ...tabItemStyle,
        ...(isActive ? activeTabStyle : {}),
        maxWidth: `${maxTabWidth}px`,
        minWidth: `${minTabWidth}px`,
      };

      console.log('isActive && isPending: ', isActive, isPending);

      const tabItemProps: TabItemProps = {
        item,
        active: isActive,
        loading: isActive && isPending,
        onSelect: handleTabSelect,
        onClose: showCloseIcon && item.closable ? handleTabClose : undefined,
        className: itemClassName,
        style: itemStyle,
        closeIcon,
      };

      if (renderTabItem) {
        return renderTabItem(tabItemProps);
      }

      return <TabItem key={item.key} {...tabItemProps} />;
    });
  }, [tabs]);

  const tabBarProps = useMemo(
    () => ({
      children: renderTabItems(),
      className: tabBarClassName,
      style: tabBarStyle,
    }),
    [renderTabItems, tabBarClassName, tabBarStyle],
  );
  const tabBar = renderTabBar ? (
    renderTabBar(tabBarProps, TabBar as React.ComponentType<unknown>)
  ) : (
    <TabBar {...tabBarProps} />
  );

  return (
    <div className={`tabs ${className}`} style={style}>
      {tabBar}
    </div>
  );
});

Tabs.displayName = 'Tabs';

export default Tabs;
