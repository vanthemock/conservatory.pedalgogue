import React from 'react';
import { GripVertical, ChevronDown, ChevronRight, ArrowUp, ArrowDown, RotateCcw } from 'lucide-react';

export interface ModuleLayoutConfig {
  id: string;
  title: string;
  defaultCollapsed?: boolean;
}

export interface ModuleLayoutState {
  order: string[];
  collapsed: Record<string, boolean>;
}

export function useModuleLayout(
  storageKey: string,
  defaultOrderInput: (string | ModuleLayoutConfig)[],
  defaultCollapsedInput: Record<string, boolean> = {}
) {
  const fullKey = `psg_module_layout_${storageKey}_v1`;

  const normalizedDefaultOrder = React.useMemo(
    () => defaultOrderInput.map(item => (typeof item === 'string' ? item : item.id)),
    [defaultOrderInput]
  );

  const normalizedDefaultCollapsed = React.useMemo(() => {
    const map: Record<string, boolean> = { ...defaultCollapsedInput };
    defaultOrderInput.forEach(item => {
      if (typeof item !== 'string' && item.defaultCollapsed !== undefined && map[item.id] === undefined) {
        map[item.id] = item.defaultCollapsed;
      }
    });
    return map;
  }, [defaultOrderInput, defaultCollapsedInput]);

  const [order, setOrder] = React.useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(fullKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.order) && parsed.order.length > 0) {
          const validStrings = parsed.order.filter((k: unknown): k is string => typeof k === 'string');
          const merged = validStrings.filter((k: string) => normalizedDefaultOrder.includes(k));
          normalizedDefaultOrder.forEach(k => {
            if (!merged.includes(k)) merged.push(k);
          });
          if (merged.length > 0) return merged;
        }
      }
    } catch (e) {}
    return normalizedDefaultOrder;
  });

  const [collapsed, setCollapsed] = React.useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(fullKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.collapsed && typeof parsed.collapsed === 'object') {
          return { ...normalizedDefaultCollapsed, ...parsed.collapsed };
        }
      }
    } catch (e) {}
    return normalizedDefaultCollapsed;
  });

  const [draggedId, setDraggedId] = React.useState<string | null>(null);
  const [dragOverId, setDragOverId] = React.useState<string | null>(null);

  const persist = React.useCallback(
    (nextOrder: string[], nextCollapsed: Record<string, boolean>) => {
      try {
        localStorage.setItem(fullKey, JSON.stringify({ order: nextOrder, collapsed: nextCollapsed }));
      } catch (e) {}
    },
    [fullKey]
  );

  const toggleCollapse = React.useCallback(
    (id: string) => {
      setCollapsed(prev => {
        const next = { ...prev, [id]: !prev[id] };
        persist(order, next);
        return next;
      });
    },
    [order, persist]
  );

  const setModuleCollapsed = React.useCallback(
    (id: string, isCollapsed: boolean) => {
      setCollapsed(prev => {
        const next = { ...prev, [id]: isCollapsed };
        persist(order, next);
        return next;
      });
    },
    [order, persist]
  );

  const moveModule = React.useCallback(
    (id: string, direction: -1 | 1) => {
      setOrder(prev => {
        const idx = prev.indexOf(id);
        if (idx === -1) return prev;
        const targetIdx = idx + direction;
        if (targetIdx < 0 || targetIdx >= prev.length) return prev;
        const next = [...prev];
        const [item] = next.splice(idx, 1);
        next.splice(targetIdx, 0, item);
        persist(next, collapsed);
        return next;
      });
    },
    [collapsed, persist]
  );

  const moveSection = React.useCallback(
    (id: string, dir: 'up' | 'down') => {
      moveModule(id, dir === 'up' ? -1 : 1);
    },
    [moveModule]
  );

  const reorderModules = React.useCallback(
    (sourceId: string, targetId: string) => {
      if (!sourceId || !targetId || sourceId === targetId) return;
      setOrder(prev => {
        const srcIdx = prev.indexOf(sourceId);
        const tgtIdx = prev.indexOf(targetId);
        if (srcIdx === -1 || tgtIdx === -1) return prev;
        const next = [...prev];
        const [item] = next.splice(srcIdx, 1);
        next.splice(tgtIdx, 0, item);
        persist(next, collapsed);
        return next;
      });
    },
    [collapsed, persist]
  );

  const handleDragStart = React.useCallback((eOrId: React.DragEvent | string, maybeId?: string) => {
    const id = typeof eOrId === 'string' ? eOrId : (maybeId || '');
    if (id) setDraggedId(id);
  }, []);

  const handleDragOver = React.useCallback((eOrId: React.DragEvent | string, maybeId?: string) => {
    if (typeof eOrId !== 'string') {
      eOrId.preventDefault();
    } else if (eOrId) {
      setDragOverId(eOrId);
    }
    if (maybeId) setDragOverId(maybeId);
  }, []);

  const handleDrop = React.useCallback(
    (eOrTargetId: React.DragEvent | string, maybeTargetId?: string) => {
      const targetId = typeof eOrTargetId === 'string' ? eOrTargetId : (maybeTargetId || '');
      if (draggedId && targetId && draggedId !== targetId) {
        reorderModules(draggedId, targetId);
      }
      setDraggedId(null);
      setDragOverId(null);
    },
    [draggedId, reorderModules]
  );

  const resetLayout = React.useCallback(() => {
    setOrder(normalizedDefaultOrder);
    setCollapsed(normalizedDefaultCollapsed);
    try {
      localStorage.removeItem(fullKey);
    } catch (e) {}
  }, [normalizedDefaultOrder, normalizedDefaultCollapsed, fullKey]);

  const collapseAll = React.useCallback(() => {
    const next: Record<string, boolean> = {};
    normalizedDefaultOrder.forEach(k => {
      next[k] = true;
    });
    setCollapsed(next);
    persist(order, next);
  }, [normalizedDefaultOrder, order, persist]);

  const expandAll = React.useCallback(() => {
    const next: Record<string, boolean> = {};
    normalizedDefaultOrder.forEach(k => {
      next[k] = false;
    });
    setCollapsed(next);
    persist(order, next);
  }, [normalizedDefaultOrder, order, persist]);

  return {
    order,
    collapsed,
    draggedId,
    dragOverId,
    setDraggedId,
    setDragOverId,
    toggleCollapse,
    setModuleCollapsed,
    moveModule,
    moveSection,
    reorderModules,
    handleDragStart,
    handleDragOver,
    handleDrop,
    resetLayout,
    collapseAll,
    expandAll
  };
}

interface ModularSectionProps {
  id: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  rightControls?: React.ReactNode;
  rightSlot?: React.ReactNode;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  isFirst?: boolean;
  isLast?: boolean;
  onDragStart?: (id: any, maybeId?: any) => void;
  onDragOver?: (id: any, maybeId?: any) => void;
  onDrop?: (targetId: any, maybeId?: any) => void;
  onDragEnd?: () => void;
  isDragOver?: boolean;
  isDragging?: boolean;
  className?: string;
  bodyClassName?: string;
  accentColor?: 'sky' | 'amber' | 'emerald' | 'purple' | 'indigo' | 'slate';
  children: React.ReactNode;
}

export const ModularSection: React.FC<ModularSectionProps> = ({
  id,
  title,
  subtitle,
  badge,
  rightControls,
  rightSlot,
  isCollapsed,
  onToggleCollapse,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  isFirst,
  isLast,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  isDragOver = false,
  isDragging = false,
  className = '',
  bodyClassName = 'p-3.5 space-y-3',
  accentColor = 'sky',
  children
}) => {
  const accentTextMap: Record<string, string> = {
    sky: 'text-sky-400',
    amber: 'text-amber-400',
    emerald: 'text-emerald-400',
    purple: 'text-purple-400',
    indigo: 'text-indigo-400',
    slate: 'text-slate-200'
  };

  const effectiveCanMoveUp = canMoveUp !== undefined ? canMoveUp : isFirst !== undefined ? !isFirst : true;
  const effectiveCanMoveDown = canMoveDown !== undefined ? canMoveDown : isLast !== undefined ? !isLast : true;

  const sectionRef = React.useRef<HTMLElement | null>(null);
  const [justMovedDir, setJustMovedDir] = React.useState<'up' | 'down' | null>(null);

  const triggerMoveFeedback = (dir: 'up' | 'down', callback?: () => void) => {
    if (!callback) return;
    callback();
    setJustMovedDir(dir);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (sectionRef.current && typeof sectionRef.current.scrollIntoView === 'function') {
          sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    });
  };

  React.useEffect(() => {
    if (!justMovedDir) return;
    const timer = setTimeout(() => setJustMovedDir(null), 1100);
    return () => clearTimeout(timer);
  }, [justMovedDir]);

  return (
    <section
      ref={sectionRef}
      data-module-id={id}
      draggable={Boolean(onDragStart)}
      onDragStart={e => {
        if (!onDragStart) return;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', id);
        onDragStart(id, id);
      }}
      onDragOver={e => {
        if (!onDragOver) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        onDragOver(id, id);
      }}
      onDrop={e => {
        if (!onDrop) return;
        e.preventDefault();
        onDrop(id, id);
        setJustMovedDir('up');
      }}
      onDragEnd={() => {
        if (onDragEnd) onDragEnd();
      }}
      className={`console-unit transition-all duration-300 ${
        isDragOver ? 'ring-2 ring-amber-400 border-amber-400 bg-amber-950/15' : ''
      } ${
        justMovedDir
          ? 'ring-2 ring-sky-400 border-sky-400 shadow-lg shadow-sky-500/20 bg-sky-950/20'
          : ''
      } ${isDragging ? 'opacity-60' : ''} ${className}`}
    >
      {/* Module Header Bar (Drag Handle + Collapse Toggle + Reorder Controls) */}
      <div
        className={`no-print px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 select-none ${
          isCollapsed ? '' : 'border-b border-slate-800/80'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {onDragStart && (
            <span
              className="cursor-grab active:cursor-grabbing text-slate-500 hover:text-amber-300 p-0.5 rounded transition-colors shrink-0"
              title="Drag to reposition this module up or down"
              aria-label="Drag handle to reorder module"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </span>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!isCollapsed}
            title={isCollapsed ? 'Click to expand module' : 'Click to collapse module'}
            className="flex items-center gap-1.5 text-left min-w-0 cursor-pointer group"
          >
            <span className="p-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400 group-hover:text-white group-hover:border-slate-600 transition-colors shrink-0">
              {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </span>
            <span className={`text-xs sm:text-sm font-console font-bold tracking-tight ${accentTextMap[accentColor] || 'text-sky-400'} group-hover:underline truncate`}>
              {title}
            </span>
          </button>
          {badge && <div className="shrink-0">{badge}</div>}
          {justMovedDir && (
            <span className="px-1.5 py-0.5 rounded bg-sky-500/25 border border-sky-400/60 text-[10px] font-mono font-bold text-sky-200 animate-pulse shrink-0">
              Moved {justMovedDir === 'up' ? '↑' : '↓'}
            </span>
          )}
          {subtitle && !isCollapsed && (
            <span className="hidden xl:inline text-[11px] text-slate-400 truncate">
              — {subtitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
          {(rightControls || rightSlot) && !isCollapsed && (
            <div className="flex items-center gap-1.5 flex-wrap">{rightControls || rightSlot}</div>
          )}

          {/* Reorder Up/Down + Collapse Controls */}
          <div className="inline-flex items-center gap-0.5 bg-slate-950/90 border border-slate-800 rounded-md p-0.5 font-mono text-[10px]">
            {onMoveUp && (
              <button
                type="button"
                onClick={() => triggerMoveFeedback('up', onMoveUp)}
                disabled={!effectiveCanMoveUp}
                title="Move module up"
                aria-label="Move module up"
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer transition-colors"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
            )}
            {onMoveDown && (
              <button
                type="button"
                onClick={() => triggerMoveFeedback('down', onMoveDown)}
                disabled={!effectiveCanMoveDown}
                title="Move module down"
                aria-label="Move module down"
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer transition-colors"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isCollapsed ? 'Expand module' : 'Collapse module'}
              className="px-1.5 py-0.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 font-bold cursor-pointer"
            >
              {isCollapsed ? 'Expand' : 'Hide'}
            </button>
          </div>
        </div>
      </div>

      {/* Module Body */}
      <div className={`${bodyClassName} ${isCollapsed ? 'hidden print:block' : ''}`}>{children}</div>
    </section>
  );
};

interface ModuleLayoutToolbarProps {
  label?: string;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onResetLayout: () => void;
}

export const ModuleLayoutToolbar: React.FC<ModuleLayoutToolbarProps> = ({
  label = 'Workspace Modules',
  onExpandAll,
  onCollapseAll,
  onResetLayout
}) => {
  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800/80 text-[11px] font-mono">
      <div className="flex items-center gap-2 text-slate-400">
        <GripVertical className="w-3.5 h-3.5 text-amber-400" />
        <span className="font-semibold text-slate-300">{label}:</span>
        <span className="hidden sm:inline text-[10.5px]">
          Drag any module header or use ↑ / ↓ arrows to reorder vertically · Click Hide/Expand to collapse
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onExpandAll}
          className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 font-bold cursor-pointer"
          title="Expand all modules in this view"
        >
          Expand All
        </button>
        <button
          type="button"
          onClick={onCollapseAll}
          className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold cursor-pointer"
          title="Collapse all modules in this view"
        >
          Collapse All
        </button>
        <button
          type="button"
          onClick={onResetLayout}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 font-bold cursor-pointer"
          title="Restore default vertical module order and expansion state"
        >
          <RotateCcw className="w-2.5 h-2.5" />
          <span>Reset Layout</span>
        </button>
      </div>
    </div>
  );
};
