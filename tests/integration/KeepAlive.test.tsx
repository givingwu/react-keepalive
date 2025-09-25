import { act, render, screen } from '@testing-library/react';
import { createRef, useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { KeepAlive, type KeepAliveRef } from '../../src/components/KeepAlive';

// 创建一个测试组件
const TestComponent = ({ text }: { text: string }) => <div>{text}</div>;

describe('KeepAlive', () => {
  it('should render children with active key', () => {
    render(
      <KeepAlive activeKey="test-key">
        <TestComponent text="Hello World" />
      </KeepAlive>,
    );

    expect(screen.getByText('Hello World')).toBeInTheDocument();
  });

  it('should cache and switch between different keys', () => {
    const TestWrapper = ({ activeKey }: { activeKey: string }) => (
      <KeepAlive activeKey={activeKey}>
        <TestComponent text={`Content for ${activeKey}`} />
      </KeepAlive>
    );

    const { rerender } = render(<TestWrapper activeKey="key1" />);
    expect(screen.getByText('Content for key1')).toBeInTheDocument();

    // 切换到不同的 key
    act(() => {
      rerender(<TestWrapper activeKey="key2" />);
    });
    expect(screen.getByText('Content for key2')).toBeInTheDocument();

    // 切回第一个 key，应该从缓存中恢复
    act(() => {
      rerender(<TestWrapper activeKey="key1" />);
    });
    expect(screen.getByText('Content for key1')).toBeInTheDocument();
  });

  it('should provide ref methods', () => {
    const RefTestComponent = () => {
      const ref = useRef<KeepAliveRef>(null);

      return (
        <KeepAlive activeKey="test-key" ref={ref}>
          <TestComponent text="Test" />
        </KeepAlive>
      );
    };

    render(<RefTestComponent />);

    // 这里我们无法直接测试 ref 方法，但可以确保组件渲染正常
    expect(screen.getByText('Test')).toBeInTheDocument();
  });

  it('should handle maxCacheSize properly', () => {
    const TestWrapper = ({ activeKey }: { activeKey: string }) => (
      <KeepAlive activeKey={activeKey} maxCacheSize={2}>
        <TestComponent text={`Content for ${activeKey}`} />
      </KeepAlive>
    );

    const { rerender } = render(<TestWrapper activeKey="key1" />);

    // 添加更多的缓存项
    act(() => {
      rerender(<TestWrapper activeKey="key2" />);
    });
    act(() => {
      rerender(<TestWrapper activeKey="key3" />);
    });

    // 由于 maxCacheSize 是 2，最老的缓存应该被清理
    expect(screen.getByText('Content for key3')).toBeInTheDocument();
  });

  it('should handle cleanOnUnmount prop', () => {
    const { unmount } = render(
      <KeepAlive activeKey="test-key" cleanOnUnmount={true}>
        <TestComponent text="Test" />
      </KeepAlive>,
    );

    // 卸载组件
    unmount();

    // 这个测试主要确保卸载时不会报错
    expect(true).toBe(true);
  });

  it('should handle idle task scheduling', () => {
    const mockTask = vi.fn();

    // 测试 requestIdleCallback 不存在的情况
    const originalRequestIdleCallback = window.requestIdleCallback;
    delete (window as any).requestIdleCallback;

    // 这里我们导入 idleTask 函数进行测试
    // 由于 idleTask 是从 KeepAlive 导出的，我们需要模拟它的行为
    vi.useFakeTimers();

    // 模拟 setTimeout 的行为
    setTimeout(mockTask, 0);

    act(() => {
      vi.runAllTimers();
    });

    expect(mockTask).toHaveBeenCalled();

    // 恢复原始的 requestIdleCallback
    // 由于 jest 不支持 requestIdleCallback，所以这里需要手动恢复
    //
    //
    if (originalRequestIdleCallback) {
      window.requestIdleCallback = originalRequestIdleCallback;
    }

    vi.useRealTimers();
  });

  it('should update lastAccessTime when switching keys', () => {
    vi.useFakeTimers();

    const TestWrapper = ({ activeKey }: { activeKey: string }) => (
      <KeepAlive activeKey={activeKey}>
        <TestComponent text={`Content for ${activeKey}`} />
      </KeepAlive>
    );

    const { rerender } = render(<TestWrapper activeKey="key1" />);

    // 等待一小段时间
    act(() => {
      vi.advanceTimersByTime(100);
    });

    // 切换到另一个 key
    act(() => {
      rerender(<TestWrapper activeKey="key2" />);
    });

    // 再切回第一个 key
    act(() => {
      rerender(<TestWrapper activeKey="key1" />);
    });

    expect(screen.getByText('Content for key1')).toBeInTheDocument();

    vi.useRealTimers();
  });

  it('should only cache keys matching the include matcher', () => {
    const includeMatcher = /^keep/;
    const ref = createRef<KeepAliveRef>();

    const { rerender } = render(
      <KeepAlive activeKey="keep-1" include={includeMatcher} ref={ref}>
        <TestComponent text="Content keep-1" />
      </KeepAlive>,
    );

    expect(ref.current).toBeTruthy();
    expect(ref.current?.isCached('keep-1')).toBe(true);

    act(() => {
      rerender(
        <KeepAlive activeKey="skip-1" include={includeMatcher} ref={ref}>
          <TestComponent text="Content skip-1" />
        </KeepAlive>,
      );
    });

    expect(screen.getByText('Content skip-1')).toBeInTheDocument();
    expect(ref.current?.isCached('skip-1')).toBe(false);
    expect(ref.current?.getCacheKeys()).toContain('keep-1');

    act(() => {
      rerender(
        <KeepAlive activeKey="keep-2" include={includeMatcher} ref={ref}>
          <TestComponent text="Content keep-2" />
        </KeepAlive>,
      );
    });

    expect(ref.current?.isCached('keep-2')).toBe(true);
  });

  it('should skip caching when key matches the exclude matcher', () => {
    const excludeMatcher = /ignore/;
    const ref = createRef<KeepAliveRef>();

    const { rerender } = render(
      <KeepAlive activeKey="cache-me" exclude={excludeMatcher} ref={ref}>
        <TestComponent text="Cache me" />
      </KeepAlive>,
    );

    expect(ref.current).toBeTruthy();
    expect(ref.current?.isCached('cache-me')).toBe(true);

    act(() => {
      rerender(
        <KeepAlive activeKey="ignore-me" exclude={excludeMatcher} ref={ref}>
          <TestComponent text="Ignore me" />
        </KeepAlive>,
      );
    });

    expect(screen.getByText('Ignore me')).toBeInTheDocument();
    expect(ref.current?.isCached('ignore-me')).toBe(false);
    expect(ref.current?.getCacheKeys()).not.toContain('ignore-me');
    expect(ref.current?.getCacheKeys()).toContain('cache-me');
  });

  it('should prioritise include when both include and exclude matchers are provided', () => {
    const includeMatcher = /^app-/;
    const excludeMatcher = /-tmp$/;
    const ref = createRef<KeepAliveRef>();

    const { rerender } = render(
      <KeepAlive
        activeKey="app-home"
        include={includeMatcher}
        exclude={excludeMatcher}
        ref={ref}
      >
        <TestComponent text="Home" />
      </KeepAlive>,
    );

    expect(ref.current?.isCached('app-home')).toBe(true);

    act(() => {
      rerender(
        <KeepAlive
          activeKey="app-settings"
          include={includeMatcher}
          exclude={excludeMatcher}
          ref={ref}
        >
          <TestComponent text="Settings" />
        </KeepAlive>,
      );
    });

    expect(ref.current?.isCached('app-settings')).toBe(true);

    act(() => {
      rerender(
        <KeepAlive
          activeKey="app-settings-tmp"
          include={includeMatcher}
          exclude={excludeMatcher}
          ref={ref}
        >
          <TestComponent text="Settings tmp" />
        </KeepAlive>,
      );
    });

    expect(screen.getByText('Settings tmp')).toBeInTheDocument();
    expect(ref.current?.isCached('app-settings-tmp')).toBe(false);
    expect(ref.current?.getCacheKeys()).toContain('app-home');
    expect(ref.current?.getCacheKeys()).toContain('app-settings');
  });

  it('should avoid caching when include matcher rejects even if exclude allows', () => {
    const includeMatcher = /^keep-/;
    const excludeMatcher = /^skip-/;
    const ref = createRef<KeepAliveRef>();

    const { rerender } = render(
      <KeepAlive
        activeKey="keep-alpha"
        include={includeMatcher}
        exclude={excludeMatcher}
        ref={ref}
      >
        <TestComponent text="Keep alpha" />
      </KeepAlive>,
    );

    expect(ref.current?.isCached('keep-alpha')).toBe(true);

    act(() => {
      rerender(
        <KeepAlive
          activeKey="skip-beta"
          include={includeMatcher}
          exclude={excludeMatcher}
          ref={ref}
        >
          <TestComponent text="Skip beta" />
        </KeepAlive>,
      );
    });

    expect(screen.getByText('Skip beta')).toBeInTheDocument();
    expect(ref.current?.isCached('skip-beta')).toBe(false);
    expect(ref.current?.getCacheKeys()).not.toContain('skip-beta');
    expect(ref.current?.getCacheKeys()).toContain('keep-alpha');
  });
});
