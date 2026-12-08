// ============================================================================
// PEDALGOGUE CONSERVATORY — UNIVERSAL RIGHT-CLICK & LONG-PRESS CONTEXT MENU
// Captures right-click (desktop) and 500ms touch long-press on any element
// carrying [data-pg-context-type="conservatory-concept"] across Tiers 0–4.
// ============================================================================

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Maximize2, Sliders, Volume2, X } from 'lucide-react';
import type { ConservatoryConceptPayload } from '../../types/studioBridge';
import {
  getAvailableTargetsForConcept,
  resolveRegisteredConceptPayload,
  useConservatoryStudioBus
} from '../conservatoryConceptBus';

interface ConservatoryContextMenuProps {
  disabled?: boolean;
  externalMenuRequest?: {
    x: number;
    y: number;
    payload: ConservatoryConceptPayload;
    seq: number;
  } | null;
}

export const ConservatoryContextMenu: React.FC<ConservatoryContextMenuProps> = ({
  disabled = false,
  externalMenuRequest = null
}) => {
  const bus = useConservatoryStudioBus();
  const [state, setState] = useState<{
    visible: boolean;
    x: number;
    y: number;
    payload: ConservatoryConceptPayload | null;
  }>({ visible: false, x: 0, y: 0, payload: null });

  const menuRef = useRef<HTMLDivElement | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const closeMenu = () => setState(prev => (prev.visible ? { ...prev, visible: false, payload: null } : prev));

  useEffect(() => {
    if (externalMenuRequest) {
      setState({
        visible: true,
        x: externalMenuRequest.x,
        y: externalMenuRequest.y,
        payload: externalMenuRequest.payload
      });
    }
  }, [externalMenuRequest]);

  useEffect(() => {
    if (disabled) {
      closeMenu();
      return;
    }

    const extractPayloadFromTarget = (el: HTMLElement | null): ConservatoryConceptPayload | null => {
      if (!el || typeof el.closest !== 'function') return null;
      if (el.closest('#pgConservatoryContextMenu')) return null;
      const host = el.closest('[data-pg-context-type="conservatory-concept"]') as HTMLElement | null;
      if (!host) return null;
      const conceptId = host.getAttribute('data-pg-concept-id');
      const rawJson = host.getAttribute('data-pg-context-payload');
      return resolveRegisteredConceptPayload(conceptId || rawJson);
    };

    const openAt = (x: number, y: number, payload: ConservatoryConceptPayload) => {
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
      const clampedX = Math.max(12, Math.min(vw - 336, x));
      const clampedY = Math.max(12, Math.min(vh - 380, y));
      setState({ visible: true, x: clampedX, y: clampedY, payload });
    };

    const onContextMenu = (e: MouseEvent) => {
      const payload = extractPayloadFromTarget(e.target as HTMLElement | null);
      if (!payload) return;
      e.preventDefault();
      e.stopPropagation();
      openAt(e.clientX, e.clientY, payload);
    };

    const clearTouch = () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      touchStartRef.current = null;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        clearTouch();
        return;
      }
      const t = e.touches[0];
      const payload = extractPayloadFromTarget(e.target as HTMLElement | null);
      if (!payload) return;
      touchStartRef.current = { x: t.clientX, y: t.clientY };
      longPressTimerRef.current = window.setTimeout(() => {
        openAt(t.clientX, t.clientY, payload);
        longPressTimerRef.current = null;
      }, 500);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!touchStartRef.current || e.touches.length !== 1) {
        clearTouch();
        return;
      }
      const t = e.touches[0];
      const dx = t.clientX - touchStartRef.current.x;
      const dy = t.clientY - touchStartRef.current.y;
      if (Math.hypot(dx, dy) > 10) {
        clearTouch();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };

    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };

    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('touchend', clearTouch, { passive: true });
    document.addEventListener('touchcancel', clearTouch, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);

    return () => {
      clearTouch();
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', clearTouch);
      document.removeEventListener('touchcancel', clearTouch);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, [disabled]);

  if (!state.visible || !state.payload) return null;
  const payload = state.payload;
  const targets = getAvailableTargetsForConcept(payload);

  return (
    <div
      id="pgConservatoryContextMenu"
      ref={menuRef}
      role="menu"
      aria-label="Conservatory Concept Transfer Menu"
      style={{ left: state.x, top: state.y }}
      className="fixed z-50 w-80 max-w-[92vw] rounded-2xl border border-[var(--pg-border-accent)] bg-[var(--pg-bg-card)] shadow-2xl overflow-hidden text-xs font-ui backdrop-blur-md"
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--pg-accent-amber)]">
            {payload.kind.toUpperCase()} · HORIZONTAL BRIDGE
          </div>
          <div className="font-bold text-sm text-[var(--pg-text-main)] truncate">
            {payload.title}
          </div>
          {payload.subtitle && (
            <div className="text-[10.5px] text-[var(--pg-text-muted)] truncate">
              {payload.subtitle}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={closeMenu}
          aria-label="Close context menu"
          className="p-1 rounded hover:bg-[var(--pg-bg-elevated)] text-[var(--pg-text-muted)]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick Audition & Dock Snap */}
      <div className="px-3 py-2 border-b border-[var(--pg-border)] flex items-center gap-1.5 bg-[var(--pg-bg-deep)]/40">
        <button
          type="button"
          onClick={() => {
            bus.auditionConcept(payload);
          }}
          className="flex-1 px-2.5 py-1.5 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] hover:border-[var(--pg-border-accent)] font-bold inline-flex items-center justify-center gap-1"
        >
          <Volume2 className="w-3.5 h-3.5 text-[var(--pg-accent-amber)]" /> Audition
        </button>
        <button
          type="button"
          onClick={() => {
            bus.projectConceptToDock(payload);
            closeMenu();
          }}
          className="flex-1 px-2.5 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 font-bold inline-flex items-center justify-center gap-1"
        >
          <Sliders className="w-3.5 h-3.5" /> Snap to Dock
        </button>
      </div>

      {/* Transfer Destinations */}
      <div className="p-2 space-y-1 max-h-[55vh] overflow-y-auto">
        <div className="px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-[var(--pg-text-muted)]">
          Send to Pedalgogue Tool (Split Drawer / Full)
        </div>
        {targets.map(item => (
          <div key={item.target} className="flex items-stretch gap-1">
            <button
              type="button"
              onClick={() => {
                closeMenu();
                bus.transferConcept(item.target, payload, { openInFullScreen: false });
              }}
              className="flex-1 flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left hover:bg-[var(--pg-bg-elevated)] transition-colors"
            >
              <div className="min-w-0">
                <div className="font-bold text-[11.5px] text-[var(--pg-text-main)] flex items-center gap-1">
                  <ArrowUpRight className="w-3 h-3 text-[var(--pg-accent-amber)] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </div>
                <div className="text-[10px] text-[var(--pg-text-muted)] truncate pl-4">
                  {item.detail}
                </div>
              </div>
              <span className="px-1.5 py-0.5 rounded bg-[var(--pg-accent-wash)] text-[var(--pg-accent-amber)] font-mono text-[9.5px] font-bold shrink-0">
                {item.badge}
              </span>
            </button>
            {item.target !== 'satb_studio' && (
              <button
                type="button"
                title="Open in Full Workstation Screen"
                onClick={() => {
                  closeMenu();
                  bus.transferConcept(item.target, payload, { openInFullScreen: true });
                }}
                className="px-2 rounded-xl border border-transparent hover:border-[var(--pg-border)] hover:bg-[var(--pg-bg-elevated)] text-[var(--pg-text-muted)] hover:text-[var(--pg-accent-amber)]"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
