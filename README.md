# KeepAlive 路由缓存系统

基于 React Router v6 的路由缓存解决方案，提供类似 Vue `<keep-alive>` 的功能。

## 🚀 快速开始

### 1. 基础设置

在你的路由布局中使用 `KeepAliveOutlet` 替换 `<Outlet />`：

```tsx
import { KeepAliveOutlet } from '@/components/Activity';

export default function Layout() {
  return (
    <div>
      <nav>
        {/* 导航栏 */}
      </nav>
      <main>
        {/* 使用 KeepAliveOutlet 替换 <Outlet /> */}
        <KeepAliveOutlet />
      </main>
    </div>
  );
}
```

### 2. 在组件中使用生命周期 Hooks

```tsx
import { useActivated, useDeactivated, useKeepAlive } from '@/components/Activity';

export default function MyPage() {
  const { destroy, refresh, getCacheKeys } = useKeepAlive();

  // 组件激活时调用（首次加载 + 从缓存恢复）
  useActivated(() => {
    console.log('页面被激活了！');
    // 可以在这里刷新数据、重新订阅事件等
  });

  // 组件失活时调用（切换到其他路由时）
  useDeactivated(() => {
    console.log('页面被缓存了！');
    // 可以在这里保存状态、取消订阅等
  });

  const handleRefresh = () => {
    // 刷新当前页面缓存
    refresh();
  };

  const handleDestroy = () => {
    // 销毁当前页面缓存
    destroy();
  };

  return (
    <div>
      <h1>我的页面</h1>
      <button onClick={handleRefresh}>刷新页面</button>
      <button onClick={handleDestroy}>清除缓存</button>
    </div>
  );
}
```

## 📚 API 参考

### Hooks

#### `useActivated(callback: () => void)`

注册激活回调函数，在以下时机调用：
- 组件首次加载时
- 从缓存中恢复时

```tsx
useActivated(() => {
  console.log('组件被激活');
  // 刷新数据
  fetchData();
});
```

#### `useDeactivated(callback: () => void)`

注册失活回调函数，在以下时机调用：
- 路由切换离开时
- 组件被缓存时

```tsx
useDeactivated(() => {
  console.log('组件被缓存');
  // 保存状态
  saveState();
});
```

#### `useKeepAlive()`

返回缓存控制方法：

```tsx
const {
  activeKey,        // 当前路由的缓存 key
  currentActiveKey, // 全局当前活跃的缓存 key
  destroy,          // 销毁指定路由缓存
  destroyAll,       // 销毁所有缓存
  refresh,          // 刷新指定路由缓存
  getCacheKeys,     // 获取所有缓存 keys
  getCacheSize,     // 获取缓存数量
  isActive,         // 检查是否为当前活跃路由
  isCached,         // 检查是否已被缓存
} = useKeepAlive();
```

### 组件

#### `<KeepAliveOutlet />`

用于替换 `<Outlet />`，提供路由缓存功能：

```tsx
<KeepAliveOutlet />
```

#### `<KeepAlive>`

底层缓存组件，通常不需要直接使用：

```tsx
<KeepAlive activeKey="unique-key" maxCacheSize={10}>
  {children}
</KeepAlive>
```

**Props:**
- `activeKey: string` - 当前活跃的缓存键
- `maxCacheSize?: number` - 最大缓存数量（默认 20）
- `cleanOnUnmount?: boolean` - 组件卸载时是否清理缓存（默认 true）

## 🎯 使用场景

### 1. 表单页面缓存

```tsx
function FormPage() {
  const [formData, setFormData] = useState({});

  useActivated(() => {
    // 从缓存恢复时，数据会自动保留
    console.log('表单页面激活，数据已保留');
  });

  useDeactivated(() => {
    // 离开时自动保存到缓存
    console.log('表单页面缓存，数据已保存');
  });

  return (
    <form>
      <input
        value={formData.name}
        onChange={e => setFormData({...formData, name: e.target.value})}
      />
      {/* 用户填写的内容会被自动缓存 */}
    </form>
  );
}
```

### 2. 列表页面滚动位置保持

```tsx
function ListPage() {
  const scrollRef = useRef<HTMLDivElement>(null);

  useActivated(() => {
    // 恢复滚动位置
    console.log('列表页面激活，滚动位置已恢复');
  });

  useDeactivated(() => {
    // 滚动位置会自动保存在组件状态中
    console.log('列表页面缓存');
  });

  return (
    <div ref={scrollRef}>
      {/* 列表内容，滚动位置会被保持 */}
    </div>
  );
}
```

### 3. 缓存管理页面

```tsx
function CacheManager() {
  const { getCacheKeys, getCacheSize, destroy, destroyAll } = useKeepAlive();
  const [cacheKeys, setCacheKeys] = useState<string[]>([]);

  useEffect(() => {
    setCacheKeys(getCacheKeys());
  }, []);

  return (
    <div>
      <h2>缓存管理 (共 {getCacheSize()} 个)</h2>
      {cacheKeys.map(key => (
        <div key={key}>
          <span>{key}</span>
          <button onClick={() => destroy(key)}>删除</button>
        </div>
      ))}
      <button onClick={destroyAll}>清空所有缓存</button>
    </div>
  );
}
```

## 🛠️ 高级配置

### 自定义缓存键

默认情况下，缓存键为 `pathname + search`，你可以自定义：

```tsx
// 如果需要自定义缓存逻辑，可以直接使用 KeepAlive 组件
function CustomKeepAlive() {
  const location = useLocation();
  const customKey = `${location.pathname}-${userId}`; // 基于用户ID的缓存

  return (
    <KeepAlive activeKey={customKey}>
      <YourComponent />
    </KeepAlive>
  );
}
```

### 配置缓存大小

```tsx
<KeepAlive
  activeKey={activeKey}
  maxCacheSize={5}  // 最多缓存5个页面
  cleanOnUnmount={false}  // 组件卸载时不清理缓存
>
  {children}
</KeepAlive>
```

## ⚠️ 注意事项

1. **缓存键唯一性**: 确保每个需要缓存的路由都有唯一的缓存键
2. **内存管理**: 设置合适的 `maxCacheSize` 避免内存过度使用
3. **副作用清理**: 在 `useDeactivated` 中清理定时器、订阅等副作用
4. **数据更新**: 在 `useActivated` 中处理数据刷新逻辑

## 🔄 与 Vue Keep-Alive 的对比

| 功能 | Vue Keep-Alive | React KeepAlive |
|-----|----------------|-----------------|
| 基础缓存 | ✅ | ✅ |
| 生命周期 | `activated`/`deactivated` | `useActivated`/`useDeactivated` |
| 缓存控制 | `include`/`exclude` | `destroy`/`destroyAll` |
| 最大缓存数 | `max` 属性 | `maxCacheSize` 属性 |
| 手动刷新 | - | `refresh` 方法 |

## Setup

Install the dependencies:

```bash
pnpm install
```

## Get started

Build the library:

```bash
pnpm build
```

Build the library in watch mode:

```bash
pnpm dev
```

## Inspiration

- [keepalive-for-react](https://github.com/irychen/keepalive-for-react)
