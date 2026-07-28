import { useRef, useState, type ReactNode } from 'react';

interface DragOffset { offX: number; offY: number }

// Shared drag-by-header behavior for the floating Positional Analysis and
// AI Tactics Assistant panels (both draggable-anywhere-on-screen overlays).
export function DraggablePanel(
  { id, headId, headClassName, panelClassName, open, head, children }:
  { id: string; headId: string; headClassName: string; panelClassName: string; open: boolean; head: ReactNode; children: ReactNode },
) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const dragOffset = useRef<DragOffset | null>(null);

  const onHeadMouseDown = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    const rect = panelRef.current!.getBoundingClientRect();
    dragOffset.current = { offX: e.clientX - rect.left, offY: e.clientY - rect.top };
    setPos({ left: rect.left, top: rect.top });
    e.stopPropagation(); e.preventDefault();

    const onMove = (ev: MouseEvent) => {
      if (!dragOffset.current || !panelRef.current) return;
      const w = panelRef.current.offsetWidth, h = panelRef.current.offsetHeight;
      setPos({
        left: Math.max(4, Math.min(window.innerWidth - w - 4, ev.clientX - dragOffset.current.offX)),
        top: Math.max(4, Math.min(window.innerHeight - h - 4, ev.clientY - dragOffset.current.offY)),
      });
    };
    const onUp = () => {
      dragOffset.current = null;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const style = pos ? { left: pos.left, top: pos.top, right: 'auto' as const } : undefined;

  return (
    <div id={id} ref={panelRef} className={`${panelClassName}${open ? ' open' : ''}`} style={style}>
      <div id={headId} className={headClassName} onMouseDown={onHeadMouseDown}>{head}</div>
      {children}
    </div>
  );
}
