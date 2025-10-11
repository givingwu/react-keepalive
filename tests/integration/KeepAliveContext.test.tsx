/** biome-ignore-all lint/suspicious/noExplicitAny: <it just for testing> */
import { act, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { KeepAliveRef } from '../../src/components/KeepAlive';
import {
  KeepAliveProvider,
  useKeepAliveContext,
} from '../../src/components/KeepAliveContext';

// 创建一个测试组件来使用 context
const TestConsumer = ({
  onActivated,
  onDeactivated,
}: {
  onActivated?: () => void;
  onDeactivated?: () => void;
}) => {
  const { activeKey, registerActivatedCallback, registerDeactivatedCallback } =
    useKeepAliveContext();

  useEffect(() => {
    if (onActivated) {
      return registerActivatedCallback(activeKey, onActivated);
    }
  }, [activeKey, onActivated, registerActivatedCallback]);

  useEffect(() => {
    if (onDeactivated) {
      return registerDeactivatedCallback(activeKey, onDeactivated);
    }
  }, [activeKey, onDeactivated, registerDeactivatedCallback]);

  return <div>Active Key: {activeKey}</div>;
};

describe('KeepAliveContext', () => {
  it('should provide context values', () => {
    const mockRef = { current: null } as React.RefObject<KeepAliveRef>;

    render(
      <KeepAliveProvider activeKey="test-key" keepAliveRef={mockRef}>
        <TestConsumer />
      </KeepAliveProvider>,
    );

    expect(screen.getByText('Active Key: test-key')).toBeInTheDocument();
  });

  it('should throw error when used outside provider', () => {
    const TestComponent = () => {
      try {
        // biome-ignore lint/correctness/useHookAtTopLevel: <explanation>
        useKeepAliveContext();
        return <div>Should not render</div>;
      } catch (error) {
        return <div>Error: {(error as Error).message}</div>;
      }
    };

    render(<TestComponent />);

    expect(
      screen.getByText(
        /useKeepAliveContext must be used within a KeepAliveProvider/,
      ),
    ).toBeInTheDocument();
  });

  it('should register and trigger activated callbacks', () => {
    const mockRef = { current: null } as React.RefObject<KeepAliveRef>;
    const mockCallback = vi.fn();

    const TestComponent = () => {
      const { registerActivatedCallback, triggerActivatedCallbacks } =
        useKeepAliveContext();

      useEffect(() => {
        return registerActivatedCallback('test-key', mockCallback);
      }, [registerActivatedCallback]);

      return (
        <button
          type="button"
          onClick={() => triggerActivatedCallbacks('test-key')}
        >
          Trigger Activated
        </button>
      );
    };

    render(
      <KeepAliveProvider activeKey="test-key" keepAliveRef={mockRef}>
        <TestComponent />
      </KeepAliveProvider>,
    );

    const button = screen.getByText('Trigger Activated');
    button.click();

    expect(mockCallback).toHaveBeenCalledTimes(1);
  });

  it('should register and trigger deactivated callbacks', () => {
    const mockRef = { current: null } as React.RefObject<KeepAliveRef>;
    const mockCallback = vi.fn();

    const TestComponent = () => {
      const { registerDeactivatedCallback, triggerDeactivatedCallbacks } =
        useKeepAliveContext();

      useEffect(() => {
        return registerDeactivatedCallback('test-key', mockCallback);
      }, [registerDeactivatedCallback]);

      return (
        <button
          type="button"
          onClick={() => triggerDeactivatedCallbacks('test-key')}
        >
          Trigger Deactivated
        </button>
      );
    };

    render(
      <KeepAliveProvider activeKey="test-key" keepAliveRef={mockRef}>
        <TestComponent />
      </KeepAliveProvider>,
    );

    const button = screen.getByText('Trigger Deactivated');
    button.click();

    expect(mockCallback).toHaveBeenCalledTimes(1);
  });

  it('should handle activeKey changes and trigger callbacks', () => {
    vi.useFakeTimers();

    const mockRef = { current: null } as React.RefObject<KeepAliveRef>;
    const activatedCallback = vi.fn();
    const deactivatedCallback = vi.fn();

    const TestComponent = () => {
      const {
        activeKey,
        registerActivatedCallback,
        registerDeactivatedCallback,
      } = useKeepAliveContext();

      useEffect(() => {
        const unregisterActivated = registerActivatedCallback(
          activeKey,
          activatedCallback,
        );
        const unregisterDeactivated = registerDeactivatedCallback(
          activeKey,
          deactivatedCallback,
        );

        return () => {
          unregisterActivated();
          unregisterDeactivated();
        };
      }, [activeKey, registerActivatedCallback, registerDeactivatedCallback]);

      return <div>Current: {activeKey}</div>;
    };

    const TestWrapper = ({ activeKey }: { activeKey: string }) => (
      <KeepAliveProvider activeKey={activeKey} keepAliveRef={mockRef}>
        <TestComponent />
      </KeepAliveProvider>
    );

    const { rerender } = render(<TestWrapper activeKey="key1" />);

    // 切换到新的 activeKey
    act(() => {
      rerender(<TestWrapper activeKey="key2" />);
    });

    // 等待 setTimeout 执行
    act(() => {
      vi.runAllTimers();
    });

    expect(screen.getByText('Current: key2')).toBeInTheDocument();

    vi.useRealTimers();
  });

  it('should handle callback errors gracefully', () => {
    const mockRef = { current: null } as React.RefObject<KeepAliveRef>;
    const errorCallback = vi.fn(() => {
      throw new Error('Test error');
    });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const TestComponent = () => {
      const { registerActivatedCallback, triggerActivatedCallbacks } =
        useKeepAliveContext();

      useEffect(() => {
        return registerActivatedCallback('test-key', errorCallback);
      }, [registerActivatedCallback]);

      return (
        <button
          type="button"
          onClick={() => triggerActivatedCallbacks('test-key')}
        >
          Trigger Error
        </button>
      );
    };

    render(
      <KeepAliveProvider activeKey="test-key" keepAliveRef={mockRef}>
        <TestComponent />
      </KeepAliveProvider>,
    );

    const button = screen.getByText('Trigger Error');
    button.click();

    expect(errorCallback).toHaveBeenCalledTimes(1);
    expect(consoleSpy).toHaveBeenCalledWith(
      'Error in activated callback for key test-key:',
      expect.any(Error),
    );

    consoleSpy.mockRestore();
  });

  it('should properly unregister callbacks', () => {
    const mockRef = { current: null } as React.RefObject<KeepAliveRef>;
    const mockCallback = vi.fn();
    let unregisterFn: (() => void) | null = null;

    const TestComponent = () => {
      const { registerActivatedCallback, triggerActivatedCallbacks } =
        useKeepAliveContext();

      const handleRegister = () => {
        unregisterFn = registerActivatedCallback('test-key', mockCallback);
      };

      const handleUnregister = () => {
        if (unregisterFn) {
          unregisterFn();
          unregisterFn = null;
        }
      };

      return (
        <div>
          <button type="button" onClick={handleRegister}>
            Register
          </button>
          <button type="button" onClick={handleUnregister}>
            Unregister
          </button>
          <button
            type="button"
            onClick={() => triggerActivatedCallbacks('test-key')}
          >
            Trigger
          </button>
        </div>
      );
    };

    render(
      <KeepAliveProvider activeKey="test-key" keepAliveRef={mockRef}>
        <TestComponent />
      </KeepAliveProvider>,
    );

    // 注册回调
    screen.getByText('Register').click();

    // 触发回调
    screen.getByText('Trigger').click();
    expect(mockCallback).toHaveBeenCalledTimes(1);

    // 注销回调
    screen.getByText('Unregister').click();

    // 再次触发，应该不会被调用
    screen.getByText('Trigger').click();
    expect(mockCallback).toHaveBeenCalledTimes(1);
  });
});
