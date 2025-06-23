// 核心组件
export { KeepAlive } from './components/KeepAlive';
export type { KeepAliveProps, KeepAliveRef } from './components/KeepAlive';

// Router 集成
export { KeepAliveOutlet } from './components/KeepaliveOutlet';

// Context
export { KeepAliveProvider, useKeepAliveContext } from './components/KeepAliveContext';
export type { IKeepAliveContext, KeepAliveProviderProps } from './components/KeepAliveContext';

// Hooks
export { useActivated, useDeactivated, useKeepAlive } from './hooks';
