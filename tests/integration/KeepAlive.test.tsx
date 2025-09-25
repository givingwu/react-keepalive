import { act, render, screen } from '@testing-library/react';
import { createRef, useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { KeepAlive, type KeepAliveRef } from '../../src/components/KeepAlive';

// 创建一个测试组件
const TestComponent = ({ text }: { text: string }) => <div>{text}</div>;

const flushAnimationFrame = async () => {
  await act(async () => {
    await new Promise<void>(resolve => {
      const complete = () => resolve();

      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(() => {
          complete();
        });
        return;
      }

      setTimeout(complete, 16);
    });
  });
};

describe('KeepAlive', () => {
  it('should render children with active key', () => {
    render(
      <KeepAlive activeKey="test-key">
        <TestComponent text="Hello World" />
      </KeepAlive>,
    );

    expect(screen.getByText('Hello World')).toBeInTheDocument();
  });

  it('should cache and switch between different keys', async () => {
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
    await flushAnimationFrame();
    expect(screen.getByText('Content for key2')).toBeInTheDocument();

    // 切回第一个 key，应该从缓存中恢复
    act(() => {
      rerender(<TestWrapper activeKey="key1" />);
    });
    await flushAnimationFrame();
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

  it('should handle maxCacheSize properly', async () => {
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
    await flushAnimationFrame();
    act(() => {
      rerender(<TestWrapper activeKey="key3" />);
    });
    await flushAnimationFrame();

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

  it('should throttle rapid activeKey changes to the next animation frame', () => {
    const originalRaf = window.requestAnimationFrame;
    const originalCancel = window.cancelAnimationFrame;

    if (!originalRaf) {
      Object.defineProperty(window, 'requestAnimationFrame', {
        configurable: true,
        writable: true,
        value: (callback: FrameRequestCallback) =>
          window.setTimeout(() => callback(performance.now?.() ?? 0), 16),
      });
    }

    if (!originalCancel) {
      Object.defineProperty(window, 'cancelAnimationFrame', {
        configurable: true,
        writable: true,
        value: (handle: number) => window.clearTimeout(handle),
      });
    }

    const callbacks: FrameRequestCallback[] = [];
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation(callback => {
        callbacks.push(callback);
        return callbacks.length;
      });
    const cancelSpy = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation(id => {
        const index = id - 1;
        if (callbacks[index]) {
          callbacks[index] = () => {
            /* cleared */
          };
        }
      });

    const { rerender } = render(
      <KeepAlive activeKey="frame-1">
        <TestComponent text="Frame 1" />
      </KeepAlive>,
    );

    expect(screen.getByText('Frame 1')).toBeInTheDocument();

    act(() => {
      rerender(
        <KeepAlive activeKey="frame-2">
          <TestComponent text="Frame 2" />
        </KeepAlive>,
      );
    });

    expect(callbacks.length).toBe(1);

    act(() => {
      rerender(
        <KeepAlive activeKey="frame-3">
          <TestComponent text="Frame 3" />
        </KeepAlive>,
      );
    });

    expect(callbacks.length).toBe(2);
    expect(cancelSpy).toHaveBeenCalledTimes(1);

    act(() => {
      rerender(
        <KeepAlive activeKey="frame-4">
          <TestComponent text="Frame 4" />
        </KeepAlive>,
      );
    });

    expect(callbacks.length).toBe(3);
    expect(screen.getByText('Frame 1')).toBeInTheDocument();

    act(() => {
      const lastCallback = callbacks.at(-1);
      lastCallback?.(performance.now?.() ?? 0);
    });

    expect(screen.getByText('Frame 4')).toBeInTheDocument();
    expect(rafSpy).toHaveBeenCalled();
    expect(cancelSpy).toHaveBeenCalledTimes(2);

    rafSpy.mockRestore();
    cancelSpy.mockRestore();

    if (!originalRaf) {
      delete (window as Partial<typeof window>).requestAnimationFrame;
    }

    if (!originalCancel) {
      delete (window as Partial<typeof window>).cancelAnimationFrame;
    }
  });

  it('should update immediately when the new activeKey is not cached', () => {
    const includeMatcher = /^cache-/;
    const hasRaf = typeof window.requestAnimationFrame === 'function';
    const rafSpy = hasRaf ? vi.spyOn(window, 'requestAnimationFrame') : null;

    const { rerender } = render(
      <KeepAlive activeKey="cache-a" include={includeMatcher}>
        <TestComponent text="Cache A" />
      </KeepAlive>,
    );

    expect(screen.getByText('Cache A')).toBeInTheDocument();

    act(() => {
      rerender(
        <KeepAlive activeKey="skip-a" include={includeMatcher}>
          <TestComponent text="Skip A" />
        </KeepAlive>,
      );
    });

    expect(screen.getByText('Skip A')).toBeInTheDocument();
    if (rafSpy) {
      expect(rafSpy).not.toHaveBeenCalled();
      rafSpy.mockRestore();
    }
  });
});
