import React from 'react';

export interface SegmentedItem<T extends string> {
  id: T;
  label: string;
  badge?: number | string;
  testId?: string;
  title?: string;
}

export interface SegmentedControlProps<T extends string> {
  items: SegmentedItem<T>[];
  value: T;
  onChange: (nextValue: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  tone?: 'surface' | 'brass';
  className?: string;
}

export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  size = 'sm',
  tone = 'surface',
  className = ''
}: SegmentedControlProps<T>) {
  const padClass = size === 'md' ? 'px-3 py-1.5 text-xs' : 'px-2.5 py-1 text-[11.5px]';

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`luthier-well inline-flex items-center gap-0.5 p-0.5 ${className}`}
    >
      {items.map(item => {
        const isActive = item.id === value;
        const activeStyle: React.CSSProperties = isActive
          ? tone === 'brass'
            ? {
                backgroundColor: 'var(--pg-accent-amber)',
                color: 'var(--pg-accent-amber-ink)'
              }
            : {
                backgroundColor: 'var(--pg-bg-elevated)',
                color: 'var(--pg-text-main)',
                boxShadow: 'inset 0 1px 0 rgba(255,250,240,0.06)'
              }
          : {
              color: 'var(--pg-text-muted)'
            };

        return (
          <button
            key={item.id}
            type="button"
            data-testid={item.testId}
            aria-pressed={isActive}
            title={item.title}
            onClick={() => onChange(item.id)}
            style={activeStyle}
            className={`font-ui inline-flex items-center justify-center gap-1.5 rounded-[6px] font-semibold transition-all whitespace-nowrap cursor-pointer ${padClass} ${
              isActive && tone === 'surface'
                ? 'border border-[var(--pg-border-bright)]'
                : 'border border-transparent hover:text-[var(--pg-text-main)]'
            }`}
          >
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge !== '' && (
              <span
                className="px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums"
                style={{
                  backgroundColor: isActive
                    ? tone === 'brass'
                      ? 'rgba(0,0,0,0.18)'
                      : 'var(--pg-accent-wash)'
                    : 'rgba(128,128,128,0.14)',
                  color:
                    isActive && tone === 'brass'
                      ? 'var(--pg-accent-amber-ink)'
                      : isActive
                      ? 'var(--pg-accent-amber)'
                      : 'var(--pg-text-muted)'
                }}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
