import {
  Euler, Group, Mesh, MeshBasicMaterial, OrthographicCamera,
  Quaternion, Raycaster, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const axes = ['x', 'y', 'z'] as const;
export type Axis = typeof axes[number];
export type Move = { axis: Axis; layer: number; direction: number };
export type DragOption = { delta: Vector2; axis: Axis; layer: number; sign: number };
export type ActiveSlice = { setAngle: (angle: number) => void; finish: (direction: number) => void };

const columns = 94;
const rows = 52;
const characterAspect = 0.6 / 0.94;
const aspect = columns / rows * characterAspect;
const quarterTurn = Math.PI / 2;
const axesVectors = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };

const faces = [
  ['x', 1, 'red'], ['x', -1, 'orange'],
  ['y', 1, 'yellow'], ['y', -1, 'white'],
  ['z', 1, 'green'], ['z', -1, 'blue'],
] as const;

const inks = ['', 'case', ...faces.map(([, , color]) => color)];
const idStep = 32;

// Encode the material ID in sRGB so the ASCII pass can color and shade it independently.
function materialFor(id: number) {
  return new MeshBasicMaterial({ color: id * idStep << 16, toneMapped: false });
}

function paintAscii(display: HTMLPreElement, pixels: Uint8Array) {
  const fragment = document.createDocumentFragment();
  let run = '';
  let ink = 0;

  function flush() {
    if (!run) return;
    if (ink === 0) {
      fragment.append(run);
    } else {
      const span = document.createElement('span');
      span.style.setProperty('--glyph-ink', `var(--cube-${inks[ink]})`);
      span.textContent = run;
      fragment.append(span);
    }
    run = '';
  }

  for (let row = rows - 1; row >= 0; row--) {
    for (let column = 0; column < columns; column++) {
      const offset = (row * columns + column) * 4;
      const color = Math.round(pixels[offset] / idStep);
      if (color !== ink) {
        flush();
        ink = color;
      }
      if (color <= 1) {
        run += color === 0 ? ' ' : ':';
      } else {
        const beveled = (column > 0 && pixels[offset - 4] !== pixels[offset])
          || (row < rows - 1 && pixels[offset + columns * 4] !== pixels[offset]);
        run += beveled ? '+' : '#';
      }
    }
    if (row) {
      if (ink !== 0) {
        flush();
        ink = 0;
      }
      run += '\n';
    }
  }
  flush();
  display.replaceChildren(fragment);
}

function dominantAxis(vector: Vector3) {
  return axes.reduce((best, axis) => Math.abs(vector[axis]) > Math.abs(vector[best]) ? axis : best);
}

export function createCubeScene(display: HTMLPreElement) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: false });
  if (!context) return null;

  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  renderer.setSize(columns, rows, false);
  renderer.setClearColor(0x000000, 0);
  const target = new WebGLRenderTarget(columns, rows, { colorSpace: SRGBColorSpace });
  const pixels = new Uint8Array(columns * rows * 4);

  const scene = new Scene();
  const cube = new Group();
  scene.add(cube);

  const height = 5.17;
  const camera = new OrthographicCamera(-height * aspect / 2, height * aspect / 2, height / 2, -height / 2, 0.1, 32);
  const orientation = new Quaternion().setFromEuler(new Euler(-0.46, 0.65, 0, 'YXZ'));
  const dragRotation = new Euler(0, 0, 0, 'YXZ');
  const rotation = new Quaternion();
  const primary = axes[Math.floor(Math.random() * axes.length)];
  const secondary = axes.filter((axis) => axis !== primary)[Math.floor(Math.random() * 2)];
  const drift = [{ axis: primary, speed: 0.44 }, { axis: secondary, speed: -0.29 }];
  let idle = false;
  let lastIdleRender = 0;

  const bodies: Mesh[] = [];
  const cubies: Group[] = [];
  const body = new RoundedBoxGeometry(0.94, 0.94, 0.94, 1, 0.06);
  const sticker = new RoundedBoxGeometry(0.84, 0.84, 0.025, 1, 0.012);
  const housing = materialFor(1);
  const materials = faces.map((_, index) => materialFor(index + 2));
  const front = new Vector3(0, 0, 1);

  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
    const piece = new Group();
    piece.position.set(x, y, z);
    const mesh = new Mesh(body, housing);
    piece.add(mesh);
    cube.add(piece);
    bodies.push(mesh);
    cubies.push(piece);

    faces.forEach(([axis, side], index) => {
      if (piece.position[axis] !== side) return;
      const normal = axesVectors[axis].clone().multiplyScalar(side);
      const tile = new Mesh(sticker, materials[index]);
      tile.position.copy(normal).multiplyScalar(0.47);
      tile.quaternion.setFromUnitVectors(front, normal);
      piece.add(tile);
    });
  }

  const raycaster = new Raycaster();
  let frame = 0;

  function render(time: number) {
    frame = 0;
    if (idle && lastIdleRender && time - lastIdleRender < 1_000 / 28) {
      scheduleRender();
      return;
    }
    if (idle) {
      const elapsed = lastIdleRender ? Math.min(time - lastIdleRender, 80) / 1_000 : 0;
      for (const { axis, speed } of drift) {
        orientation.premultiply(rotation.setFromAxisAngle(axesVectors[axis], speed * elapsed));
      }
      orientation.normalize();
      lastIdleRender = time;
    }
    camera.position.set(0, 0, 8).applyQuaternion(orientation);
    camera.quaternion.copy(orientation);
    camera.updateMatrixWorld();
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, columns, rows, pixels);
    renderer.setRenderTarget(null);

    paintAscii(display, pixels);
    if (idle) scheduleRender();
  }

  function scheduleRender() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function pick(clientX: number, clientY: number): DragOption[] | null {
    const rect = display.getBoundingClientRect();
    raycaster.setFromCamera(new Vector2(
      (clientX - rect.left) / rect.width * 2 - 1,
      1 - (clientY - rect.top) / rect.height * 2,
    ), camera);
    const [hit] = raycaster.intersectObjects(bodies, false);
    const piece = hit?.object.parent;
    if (!hit?.face || !piece) return null;

    const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const normalAxis = dominantAxis(normal);
    const normalSign = Math.sign(normal[normalAxis]);
    normal.copy(axesVectors[normalAxis]).multiplyScalar(normalSign);
    const projected = hit.point.clone().project(camera);

    return axes.filter((axis) => axis !== normalAxis).map((axis) => {
      const tangent = axesVectors[axis];
      const tip = hit.point.clone().add(tangent).project(camera);
      const delta = new Vector2((tip.x - projected.x) * rect.width, (projected.y - tip.y) * rect.height).normalize();
      const spin = new Vector3().crossVectors(normal, tangent);
      const rotationAxis = dominantAxis(spin);
      return { delta, axis: rotationAxis, layer: Math.round(piece.position[rotationAxis]), sign: Math.sign(spin[rotationAxis]) };
    });
  }

  function orbit(deltaX: number, deltaY: number) {
    dragRotation.set(-deltaY * 0.008, -deltaX * 0.008, 0, 'YXZ');
    orientation.multiply(rotation.setFromEuler(dragRotation)).normalize();
    scheduleRender();
  }

  function setIdleMotion(enabled: boolean) {
    if (idle === enabled) return;
    idle = enabled;
    lastIdleRender = 0;
    if (enabled) scheduleRender();
  }

  function beginSlice({ axis, layer }: Pick<Move, 'axis' | 'layer'>): ActiveSlice {
    const pivot = new Group();
    cube.add(pivot);
    const slice = cubies.filter((piece) => piece.position[axis] === layer);
    for (const piece of slice) pivot.attach(piece);

    function setAngle(angle: number) {
      pivot.rotation[axis] = angle;
      scheduleRender();
    }

    function finish(direction: number) {
      setAngle(direction * quarterTurn);
      for (const piece of slice) {
        cube.attach(piece);
        piece.position.round();
        piece.quaternion.normalize();
      }
      pivot.removeFromParent();
    }

    return { setAngle, finish };
  }

  render(performance.now());
  return { pick, orbit, beginSlice, setIdleMotion };
}
