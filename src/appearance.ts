import { animate, stagger } from 'animejs';

type Theme = 'light' | 'dark';

export function mountAppearance() {
  const root = document.documentElement;
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
  const switcher = document.querySelector<HTMLElement>('.themes')!;
  const buttons = switcher.querySelectorAll<HTMLButtonElement>('button[data-theme-option]');

  function setTheme(theme: Theme) {
    root.dataset.theme = theme;
    themeColor.content = theme === 'light' ? '#f5f5f5' : '#101010';
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.themeOption === theme));
    }
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const theme = button.dataset.themeOption === 'light' ? 'light' : 'dark';
      root.dataset.themeSwitching = '';
      setTheme(theme);
      try {
        localStorage.setItem('voiwdd-theme', theme);
      } catch {
        // The current theme still applies when browser storage is unavailable.
      }
    });
  }
  setTheme(root.dataset.theme === 'light' ? 'light' : 'dark');
  switcher.hidden = false;
}

export function mountCatalogEffects() {
  const catalog = document.querySelector<HTMLElement>('.catalog')!;
  const cards = [...catalog.querySelectorAll<HTMLElement>('.asset-entry')];
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  let frame = 0;
  let cursorX = 0;
  let cursorY = 0;

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) entry.target.toggleAttribute('data-in-view', entry.isIntersecting);
  });
  observer.observe(catalog);
  if (!cards.length) return;

  catalog.addEventListener('pointermove', (event) => {
    if (!pointer.matches || event.pointerType === 'touch') return;
    cursorX = event.clientX;
    cursorY = event.clientY;
    if (frame) return;

    frame = requestAnimationFrame(() => {
      frame = 0;
      const measurements = cards.map((card) => card.getBoundingClientRect());
      cards.forEach((card, index) => {
        const bounds = measurements[index];
        const x = cursorX - bounds.left;
        const y = cursorY - bounds.top;
        const outsideX = Math.max(-x, x - bounds.width, 0);
        const outsideY = Math.max(-y, y - bounds.height, 0);
        const distance = outsideX || outsideY
          ? Math.hypot(outsideX, outsideY)
          : Math.min(x, y, bounds.width - x, bounds.height - y);
        card.style.setProperty('--edge-power', String(Math.max(0, 1 - distance / 165)));
        if (distance >= 165) return;
        card.style.setProperty('--edge-x', `${x}px`);
        card.style.setProperty('--edge-y', `${y}px`);
      });
    });
  }, { passive: true });

  catalog.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const card of cards) card.style.removeProperty('--edge-power');
  });
}

function typeCharacters(length: number, delay: number, interval: number, render: (count: number) => void, finish?: () => void) {
  const typing = { count: 0 };
  let shown = 0;
  animate(typing, {
    count: length,
    delay,
    duration: length * interval,
    ease: 'linear',
    onUpdate: () => {
      const count = Math.floor(typing.count);
      if (count !== shown) {
        render(count);
        shown = count;
      }
    },
    onComplete: () => {
      if (shown < length) render(length);
      finish?.();
    },
  });
}

function typeParagraph(paragraph: HTMLElement, delay: number, interval: number) {
  const text = paragraph.textContent ?? '';
  const accessibleText = document.createElement('span');
  accessibleText.className = 'visually-hidden';
  accessibleText.textContent = text;

  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  const typed = document.createTextNode('');
  const pending = document.createElement('span');
  pending.className = 'typing-pending';
  pending.textContent = text;
  visual.append(typed, pending);
  paragraph.replaceChildren(accessibleText, visual);

  typeCharacters(text.length, delay, interval, (count) => {
    typed.data = text.slice(0, count);
    pending.textContent = text.slice(count);
  }, () => { paragraph.textContent = text; });
}

export function playPageEntrance() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const letters = [...document.querySelectorAll('#intro-title > span')];
  for (const letter of letters) letter.setAttribute('data-untyped', '');
  typeCharacters(letters.length, 140, 118, (count) => {
    for (const letter of letters.slice(0, count)) letter.removeAttribute('data-untyped');
  });
  typeParagraph(document.querySelector<HTMLElement>('.profile-role')!, 770, 37);
  typeParagraph(document.querySelector<HTMLElement>('.intro')!, 1_570, 25);

  animate('.profile-art', {
    opacity: [0, 1],
    translateY: [7, 0],
    duration: 800,
    ease: 'out(3)',
  });
  animate('.contacts [data-intro]', {
    opacity: [0, 1],
    translateY: [7, 0],
    delay: stagger(80, { start: 720 }),
    duration: 640,
    ease: 'out(3)',
  });

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      animate(entry.target, {
        opacity: [0.35, 1],
        translateY: [10, 0],
        duration: 320,
        ease: 'out(3)',
      });
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 });

  for (const element of document.querySelectorAll('.release-notice:not([hidden]), .catalog-empty, .asset-entry')) {
    observer.observe(element);
  }
}
