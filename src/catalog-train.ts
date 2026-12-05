// Locomotive and wheel frames adapted from Toyoda Masashi's sl -l.
// See public/sl-license.txt.
const engine = [
  '     ++      +------',
  '     ||      |+-+ |',
  '   /---------|| | |',
  '  + ========  +-+ |',
];
const wheels = [
  [' _|--O========O~\\-+', '//// \\_/      \\_/'],
  [' _|--/O========O\\-+', '//// \\_/      \\_/'],
  [' _|--/~O========O-+', '//// \\_/      \\_/'],
  [' _|--/~\\------/~\\-+', '//// \\_O========O'],
  [' _|--/~\\------/~\\-+', '//// \\O========O/'],
  [' _|--/~\\------/~\\-+', '//// O========O_/'],
];
const carriage = [
  '____________________',
  '|  ___ ___ ___ ___ |',
  '|  |_| |_| |_| |_| |',
  '|__________________|',
  '|__________________|',
  '   (O)        (O)',
];
const carriageWidth = 21;
const engineWidth = 21;
const chimney = 15;
const steam = ['.', 'o', '()', '( )', '.'];
const flip: Record<string, string> = { '/': '\\', '\\': '/', '(': ')', ')': '(' };

const engineFrames = wheels.map((pair) =>
  [...engine, ...pair].map((row) =>
    [...row.padEnd(engineWidth)].reverse().map((glyph) => flip[glyph] ?? glyph).join(''),
  ),
);

export function mountCatalogTrain() {
  const train = document.querySelector<HTMLPreElement>('#catalog-train')!;
  const runway = train.parentElement!;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let columns = 0;
  let visible = false;
  let timer = 0;
  let step = engineWidth - 7;

  function draw() {
    const includeCarriage = columns >= 41;
    const engineStart = includeCarriage ? carriageWidth : 0;
    const width = engineStart + engineWidth;
    const trip = columns + width + 8;
    const left = reducedMotion.matches ? Math.max(0, Math.floor((columns - width) / 2)) : step % trip - width;
    const rows = Array.from({ length: 9 }, () => Array<string>(columns).fill(' '));

    function stamp(y: number, x: number, text: string) {
      const row = rows[y];
      for (let i = Math.max(0, -x); i < text.length && x + i < columns; i++) {
        if (text[i] !== ' ') row[x + i] = text[i];
      }
    }

    engineFrames[step % engineFrames.length].forEach((line, y) => {
      if (includeCarriage) stamp(y + 2, left, carriage[y]);
      stamp(y + 2, left + engineStart, line);
    });
    if (includeCarriage) stamp(6, left + carriageWidth - 1, '==');

    for (let puff = steam.length - 1; puff >= 0; puff--) {
      const age = (step % 4) + puff * 4;
      const x = left + engineStart + chimney - Math.floor(age * 1.45);
      stamp(Math.max(0, 1 - Math.floor(age / 6)), x, steam[puff]);
    }

    train.textContent = rows.map((row) => row.join('').trimEnd()).join('\n');
  }

  function updatePlayback() {
    window.clearInterval(timer);
    draw();
    if (visible && !document.hidden && !reducedMotion.matches) {
      timer = window.setInterval(() => {
        step++;
        draw();
      }, 65);
    }
  }

  new ResizeObserver(() => {
    const glyphWidth = parseFloat(getComputedStyle(train).fontSize) * 0.6;
    columns = Math.max(1, Math.floor(runway.clientWidth / glyphWidth));
    draw();
  }).observe(runway);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  }).observe(runway);

  reducedMotion.addEventListener('change', updatePlayback);
  document.addEventListener('visibilitychange', updatePlayback);
}
