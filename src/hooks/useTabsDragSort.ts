import { useCallback } from "react";
import { ActivityItem } from "../components/TabsKeepAliveContext";

/**
 * 拖拽排序相关的类型定义
 * 这些类型与 @dnd-kit 兼容，但不强制依赖
 */
export interface DragEndEvent {
  active: {
    id: string | number;
  };
  over?: {
    id: string | number;
  } | null;
}

export interface DragSortHookOptions {
  /**
   * 拖拽结束时的回调
   */
  onDragEnd?: (event: DragEndEvent) => void;
  /**
   * 是否启用拖拽排序
   */
  enabled?: boolean;
}

/**
 * 数组移动工具函数
 * 兼容 @dnd-kit/sortable 的 arrayMove 函数
 */
export function arrayMove<T>(array: T[], from: number, to: number): T[] {
  const newArray = array.slice();
  newArray.splice(to < 0 ? newArray.length + to : to, 0, newArray.splice(from, 1)[0]);
  return newArray;
}

/**
 * 用于 Tabs 拖拽排序的 Hook
 * 
 * @example
 * ```tsx
 * const { handleDragEnd, getSortableProps } = useTabsDragSort({
 *   activities,
 *   onReorder: setActivities,
 * });
 * 
 * // 使用 @dnd-kit
 * <DndContext onDragEnd={handleDragEnd}>
 *   <SortableContext items={activities.map(item => item.key)}>
 *     <Tabs renderTabBar={(props, DefaultTabBar) => (
 *       <DefaultTabBar {...props}>
 *         {(node) => (
 *           <SortableTabItem key={node.key} id={node.key}>
 *             {node}
 *           </SortableTabItem>
 *         )}
 *       </DefaultTabBar>
 *     )} />
 *   </SortableContext>
 * </DndContext>
 * ```
 */
export function useTabsDragSort({
  activities,
  onReorder,
  enabled = true,
}: {
  activities: ActivityItem[];
  onReorder: (activities: ActivityItem[]) => void;
  enabled?: boolean;
}) {
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    if (!enabled) return;

    const { active, over } = event;

    if (active.id !== over?.id) {
      const activeIndex = activities.findIndex((item) => item.key === active.id);
      const overIndex = activities.findIndex((item) => item.key === over?.id);

      if (activeIndex !== -1 && overIndex !== -1) {
        const newActivities = arrayMove(activities, activeIndex, overIndex);
        onReorder(newActivities);
      }
    }
  }, [activities, onReorder, enabled]);

  const getSortableProps = useCallback((itemKey: string) => ({
    id: itemKey,
    'data-sortable-id': itemKey,
  }), []);

  return {
    handleDragEnd,
    getSortableProps,
    enabled,
  };
}

/**
 * 简单的拖拽排序实现（不依赖 @dnd-kit）
 * 使用原生 HTML5 拖拽 API
 */
export function useNativeDragSort({
  activities,
  onReorder,
  enabled = true,
}: {
  activities: ActivityItem[];
  onReorder: (activities: ActivityItem[]) => void;
  enabled?: boolean;
}) {
  const handleDragStart = useCallback((e: React.DragEvent, itemKey: string) => {
    if (!enabled) {
      e.preventDefault();
      return;
    }

    e.dataTransfer.setData('text/plain', itemKey);
    e.dataTransfer.effectAllowed = 'move';
  }, [enabled]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    if (!enabled) return;

    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, [enabled]);

  const handleDrop = useCallback((e: React.DragEvent, targetKey: string) => {
    if (!enabled) return;

    e.preventDefault();
    const draggedKey = e.dataTransfer.getData('text/plain');

    if (draggedKey !== targetKey) {
      const draggedIndex = activities.findIndex(item => item.key === draggedKey);
      const targetIndex = activities.findIndex(item => item.key === targetKey);

      if (draggedIndex !== -1 && targetIndex !== -1) {
        const newActivities = arrayMove(activities, draggedIndex, targetIndex);
        onReorder(newActivities);
      }
    }
  }, [activities, onReorder, enabled]);

  const getDragProps = useCallback((itemKey: string) => ({
    draggable: enabled,
    onDragStart: (e: React.DragEvent) => handleDragStart(e, itemKey),
    onDragOver: handleDragOver,
    onDrop: (e: React.DragEvent) => handleDrop(e, itemKey),
  }), [enabled, handleDragStart, handleDragOver, handleDrop]);

  return {
    getDragProps,
    enabled,
  };
}

export default useTabsDragSort;
