import { render, act, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { useRef } from 'react';
import { KeepAliveProvider } from '../../src/components/KeepAliveContext';
import { useActiveEffect } from '../../src/hooks';
import { KeepAlive, KeepAliveRef } from '../../src/components/KeepAlive';

// 测试组件
const TestComponent = ({ onActivated, deps }: { onActivated: () => (() => void) | void; deps?: any[] }) => {
  useActiveEffect(() => {
    return onActivated();
  }, deps);

  return <div>Test</div>;
};

// 自定义 wrapper 来提供必要的上下文
const Wrapper = ({ children, initialPath, activeKey }: { children: React.ReactNode; initialPath: string; activeKey: string }) => {
  const ref = useRef<KeepAliveRef>(null);

  return (
    <MemoryRouter initialEntries={[initialPath]}>
      <KeepAliveProvider activeKey={activeKey} keepAliveRef={ref}>
        <KeepAlive activeKey={activeKey} ref={ref}>
          {children}
        </KeepAlive>
      </KeepAliveProvider>
    </MemoryRouter>
  );
};

const TestWrapper = ({ activeKey, onActivated }: { activeKey: string; onActivated: () => (() => void) | void }) => (
  <Wrapper initialPath="/test" activeKey={activeKey}>
    <TestComponent onActivated={onActivated} />
  </Wrapper>
);

describe('useActiveEffect', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('It should call the callback when the component is activated', () => {
    const activatedSpy = vi.fn();
    const cleanupSpy = vi.fn();

    activatedSpy.mockReturnValue(cleanupSpy);

    const { unmount } = render(<TestWrapper activeKey="/test" onActivated={activatedSpy} />);

    act(() => {
      vi.runAllTimers();
    });

    expect(activatedSpy).toHaveBeenCalledTimes(1);
    expect(cleanupSpy).not.toHaveBeenCalled();

    unmount();
    expect(cleanupSpy).toHaveBeenCalledTimes(1);
  });

  it('It should call the cleanup function when the component is deactivated', () => {
    const activatedSpy = vi.fn();
    const cleanupSpy = vi.fn();

    activatedSpy.mockReturnValue(cleanupSpy);

    const { rerender, unmount } = render(
      <TestWrapper activeKey="/test" onActivated={activatedSpy} />
    );

    act(() => {
      vi.runAllTimers();
    });

    expect(activatedSpy).toHaveBeenCalledTimes(1);

    // 模拟失活：改变 activeKey
    rerender(
      <TestWrapper activeKey="/other" onActivated={activatedSpy} />
    );

    act(() => {
      vi.runAllTimers();
    });

    expect(cleanupSpy).toHaveBeenCalledTimes(1);
    expect(activatedSpy).toHaveBeenCalledTimes(1); // 不应该再次激活

    unmount();
  });

  it('It should call the callback again when the component is reactivated', () => {
    const activatedSpy = vi.fn();
    const cleanupSpy = vi.fn();

    activatedSpy.mockReturnValue(cleanupSpy);

    const { rerender } = render(
      <TestWrapper activeKey="/test" onActivated={activatedSpy} />
    );

    act(() => {
      vi.runAllTimers();
    });

    expect(activatedSpy).toHaveBeenCalledTimes(1);

    // 失活
    rerender(
      <TestWrapper activeKey="/other" onActivated={activatedSpy} />
    );

    act(() => {
      vi.runAllTimers();
    });

    expect(cleanupSpy).toHaveBeenCalledTimes(1);

    // 重新激活
    rerender(
      <TestWrapper activeKey="/test" onActivated={activatedSpy} />
    );

    act(() => {
      vi.runAllTimers();
    });

    expect(activatedSpy).toHaveBeenCalledTimes(2);
  });

  it('It should call the callback again when the dependencies change', () => {
    const activatedSpy = vi.fn();
    const cleanupSpy = vi.fn();

    activatedSpy.mockReturnValue(cleanupSpy);

    const { rerender, unmount } = render(<TestWrapper activeKey="/test" onActivated={activatedSpy} />);

    act(() => {
      vi.runAllTimers();
    });

    expect(activatedSpy).toHaveBeenCalledTimes(1);

    // 改变依赖
    rerender(
      <TestWrapper activeKey="/test-1" onActivated={activatedSpy} />
    );

    act(() => {
      vi.runAllTimers();
    });

    // 切换到另一个 key
    rerender(<TestWrapper activeKey="/other" onActivated={activatedSpy} />);

    // 再切回第一个 key
    rerender(<TestWrapper activeKey="/test" onActivated={activatedSpy} />);

    // 卸载组件
    unmount();

    expect(cleanupSpy).toHaveBeenCalledTimes(2);
    expect(activatedSpy).toHaveBeenCalledTimes(1);
  });

  it('It should not call the callback when the activeKey does not match', () => {
    const activatedSpy = vi.fn();

    render(
      <TestWrapper activeKey="/other" onActivated={activatedSpy} />
    );

    act(() => {
      vi.runAllTimers();
    });

    expect(activatedSpy).not.toHaveBeenCalled();
  });
});
