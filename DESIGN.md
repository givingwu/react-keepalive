## ⚛️ 设计

因为在多 tabs 中的 react-router-dom 会同步渲染变量路径，导致页面渲染性能直线下降，当页面被缓存了 N 个时，时间复杂度由 1 变成 n，给客户端体验带来了很大的性能负担。细节见 [🐛 Bug Report: Route Re-rendering Multiple Times in React Router when opened KeepAlive mode](https://github.com/remix-run/react-router/issues/13832).

而如何中止 react 的渲染，降低渲染的时间复杂度，优化渲染性能，是亟待解决的问题。通过 research 我们发现 React 18 之后的 Concurrent mode 下的 [React.Suspense](https://zh-hans.react.dev/reference/react/Suspense) 提供了内置的解决方案。

基于 Suspense 的实现方案，通过巧妙利用 React 18 的并发特性，实现了高性能的路由级组件缓存，为复杂的多标签页应用提供了优雅的解决方案。

## 🎯 核心设计目标

1. **性能优化**：解决多标签页场景下 React Router 的 O(n) 渲染复杂度问题
2. **状态保持**：缓存组件状态，避免重复初始化和数据丢失
3. **生命周期管理**：提供激活/失活生命周期，支持精确的资源管理
4. **开发体验**：提供类似原生 React 的 API 设计，降低学习成本
5. **性能监控**：内置性能追踪机制，可观测的渲染性能指标

## 🏗️ 架构设计

### 核心模块架构

```
┌─────────────────────────────────────────────────────────┐
│                   应用层 (Application)                    │
├─────────────────────────────────────────────────────────┤
│ KeepAliveOutlet  │  Tabs Integration  │  User Components │
├─────────────────────────────────────────────────────────┤
│                   API 层 (API Layer)                     │
├─────────────────────────────────────────────────────────┤
│ useActiveEffect  │  useKeepAliveRef  │  useKeepAliveContext │
├─────────────────────────────────────────────────────────┤
│                   缓存层 (Cache Layer)                    │
├─────────────────────────────────────────────────────────┤
│      KeepAlive       │     KeepAliveProvider            │
├─────────────────────────────────────────────────────────┤
│                   控制层 (Control Layer)                  │
├─────────────────────────────────────────────────────────┤
│      Activity        │       Switcher                  │
├─────────────────────────────────────────────────────────┤
│                   渲染层 (Render Layer)                   │
├─────────────────────────────────────────────────────────┤
│              React Suspense + Promise                  │
└─────────────────────────────────────────────────────────┘
```

### 数据流设计

```
用户路由切换 → KeepAliveOutlet → KeepAlive 缓存管理 → Activity 状态控制 → Switcher 渲染控制
      ↓                ↓              ↓               ↓               ↓
 location 变化 → activeKey 更新 → 缓存节点创建/复用 → mode 切换 → Promise 挂起/恢复
```

## 🔧 核心技术实现

### 1. Suspense 挂起机制

基于 React 18 Concurrent Mode 的核心渲染控制实现：

```typescript
// Switcher.tsx - 核心挂起控制
if (mode === "hidden") {
  if (resolveRef.current === null) {
    promiseRef.current = new Promise<void>(
      (resolve) => (resolveRef.current = resolve)
    );
  }
  
  const promise = promiseRef.current!;
  if ("use" in React && typeof React.use === "function") {
    // React 19+ 使用 React.use
    (React.use as <T>(promise: Promise<T>) => T)(promise);
  } else {
    // React 18 使用 throw promise
    throw promise;
  }
}
```

**工作原理**：
- **挂起机制**：组件抛出 Promise 时，Suspense 捕获并暂停子树渲染，展示 fallback
- **与 Fiber 协作**：
  - 抛出 Promise 的 Fiber 节点被标记为挂起状态
  - Scheduler 中断当前渲染，将控制权交还浏览器
  - Promise resolve 后重新调度渲染
- **状态转换**：`visible` ↔ `hidden` 状态通过 Promise 的创建 / 解决实现

### 2. 缓存管理策略

#### LRU (Least Recently Used) 缓存淘汰

```typescript
interface CacheItem {
  key: string;           // 缓存键
  node: ReactNode;       // 缓存的 React 节点
  lastAccessTime: number; // 最后访问时间
}

// 基于访问时间的缓存清理
const cleanOldestCache = useCallback(() => {
  if (cacheMap.current.size > maxCacheSize) {
    let oldestKey = "";
    let oldestTime = Number.MAX_SAFE_INTEGER;
    
    for (const [key, item] of cacheMap.current.entries()) {
      if (item.lastAccessTime < oldestTime) {
        oldestTime = item.lastAccessTime;
        oldestKey = key;
      }
    }
    
    if (oldestKey) {
      removeCacheItem(oldestKey);
    }
  }
}, [maxCacheSize, removeCacheItem]);
```

#### 智能缓存更新

```typescript
const cacheUpdated = useMemo(() => {
  const now = Date.now();
  const currentCache = cacheMap.current.get(activeKey);
  
  if (!currentCache || currentCache.node !== children) {
    // 只在 children 真正变化时才更新缓存
    cacheMap.current.set(activeKey, {
      key: activeKey,
      node: children,
      lastAccessTime: now,
    });
    
    cleanOldestCache();
    return true;
  } else {
    // 非新节点，只更新访问时间
    currentCache.lastAccessTime = now;
    return false;
  }
}, [activeKey, children, cleanOldestCache]);
```

### 3. 生命周期管理

#### 双重生命周期设计

```typescript
export const useActiveEffect = (
  onActivated: React.EffectCallback,
  deps?: DependencyList,
) => {
  useEffect(() => {
    let onDeactivated: ReturnType<React.EffectCallback> = undefined;
    
    if (activeKey === currentActiveKey) {
      setTimeout(() => {
        // 激活回调
        onDeactivated = onActivated();
        
        // 注册回调管理
        const unregisterActivated = registerActivatedCallback(activeKey, onActivated);
        const unregisterDeactivated = typeof onDeactivated === "function" 
          ? registerDeactivatedCallback(activeKey, onDeactivated)
          : undefined;
          
        return () => {
          if (typeof onDeactivated === "function") {
            onDeactivated();
          }
          unregisterActivated?.();
          unregisterDeactivated?.();
        };
      });
    }
  }, deps ? [activeKey, currentActiveKey, ...deps] : [activeKey, currentActiveKey]);
};
```

**执行时机对比**：

| 生命周期阶段 | useEffect | useActiveEffect |
|------------|-----------|-----------------|
| 组件首次挂载 | ✅ 执行 | ✅ 执行（如果是激活状态） |
| 从缓存恢复 | ❌ 不执行 | ✅ 执行激活回调 |
| 组件失活 | ❌ 不执行 | ✅ 执行失活回调 |
| 组件销毁 | ✅ 清理函数执行 | ✅ 清理函数执行 |

### 4. 性能优化策略

#### 渲染优化

```typescript
// 使用 useMemo 避免不必要的重新渲染
const cachedElements = useMemo(() => {
  return Array.from(cacheMap.current.values()).map(({ key, node }) => {
    const currentRefreshCount = refreshCount.get(key) || 0;
    return (
      <Activity
        key={`${key}:${currentRefreshCount}`}
        mode={key === activeKey ? "visible" : "hidden"}
      >
        {node}
      </Activity>
    );
  });
}, [activeKey, cacheUpdated, refreshCount]);
```

#### 并发模式优化

```typescript
// 支持 React.use (React 19+) 和 throw promise (React 18)
if ("use" in React && typeof React.use === "function") {
  (React.use as <T>(promise: Promise<T>) => T)(promise);
} else {
  throw promise;
}
```

### 5. React Router 集成

#### 自动路由键生成

```typescript
const KeepAliveOutlet = ({ keepAliveRef, activeKey, ...props }) => {
  const outlet = useOutlet();
  const location = useLocation();
  
  // 自动生成路由键
  const finalActiveKey = useMemo(
    () => activeKey || location.pathname + location.search,
    [activeKey, location.pathname, location.search]
  );

  return (
    <KeepAliveProvider keepAliveRef={finalAliveRef} activeKey={finalActiveKey}>
      <KeepAlive ref={finalAliveRef} activeKey={finalActiveKey} {...props}>
        {outlet}
      </KeepAlive>
    </KeepAliveProvider>
  );
};
```

## 📊 性能特性

### 渲染复杂度优化

- **传统 React Router**: O(n) - 所有路由组件同时渲染
- **使用 KeepAlive**: O(1) - 只渲染当前激活组件，其他组件挂起

### 内存管理

- **LRU 缓存淘汰**：自动清理最久未使用的缓存
- **可配置缓存大小**：`maxCacheSize` 参数控制内存占用
- **手动缓存控制**：支持 `refresh`、`destroy`、`destroyAll` 等精细化控制


## 🚀 发展方向

基于 `TODO.md` 和代码分析，项目的发展方向包括：

### 1. 渐进式加载优化
- **`isPending` 状态支持**：集成 React 18 `useTransition` 提供加载状态
- **`startTransition` 集成**：平滑的路由切换动画
- **流式渲染支持**：服务端渲染场景下的增量内容显示

### 2. 智能预加载
- **`requestIdleCallback` 集成**：在浏览器空闲时预加载资源
- **路由预测**：基于用户行为预测可能访问的路由
- **资源预取**：提前加载可能需要的代码和数据
