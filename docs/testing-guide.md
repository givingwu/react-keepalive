# 测试指南

本文档介绍了 `@feoe/react-keepalive` 库的测试配置和使用方法。

## 🧪 测试框架

我们使用以下技术栈进行测试：

- **Vitest** - 现代、快速的测试框架
- **React Testing Library** - React 组件测试工具
- **@testing-library/jest-dom** - 额外的 DOM 断言
- **JSDOM** - 浏览器环境模拟

## 📋 测试脚本

| 命令 | 描述 |
|------|------|
| `pnpm test` | 运行测试（监视模式） |
| `pnpm test:run` | 运行测试（单次运行） |
| `pnpm test:ui` | 启动测试 UI 界面 |
| `pnpm test:coverage` | 运行测试并生成覆盖率报告 |

## 🏗️ 测试结构

```
tests/
├── setup.ts                    # 测试环境配置
└── integration/                # 集成测试
    ├── KeepAlive.test.tsx      # KeepAlive 组件单元测试
    ├── KeepAliveContext.test.tsx # Context 组件单元测试
    └── KeepAliveOutlet.test.tsx  # KeepAliveOutlet 集成测试

src/components/__tests__/       # 组件单元测试
├── KeepAlive.test.tsx
└── KeepAliveContext.test.tsx
```

## 📝 测试覆盖范围

### KeepAlive 组件测试
- ✅ 基本渲染功能
- ✅ 缓存和切换机制
- ✅ maxCacheSize 限制
- ✅ cleanOnUnmount 属性
- ✅ 定时器处理
- ✅ ref 方法验证

### KeepAliveContext 测试
- ✅ Context 值提供
- ✅ 错误边界处理
- ✅ 激活/失活回调注册
- ✅ 回调错误处理
- ✅ 回调注销机制
- ✅ activeKey 变化响应

### KeepAliveOutlet 集成测试
- ✅ React Router 集成
- ✅ 路径切换缓存
- ✅ 查询参数处理
- ✅ 自定义 activeKey
- ✅ maxCacheSize 配置
- ✅ keepAliveRef 传递

## 🔧 配置文件

### vitest.config.ts
```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts']
  }
})
```

### tests/setup.ts
- 配置 jest-dom 扩展
- 模拟浏览器 API (matchMedia, ResizeObserver, IntersectionObserver)
- 设置全局测试清理

## 🔀 Git Hooks

为了保证代码质量，我们配置了 Git Hooks：

### Pre-push Hook
在每次 `git push` 前自动运行测试：

```json
{
  "simple-git-hooks": {
    "pre-push": "pnpm test:run"
  }
}
```

如果测试失败，push 操作将被阻止。

### 跳过 Hook
如需临时跳过测试：
```bash
SKIP_SIMPLE_GIT_HOOKS=1 git push
```

## 🚀 运行测试

### 开发模式
```bash
pnpm test
```
这会启动监视模式，文件改动时自动重新运行测试。

### CI/CD 模式
```bash
pnpm test:run
```
单次运行所有测试，适用于持续集成环境。

### 查看覆盖率
```bash
pnpm test:coverage
```
生成测试覆盖率报告到 `coverage/` 目录。

### 可视化界面
```bash
pnpm test:ui
```
打开浏览器界面查看测试结果和调试信息。

## 🎯 编写新测试

### 单元测试示例
```typescript
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { MyComponent } from '../MyComponent'

describe('MyComponent', () => {
  it('should render correctly', () => {
    render(<MyComponent />)
    expect(screen.getByText('Hello')).toBeInTheDocument()
  })
})
```

### 集成测试示例
```typescript
import { render } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { KeepAliveOutlet } from '../KeepAliveOutlet'

const TestApp = () => (
  <MemoryRouter initialEntries={['/']}>
    <Routes>
      <Route path="/" element={<KeepAliveOutlet />}>
        <Route index element={<div>Home</div>} />
      </Route>
    </Routes>
  </MemoryRouter>
)
```

## 💡 最佳实践

1. **测试隔离** - 每个测试应该独立运行
2. **清晰命名** - 测试名称应该描述测试的内容
3. **模拟依赖** - 使用 vi.fn() 模拟外部依赖
4. **异步处理** - 正确处理异步操作和定时器
5. **覆盖边界** - 测试错误情况和边界条件

## 🐛 故障排除

### 常见问题

**定时器相关错误**
```
Timers are not mocked. Try calling "vi.useFakeTimers()" first.
```
解决方案：在测试开始时调用 `vi.useFakeTimers()`，结束时调用 `vi.useRealTimers()`

**React 警告**
```
Warning: A suspended resource finished loading inside a test
```
这些警告不影响测试结果，是 React 在测试环境中的正常行为。

**路由测试问题**
使用 `MemoryRouter` 进行路由测试，避免直接操作浏览器历史。

## 📊 持续改进

- 定期检查测试覆盖率
- 添加性能测试
- 集成端到端测试
- 监控测试执行时间
- 更新测试工具版本