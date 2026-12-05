import { animate } from 'animejs';
import { axes, createCubeScene, type ActiveSlice, type DragOption, type Move } from './cube-scene';

const quarterTurn = Math.PI / 2;
const faceMoves: Readonly<Record<string, Move>> = {
  r: { axis: 'x', layer: 1, direction: -1 },
  l: { axis: 'x', layer: -1, direction: 1 },
  u: { axis: 'y', layer: 1, direction: -1 },
  d: { axis: 'y', layer: -1, direction: 1 },
  f: { axis: 'z', layer: 1, direction: -1 },
  b: { axis: 'z', layer: -1, direction: 1 },
};
const cameraMoves: Readonly<Record<string, [number, number]>> = {
  ArrowLeft: [28, 0], ArrowRight: [-28, 0], ArrowUp: [0, 22], ArrowDown: [0, -22],
};

type Gesture = {
  id: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  options: DragOption[] | null;
  slice?: ActiveSlice;
  option?: DragOption;
  angle: number;
};

export function mountCubeControls() {
  const stage = document.querySelector<HTMLElement>('#cube-stage')!;
  const display = document.querySelector<HTMLPreElement>('#ascii-cube')!;
  const mix = document.querySelector<HTMLButtonElement>('#cube-mix')!;
  const status = document.querySelector<HTMLElement>('#cube-status')!;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const scene = createCubeScene(display);
  if (!scene) {
    document.querySelector<HTMLElement>('#cube-fallback')!.hidden = false;
    document.querySelector<HTMLElement>('.cube-toolbar')!.hidden = true;
    stage.removeAttribute('tabindex');
    stage.removeAttribute('aria-describedby');
    return;
  }

  const cube = scene;
  let gesture: Gesture | null = null;
  let settling = false;
  let moveCount = 0;
  let interacted = false;
  let inView = false;
  mix.disabled = false;
  stage.dataset.ready = '';

  function syncIdle() {
    cube.setIdleMotion(!interacted && inView && !document.hidden && !reducedMotion.matches);
  }

  function stopIdle() {
    interacted = true;
    syncIdle();
  }

  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncIdle();
  }).observe(stage);
  document.addEventListener('visibilitychange', syncIdle);
  reducedMotion.addEventListener('change', syncIdle);
  stage.addEventListener('focus', stopIdle);

  function finishSlice(slice: ActiveSlice, angle: number, direction: number) {
    function finish() {
      slice.finish(direction);
      settling = false;
      if (direction) status.textContent = `Move ${++moveCount}.`;
    }

    if (reducedMotion.matches) {
      finish();
      return;
    }

    settling = true;
    const state = { angle };
    animate(state, {
      angle: direction * quarterTurn,
      duration: 155,
      ease: 'out(3)',
      onUpdate: () => slice.setAngle(state.angle),
      onComplete: finish,
    });
  }

  stage.addEventListener('pointerdown', (event) => {
    if (gesture || settling || (event.button !== 0 && event.button !== 2)) return;
    stopIdle();
    stage.focus({ preventScroll: true });
    stage.setPointerCapture(event.pointerId);
    stage.dataset.dragging = '';
    gesture = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      options: event.button === 0 ? cube.pick(event.clientX, event.clientY) : null,
      angle: 0,
    };
  });

  stage.addEventListener('pointermove', (event) => {
    if (!gesture || gesture.id !== event.pointerId) return;
    if (!gesture.options) {
      cube.orbit(event.clientX - gesture.lastX, event.clientY - gesture.lastY);
      gesture.lastX = event.clientX;
      gesture.lastY = event.clientY;
      return;
    }

    const x = event.clientX - gesture.startX;
    const y = event.clientY - gesture.startY;
    if (!gesture.slice) {
      if (Math.hypot(x, y) < 10) return;
      const [first, second] = gesture.options;
      const option = Math.abs(first.delta.x * x + first.delta.y * y) > Math.abs(second.delta.x * x + second.delta.y * y) ? first : second;
      gesture.option = option;
      gesture.slice = cube.beginSlice(option);
    }

    const { delta, sign } = gesture.option!;
    const angle = (delta.x * x + delta.y * y) * sign / 85;
    gesture.angle = Math.max(-quarterTurn, Math.min(quarterTurn, angle));
    gesture.slice.setAngle(gesture.angle);
  });

  function endGesture(event: PointerEvent) {
    if (!gesture || gesture.id !== event.pointerId) return;
    const { slice, angle } = gesture;
    if (slice) {
      const direction = event.type === 'pointerup' && Math.abs(angle) > 0.17 ? Math.sign(angle) : 0;
      finishSlice(slice, angle, direction);
    }
    gesture = null;
    delete stage.dataset.dragging;
  }

  stage.addEventListener('pointerup', endGesture);
  stage.addEventListener('pointercancel', endGesture);
  stage.addEventListener('lostpointercapture', endGesture);
  stage.addEventListener('contextmenu', (event) => event.preventDefault());

  stage.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const orbit = cameraMoves[event.key];
    const move = faceMoves[event.key.toLowerCase()];
    if (orbit) {
      event.preventDefault();
      if (!gesture) cube.orbit(...orbit);
    }
    if (move) {
      event.preventDefault();
      if (event.repeat || gesture || settling) return;
      const direction = event.shiftKey ? -move.direction : move.direction;
      finishSlice(cube.beginSlice(move), 0, direction);
    }
  });

  mix.addEventListener('click', () => {
    if (gesture || settling) return;
    stopIdle();
    let previous: Move['axis'] | undefined;
    for (let index = 0; index < 18; index++) {
      const available = axes.filter((axis) => axis !== previous);
      const axis = available[Math.floor(Math.random() * available.length)];
      const layer = Math.random() < 0.5 ? 1 : -1;
      const direction = Math.random() < 0.5 ? 1 : -1;
      cube.beginSlice({ axis, layer }).finish(direction);
      previous = axis;
    }
    moveCount = 0;
    status.textContent = 'Cube scrambled.';
  });
}
