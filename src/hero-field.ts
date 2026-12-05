type Ripple = { x: number; y: number; startedAt: number };

const lifetime = 1_350;
const maxRadius = 290;

export function mountHeroField() {
  const hero = document.querySelector<HTMLElement>('.hero')!;
  const canvas = hero.querySelector<HTMLCanvasElement>('.hero-field')!;
  const canvasContext = canvas.getContext('2d');
  if (!canvasContext) return;
  const context = canvasContext;

  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (any-hover: hover)');
  const spacing = parseFloat(getComputedStyle(hero).getPropertyValue('--hero-grid-gap'));
  let ripples: Ripple[] = [];
  let frame = 0;
  let width = 0;
  let height = 0;
  let lastDraw = 0;

  new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.fillStyle = '#fff';
  }).observe(hero);

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    ripples = [];
    context.clearRect(0, 0, width, height);
  }

  function draw(now: number) {
    frame = 0;
    if (now - lastDraw >= 32) {
      lastDraw = now;
      context.clearRect(0, 0, width, height);
      ripples = ripples.filter((ripple) => now - ripple.startedAt < lifetime);
      const rings = ripples.map((ripple) => {
        const age = (now - ripple.startedAt) / lifetime;
        return { ...ripple, radius: age * maxRadius, strength: (1 - age) ** 1.45 };
      });

      for (let y = (height / 2) % spacing; y < height; y += spacing) {
        for (let x = (width / 2) % spacing; x < width; x += spacing) {
          let strength = 0;
          for (const ring of rings) {
            const offset = Math.hypot(x - ring.x, y - ring.y) - ring.radius;
            const crest = Math.max(0, 1 - Math.abs(offset) / 19);
            const echo = Math.max(0, 1 - Math.abs(offset + spacing * 1.5) / 17);
            strength += (crest + echo * 0.42) * ring.strength;
          }
          if (strength < 0.09) continue;
          context.globalAlpha = Math.min(strength * 0.48, 0.62);
          context.fillRect(x - 1.5, y - 1.5, 3, 3);
          if (strength > 0.5) {
            context.fillRect(x - 3.5, y - 0.5, 7, 1);
            context.fillRect(x - 0.5, y - 3.5, 1, 7);
          }
        }
      }
    }
    if (ripples.length) frame = requestAnimationFrame(draw);
  }

  function emit(event: PointerEvent) {
    if (!motion.matches || event.pointerType === 'touch' || event.buttons) return;
    const bounds = hero.getBoundingClientRect();
    const now = performance.now();
    const ripple = { x: event.clientX - bounds.left, y: event.clientY - bounds.top, startedAt: now };
    const last = ripples.at(-1);
    if (last && (now - last.startedAt < 100 || Math.hypot(ripple.x - last.x, ripple.y - last.y) < 35)) return;
    ripples = [...ripples.slice(-6), ripple];
    if (!frame) frame = requestAnimationFrame(draw);
  }

  hero.addEventListener('pointerenter', emit, { passive: true });
  hero.addEventListener('pointermove', emit, { passive: true });
  motion.addEventListener('change', () => { if (!motion.matches) stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
}
