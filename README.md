# React KeepAlive

React 路由缓存组件，支持 React Router v6+。

## 🚀 特性

- 🔥 **生命周期优化**：useActivated 在挂载时立即执行
- 📦 **轻量级**：核心代码精简，性能优异
- 🔧 **类型安全**：完整的 TypeScript 支持
- 🎯 **易于使用**：简单直观的 API 设计
- 🔄 **灵活控制**：支持手动刷新和销毁缓存
- 📊 **状态查询**：可查询缓存状态和数量

## 📦 安装

```bash
npm install @feoe/react-keepalive
# 或
yarn add @feoe/react-keepalive
# 或
pnpm add @feoe/react-keepalive
```

## 🔧 API 文档

### useActivated(callback)

注册激活回调函数，在组件挂载和从缓存恢复时执行。

**参数：**
- `callback: () => void` - 激活时执行的回调函数

**执行时机：**
- 组件首次挂载时立即执行
- 从缓存中恢复时执行

### useDeactivated(callback)

注册失活回调函数，在组件进入缓存状态时执行。

**参数：**
- `callback: () => void` - 失活时执行的回调函数

**执行时机：**
- 路由切换，组件进入缓存状态时

### useKeepAlive()

获取缓存控制方法和状态信息。

**返回值：**
```typescript
{
  activeKey: string;           // 当前路由的缓存 key
  currentActiveKey: string;    // 全局当前活跃的缓存 key
  destroy: (key?: string) => void;     // 销毁指定缓存
  destroyAll: () => void;              // 销毁所有缓存
  refresh: (key?: string, options?: NavigateOptions) => void; // 刷新缓存
  getCacheKeys: () => string[];        // 获取所有缓存 keys
  getCacheSize: () => number;          // 获取缓存数量
  isActive: (key?: string) => boolean; // 检查是否为活跃路由
  isCached: (key?: string) => boolean; // 检查是否已缓存
}
```

## 🎯 使用场景

- **表单页面**：防止用户填写的表单数据丢失
- **列表页面**：保持滚动位置和筛选条件
- **详情页面**：避免重复加载数据
- **多标签页**：实现标签页之间的快速切换

## 📝 示例

查看 `examples/keep-alive-transition` 目录中的完整示例，包含：

- 基础 KeepAlive 用法
- 生命周期 Hooks 示例
- 缓存管理演示
- 表单状态保持
- 列表滚动位置保持

### 使用方法

#### 1. 基础用法

```tsx
import { useActivated, useDeactivated } from 'react-keepalive';

function MyComponent() {
  useActivated(() => {
    console.log('组件被激活了！');
    // 这里会在以下情况执行：
    // 1. 组件首次挂载时
    // 2. 从缓存中恢复时
  });

  useDeactivated(() => {
    console.log('组件被缓存了！');
    // 这里会在组件进入缓存状态时执行
  });

  return <div>我的组件</div>;
}
```

#### 2. 与 useKeepAlive 组合使用

```tsx
import { useKeepAlive, useActivated, useDeactivated } from 'react-keepalive';

function MyComponent() {
  const keepAlive = useKeepAlive();

  useActivated(() => {
    console.log('页面激活了！');
  });

  useDeactivated(() => {
    console.log('页面缓存了！');
  });

  const handleRefresh = () => {
    keepAlive.refresh(); // 刷新当前页面缓存
  };

  const handleDestroy = () => {
    keepAlive.destroy(); // 销毁当前页面缓存
  };

  return (
    <div>
      <p>缓存数量: {keepAlive.getCacheSize()}</p>
      <p>是否已缓存: {keepAlive.isCached() ? '是' : '否'}</p>
      <button onClick={handleRefresh}>刷新缓存</button>
      <button onClick={handleDestroy}>销毁缓存</button>
    </div>
  );
}
```

#### 3. 生命周期执行时机

```tsx
// 组件生命周期时序：
// 1. 首次进入页面：mounted → useActivated 执行
// 2. 离开页面：useDeactivated 执行（组件缓存，不销毁）
// 3. 再次进入页面：useActivated 执行（从缓存恢复）
// 4. 清理缓存：useDeactivated 执行 → 组件真正销毁
```

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 License

MIT
