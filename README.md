# React KeepAlive

一个强大的 React 路由缓存组件库，专为 React Router v6+ 设计，提供灵活的页面状态保持和生命周期管理。

## 🚀 特性

- 🔥 **智能生命周期**：`useActiveEffect` 提供类似 `useEffect` 的 API，支持激活/失活回调
- 📦 **轻量级设计**：核心代码精简，性能优异，零依赖冲突
- 🔧 **完整类型支持**：100% TypeScript 编写，提供完整的类型定义
- 🎯 **开箱即用**：`KeepAliveOutlet` 组件，零配置集成路由缓存
- 🔄 **灵活控制**：支持缓存刷新、销毁、状态查询等完整缓存管理
- 📊 **实时监控**：提供缓存数量、状态等实时信息查询
- 🎛️ **可配置**：支持最大缓存数量、清理策略等个性化配置

## 📦 安装

```bash
npm install @feoe/react-keepalive
# 或
yarn add @feoe/react-keepalive
# 或
pnpm add @feoe/react-keepalive
```

## 🔧 API 文档

### 组件 API

#### `KeepAliveOutlet`

路由级别的缓存组件，用于替代 React Router 的 `<Outlet>`。

```tsx
import { KeepAliveOutlet } from '@feoe/react-keepalive';

function Layout() {
  return (
    <div>
      <nav>导航栏</nav>
      <KeepAliveOutlet
        maxCacheSize={20}
        cleanOnUnmount={true}
      />
    </div>
  );
}
```

**Props:**
- `maxCacheSize?: number` - 最大缓存数量，默认 20
- `cleanOnUnmount?: boolean` - 组件卸载时是否清理所有缓存，默认 true

#### `KeepAliveProvider`

缓存上下文提供者，为子组件提供缓存管理功能。

```tsx
import { KeepAliveProvider } from '@feoe/react-keepalive';

function App() {
  return (
    <KeepAliveProvider activeKey="/current-route">
      {/* 子组件 */}
    </KeepAliveProvider>
  );
}
```

#### `KeepAlive`

核心缓存组件，可直接使用进行精细化缓存控制。

```tsx
import { KeepAlive } from '@feoe/react-keepalive';

function CustomKeepAlive() {
  return (
    <KeepAlive activeKey="current-key" maxCacheSize={5}>
      {/* 需要缓存的内容 */}
    </KeepAlive>
  );
}
```

### Hooks API

#### `useActiveEffect(callback)`

类似 `useEffect` 的生命周期管理钩子，专为 KeepAlive 组件设计。

```tsx
import { useActiveEffect } from '@feoe/react-keepalive';

function MyComponent() {
  useActiveEffect(() => {
    console.log('组件被激活');
    
    // 返回清理函数（在组件失活时执行）
    return () => {
      console.log('组件失活，执行清理');
    };
  });
  
  return <div>我的组件</div>;
}
```

**执行时机：**
- 组件首次挂载时立即执行
- 从缓存中恢复时执行
- 返回的清理函数在组件失活时执行

#### `useKeepAlive()`

获取缓存控制方法和状态信息。

```tsx
import { useKeepAlive } from '@feoe/react-keepalive';

function CacheManager() {
  const {
    activeKey,
    destroy,
    destroyAll,
    refresh,
    isCached,
    getCacheKeys,
    getCacheSize
  } = useKeepAlive();

  return (
    <div>
      <p>当前路由: {activeKey}</p>
      <p>缓存数量: {getCacheSize()}</p>
      <button onClick={() => refresh()}>刷新当前页面</button>
      <button onClick={() => destroy()}>销毁当前缓存</button>
      <button onClick={() => destroyAll()}>清空所有缓存</button>
    </div>
  );
}
```

**返回值：**
```typescript
{
  activeKey: string;                    // 当前活跃的缓存 key
  destroy: (key?: string) => void;      // 销毁指定缓存（不传则销毁当前）
  destroyAll: () => void;               // 销毁所有缓存
  refresh: (key?: string) => void;      // 刷新指定缓存（不传则刷新当前）
  isCached: (key?: string) => boolean;  // 检查是否已缓存（不传则检查当前）
  getCacheKeys: () => string[];         // 获取所有缓存 keys
  getCacheSize: () => number;           // 获取缓存数量
}
```

## 🎯 快速开始

### 1. 基础路由缓存

最简单的使用方式，替换 `<Outlet>` 为 `<KeepAliveOutlet>`：

```tsx
import { KeepAliveOutlet } from '@feoe/react-keepalive';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { path: 'home', element: <HomePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'contact', element: <ContactPage /> },
    ],
  },
]);

function Layout() {
  return (
    <div>
      <nav>
        <Link to="/home">首页</Link>
        <Link to="/about">关于</Link>
        <Link to="/contact">联系</Link>
      </nav>
      {/* 使用 KeepAliveOutlet 替代 Outlet */}
      <KeepAliveOutlet maxCacheSize={5} />
    </div>
  );
}

function App() {
  return <RouterProvider router={router} />;
}
```

### 2. 生命周期管理

在需要缓存的页面组件中使用 `useActiveEffect`：

```tsx
import { useActiveEffect, useKeepAlive } from '@feoe/react-keepalive';
import { useState, useRef } from 'react';

function FormPage() {
  const [formData, setFormData] = useState({ name: '', email: '' });
  const [count, setCount] = useState(0);
  const timerRef = useRef<NodeJS.Timeout>();
  const { activeKey, isCached } = useKeepAlive();

  useActiveEffect(() => {
    console.log('页面激活，开始计时器');

    // 启动计时器
    timerRef.current = setInterval(() => {
      setCount(prev => prev + 1);
    }, 1000);

    // 返回清理函数
    return () => {
      console.log('页面失活，清理计时器');
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  });

  return (
    <div>
      <h2>表单页面</h2>
      <p>当前路由: {activeKey}</p>
      <p>是否已缓存: {isCached() ? '是' : '否'}</p>
      <p>计数器: {count} (激活时递增，失活时停止)</p>

      <form>
        <input
          type="text"
          placeholder="姓名"
          value={formData.name}
          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
        />
        <input
          type="email"
          placeholder="邮箱"
          value={formData.email}
          onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
        />
      </form>
    </div>
  );
}
```

### 3. 缓存管理

创建一个缓存管理页面：

```tsx
import { useActiveEffect, useKeepAlive } from '@feoe/react-keepalive';
import { useState } from 'react';

function CacheManagerPage() {
  const [cacheList, setCacheList] = useState<string[]>([]);
  const { 
    activeKey, 
    getCacheKeys, 
    getCacheSize, 
    refresh, 
    destroy, 
    destroyAll 
  } = useKeepAlive();

  const refreshCacheList = () => {
    setCacheList(getCacheKeys());
  };

  useActiveEffect(() => {
    console.log('缓存管理页面激活');
    refreshCacheList();
    
    return () => {
      console.log('缓存管理页面失活');
    };
  });

  return (
    <div>
      <h2>缓存管理中心</h2>
      <p>当前活跃路由: {activeKey}</p>
      <p>总缓存数量: {getCacheSize()}</p>
      
      <div>
        <button onClick={refreshCacheList}>刷新列表</button>
        <button onClick={() => destroyAll()}>清空所有缓存</button>
      </div>
      
      <h3>缓存列表:</h3>
      {cacheList.map(key => (
        <div key={key} style={{ margin: '8px 0', padding: '8px', border: '1px solid #ccc' }}>
          <span>{key}</span>
          <button onClick={() => refresh(key)} style={{ marginLeft: '8px' }}>
            刷新
          </button>
          <button onClick={() => destroy(key)} style={{ marginLeft: '8px' }}>
            删除
          </button>
        </div>
      ))}
    </div>
  );
}
```

## 🎯 使用场景

- **表单页面**：保持用户填写的表单数据，避免意外丢失
- **列表页面**：保持滚动位置、筛选条件、分页状态
- **详情页面**：避免重复网络请求，提升用户体验
- **多标签页应用**：实现标签页之间的快速切换
- **复杂状态管理**：保持组件内部状态，如计时器、WebSocket 连接等

## 🔄 生命周期说明

```
1. 首次进入页面：
   组件挂载 → useEffect 执行 → useActiveEffect 执行

2. 离开页面（进入缓存）：
   useActiveEffect 返回的清理函数执行 → 组件缓存（不销毁）

3. 再次进入页面（从缓存恢复）：
   useActiveEffect 重新执行

4. 缓存被销毁：
   useActiveEffect 返回的清理函数执行 → useEffect 的返回值函数执行 → 组件真正销毁
```

## 📝 示例项目

查看 `examples/keep-alive-transition` 目录中的完整示例，包含：

- 基础 KeepAlive 用法演示
- 表单状态保持示例
- 列表滚动位置保持
- 缓存管理功能展示
- 生命周期钩子使用方法

运行示例：

```bash
cd examples/keep-alive-transition
npm install
npm run dev
```

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

1. Fork 本仓库
2. 创建功能分支：`git checkout -b feature/new-feature`
3. 提交更改：`git commit -am 'Add new feature'`
4. 推送分支：`git push origin feature/new-feature`
5. 提交 Pull Request

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件
