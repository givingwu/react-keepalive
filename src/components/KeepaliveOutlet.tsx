import { createRef, memo, useMemo } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { KeepAlive, type KeepAliveProps, type KeepAliveRef } from './KeepAlive';
import {
  type KeepAliveContextRef,
  KeepAliveProvider,
} from './KeepAliveContext';

export interface KeepAliveOutletProps extends Partial<KeepAliveProps> {
  keepAliveRef?: KeepAliveContextRef;
}

/**
 * KeepAliveOutlet - KeepAlive 的 react-router-dom 实现
 * - keepAliveRef 可以通过外部传递，否则会在 KeepAliveOutlet 内部初始化一个
 * - keepAliveRef 外部传递的场景取决于是否会在 KeepAliveOutlet 外部的上下文中使用，比如外部的 Tabs
 * - keepAliveRef 未通过外部传递的场景则只能在 KeepAliveProvider 包裹的内部组件中使用
 */
export const KeepAliveOutlet = memo(function KeepAliveOutlet({
  keepAliveRef,
  activeKey,
  ...props
}: KeepAliveOutletProps) {
  const outlet = useOutlet();
  const location = useLocation();
  const internalAliveRef = useMemo(() => createRef<KeepAliveRef | null>(), []);
  const finalAliveRef = useMemo(
    () => keepAliveRef ?? internalAliveRef,
    [internalAliveRef, keepAliveRef],
  );
  const finalActiveKey = useMemo(
    () => activeKey || location.pathname + location.search,
    [activeKey, location.pathname, location.search],
  );

  return (
    <KeepAliveProvider
      keepAliveRef={finalAliveRef as KeepAliveContextRef}
      activeKey={finalActiveKey}
    >
      <KeepAlive ref={finalAliveRef} activeKey={finalActiveKey} {...props}>
        {outlet}
      </KeepAlive>
    </KeepAliveProvider>
  );
});

KeepAliveOutlet.displayName = 'KeepAliveOutlet';
