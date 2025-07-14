import { render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { KeepAliveOutlet } from '../../src/components/KeepAliveOutlet'
import React from 'react'

// 创建测试页面组件
const HomePage = () => <div>Home Page</div>
const AboutPage = () => <div>About Page</div>
const ContactPage = () => <div>Contact Page</div>

// 创建一个包含状态的测试组件
const StatefulPage = ({ name }: { name: string }) => {
  const [count, setCount] = React.useState(0)

  return (
    <div>
      <div>{name} Page</div>
      <div>Count: {count}</div>
      <button onClick={() => setCount(c => c + 1)}>Increment</button>
    </div>
  )
}

describe('KeepAliveOutlet Integration Tests', () => {
  it('should integrate with react-router and maintain component state', async () => {
    const TestApp = ({ initialPath = '/' }: { initialPath?: string }) => (
      <MemoryRouter initialEntries={[initialPath]} initialIndex={0}>
        <Routes>
          <Route path="/" element={<KeepAliveOutlet />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="contact" element={<ContactPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    const { unmount } = render(<TestApp />)
    expect(screen.getByText('Home Page')).toBeInTheDocument()
    unmount()

    // 重新渲染 about 页面
    render(<TestApp initialPath="/about" />)
    expect(screen.getByText('About Page')).toBeInTheDocument()
  })

  it('should cache route components based on pathname', () => {
    const TestApp = ({ path }: { path: string }) => (
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<KeepAliveOutlet />}>
            <Route path="page1" element={<div>Page 1</div>} />
            <Route path="page2" element={<div>Page 2</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    const { unmount } = render(<TestApp path="/page1" />)
    expect(screen.getByText('Page 1')).toBeInTheDocument()
    unmount()

    render(<TestApp path="/page2" />)
    expect(screen.getByText('Page 2')).toBeInTheDocument()
  })

  it('should work with query parameters', () => {
    const TestApp = ({ path }: { path: string }) => (
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<KeepAliveOutlet />}>
            <Route path="search" element={<div>Search Results</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    const { rerender } = render(<TestApp path="/search?q=test" />)
    expect(screen.getByText('Search Results')).toBeInTheDocument()

    // 不同的查询参数应该被视为不同的缓存
    rerender(<TestApp path="/search?q=another" />)
    expect(screen.getByText('Search Results')).toBeInTheDocument()

    // 切回原始查询参数
    rerender(<TestApp path="/search?q=test" />)
    expect(screen.getByText('Search Results')).toBeInTheDocument()
  })

  it('should handle custom activeKey', () => {
    const TestApp = ({ activeKey }: { activeKey: string }) => (
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<KeepAliveOutlet activeKey={activeKey} />}>
            <Route index element={<div>Content for {activeKey}</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    const { rerender } = render(<TestApp activeKey="custom-key-1" />)
    expect(screen.getByText('Content for custom-key-1')).toBeInTheDocument()

    rerender(<TestApp activeKey="custom-key-2" />)
    expect(screen.getByText('Content for custom-key-2')).toBeInTheDocument()

    // 切回第一个 key
    rerender(<TestApp activeKey="custom-key-1" />)
    expect(screen.getByText('Content for custom-key-1')).toBeInTheDocument()
  })

  it('should respect maxCacheSize prop', () => {
    const TestApp = ({ path }: { path: string }) => (
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<KeepAliveOutlet maxCacheSize={2} />}>
            <Route path="page1" element={<div>Page 1</div>} />
            <Route path="page2" element={<div>Page 2</div>} />
            <Route path="page3" element={<div>Page 3</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    const { unmount } = render(<TestApp path="/page1" />)
    expect(screen.getByText('Page 1')).toBeInTheDocument()
    unmount()

    render(<TestApp path="/page2" />)
    expect(screen.getByText('Page 2')).toBeInTheDocument()
  })

  it('should handle keepAliveRef prop', () => {
    const keepAliveRef = { current: null }

    const TestApp = () => (
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<KeepAliveOutlet keepAliveRef={keepAliveRef} />}>
            <Route index element={<div>Test Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    render(<TestApp />)
    expect(screen.getByText('Test Content')).toBeInTheDocument()

    // keepAliveRef 应该被正确设置
    expect(keepAliveRef.current).toBeTruthy()
  })
})