import { act, render } from '@testing-library/react';
import { type DependencyList, type ReactNode, useRef } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KeepAlive, type KeepAliveRef } from '../../src/components/KeepAlive';
import { KeepAliveProvider } from '../../src/components/KeepAliveContext';
import { useActiveEffect } from '../../src/hooks';

// 测试组件
const TestComponent = ({
  onActivated,
  deps,
}: {
  onActivated: () => (() => void) | undefined;
  deps?: DependencyList;
}) => {
  useActiveEffect(() => {
    const onDeactivated = onActivated();

    return () => {
      if (onDeactivated) {
        onDeactivated();
      }
    };
  }, deps);

  return <div>Test</div>;
};

// 自定义 wrapper 来提供必要的上下文
const Wrapper = ({
  children,
  initialPath,
  activeKey,
}: {
  children: ReactNode;
  initialPath: string;
  activeKey: string;
}) => {
  const ref = useRef<KeepAliveRef | null>(null);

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

const TestWrapper = ({
  activeKey,
  onActivated,
}: {
  activeKey: string;
  onActivated: () => (() => void) | undefined;
}) => (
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

    const { unmount } = render(
      <TestWrapper activeKey="/test" onActivated={activatedSpy} />,
    );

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
      <TestWrapper activeKey="/test" onActivated={activatedSpy} />,
    );

    act(() => {
      vi.runAllTimers();
    });

    expect(activatedSpy).toHaveBeenCalledTimes(1);

    // 模拟失活：改变 activeKey
    act(() => {
      rerender(<TestWrapper activeKey="/other" onActivated={activatedSpy} />);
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

    // 激活 test
    const { rerender } = render(
      <TestWrapper activeKey="/test" onActivated={activatedSpy} />,
    );

    // 执行 timer
    act(() => {
      vi.runAllTimers();
    });

    // activatedSpy 应该被执行 1 次
    expect(activatedSpy).toHaveBeenCalledTimes(1);

    // 失活 test
    rerender(<TestWrapper activeKey="/other" onActivated={activatedSpy} />);

    // 执行 timer
    act(() => {
      vi.runAllTimers();
    });

    // 所以 cleanupSpy 应该被执行 1 次
    expect(cleanupSpy).toHaveBeenCalledTimes(1);

    // 再次渲染 / test
    rerender(<TestWrapper activeKey="/test" onActivated={activatedSpy} />);

    // 重新激活
    act(() => {
      vi.runAllTimers();
    });

    expect(activatedSpy).toHaveBeenCalledTimes(3);
  });

  it('It should call the callback again when the dependencies change', () => {
    const activatedSpy = vi.fn();
    const cleanupSpy = vi.fn();

    activatedSpy.mockReturnValue(cleanupSpy);

    const { rerender, unmount } = render(
      <TestWrapper activeKey="/test" onActivated={activatedSpy} />,
    );

    act(() => {
      vi.runAllTimers();
    });

    expect(activatedSpy).toHaveBeenCalledTimes(1);

    // 改变依赖
    act(() => {
      rerender(<TestWrapper activeKey="/test-1" onActivated={activatedSpy} />);
      vi.runAllTimers();
    });

    // 切换到另一个 key
    act(() => {
      rerender(<TestWrapper activeKey="/other" onActivated={activatedSpy} />);
      vi.runAllTimers();
    });

    // 再切回第一个 key
    act(() => {
      rerender(<TestWrapper activeKey="/test" onActivated={activatedSpy} />);
      vi.runAllTimers();
    });

    // 卸载组件
    unmount();

    expect(cleanupSpy).toHaveBeenCalledTimes(1);
    expect(activatedSpy).toHaveBeenCalledTimes(1);
  });

  it('It should not call the callback when the activeKey does not match', () => {
    const activatedSpy = vi.fn();

    render(<TestWrapper activeKey="/other" onActivated={activatedSpy} />);

    act(() => {
      vi.runAllTimers();
    });

    expect(activatedSpy).not.toHaveBeenCalled();
  });
});
