type Drag = {
  id: number;
  startX: number;
  startY: number;
  left: number;
  top: number;
};

export function mountReleaseDrag(notice: HTMLElement) {
  const bar = notice.querySelector<HTMLElement>('.release-bar')!;
  const dock = notice.parentElement!;
  const viewport = document.documentElement;
  let drag: Drag | undefined;
  let position: { left: number; top: number } | undefined;

  function moveWindow(left: number, top: number) {
    position = {
      left: Math.max(0, Math.min(left, viewport.clientWidth - notice.offsetWidth)),
      top: Math.max(0, Math.min(top, viewport.clientHeight - notice.offsetHeight)),
    };
    notice.style.setProperty('--release-left', `${position.left}px`);
    notice.style.setProperty('--release-top', `${position.top}px`);
  }

  bar.addEventListener('pointerdown', (event) => {
    if (drag || event.button !== 0 || (event.target as Element).closest('button')) return;

    event.preventDefault();
    const { left, top } = notice.getBoundingClientRect();
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, left, top };
    bar.setPointerCapture(event.pointerId);
  });

  bar.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!notice.hasAttribute('data-dragging') && Math.hypot(dx, dy) < 4) return;

    if (!position) {
      dock.style.setProperty('--release-slot-height', `${dock.offsetHeight}px`);
      notice.style.setProperty('--release-width', `${notice.offsetWidth}px`);
      notice.setAttribute('data-positioned', '');
    }
    notice.setAttribute('data-dragging', '');
    moveWindow(drag.left + dx, drag.top + dy);
  });

  function endDrag(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    notice.removeAttribute('data-dragging');
  }

  bar.addEventListener('pointerup', endDrag);
  bar.addEventListener('pointercancel', endDrag);
  bar.addEventListener('lostpointercapture', endDrag);
  new ResizeObserver(() => {
    if (position && !notice.hidden) moveWindow(position.left, position.top);
  }).observe(notice);
  window.addEventListener('resize', () => {
    if (position && !notice.hidden) moveWindow(position.left, position.top);
  });
}
