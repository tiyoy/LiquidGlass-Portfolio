import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  ClampToEdgeWrapping,
  Color,
  ColorManagement,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Raycaster,
  RepeatWrapping,
  Scene,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three';

export interface LanyardOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  avatarUrl: string;
  name: string;
  role: string;
  headline: string;
  email: string;
  location: string;
  strapText?: string;
  onReady?: () => void;
  onError?: () => void;
}

export interface LanyardController {
  flip: () => void;
  reset: () => void;
  dispose: () => void;
}

interface PathLike {
  moveTo(x: number, y: number): unknown;
  lineTo(x: number, y: number): unknown;
  bezierCurveTo(
    c1x: number,
    c1y: number,
    c2x: number,
    c2y: number,
    x: number,
    y: number
  ): unknown;
}

interface CardLayout {
  width: number;
  height: number;
  radius: number;
  slot: { width: number; height: number; y: number };
  ringY: number;
  hangY: number;
}

interface Body {
  position: Vector3;
  previous: Vector3;
  velocity: Vector3;
  quaternion: Quaternion;
  previousQuaternion: Quaternion;
  angular: Vector3;
  mass: number;
  inverseInertia: Vector3;
  hang: Vector3;
}

interface Grab {
  local: Vector3;
  rotation: Quaternion;
  reach: number;
  from: Vector3;
  target: Vector3;
}

interface Simulation {
  nodes: Vector3[];
  previous: Vector3[];
  velocities: Vector3[];
  lengths: Float64Array;
  impulses: Float64Array;
  rest: number;
  anchor: Vector3;
  body: Body;
  grab: Grab | null;
  turn: number;
  twist: number;
  twistRaw: number;
  calm: number;
}

interface Physics {
  gravity: number;
  hold: number;
  stiffness: number;
  spring: number;
  bandDamping: number;
  linearDrag: number;
  angularDrag: number;
  air: number;
  broadside: number;
  spinAir: number;
  nodeDrag: number;
  nodeAir: number;
  twist: number;
  twistDamping: number;
  grip: number;
  gripDamping: number;
  breeze: number;
}

interface Press {
  x: number;
  y: number;
  time: number;
  point: Vector3;
}

// ============================================================================
// Exact Geometry & Physics Constants (Modelled after tiyoy.vercel.app Lanyard)
// ============================================================================

const CARD_WIDTH = 1.6;
const CARD_HEIGHT = 2.25;
const CORNER_RADIUS = 0.3;
const THICKNESS = 0.018;
const BEVEL = 0.007;
const JOINTS = 4;
const NODE_WEIGHT = 1 / 0.05;
const MAX_STEP_ACTIVE = 1 / 180;
const MAX_STEP_IDLE = 1 / 120;
const SLEEP_AFTER_CALM = 5; // detik tenang sebelum render loop benar-benar berhenti (0% GPU idle)
const MAX_DPR_DESKTOP = 2;
const MAX_DPR_MOBILE = 1.5;
const MIN_QUALITY_SCALE = 0.6;
const SLOW_FRAME_MS = 21; // ~<48fps → turunkan resolusi render
const FAST_FRAME_MS = 13.5; // ~>74fps → naikkan resolusi render
const QUALITY_WARMUP_FRAMES = 30;
const QUALITY_COOLDOWN_FRAMES = 60;
const ITERATIONS = 3;
const SAMPLES = 24;
const FOV = 24;
const STRAP_BASE_WIDTH = 0.36;
const STRAP_WIDTH_MULT = 0.8;
const STRAP_LENGTH_RATIO = 0.14;
const CARD_VIEW_SIZE = 0.72;
const RING_RADIUS = 0.095;
const RING_TUBE = 0.0135;
const EYELET_RADIUS = 0.036;
const CLAMP_BODY = 0.15;
const BAND_COLUMNS = [0, 0.07, 0.93, 1];
const BAND_BEND = [-0.95, -0.28, 0.28, 0.95];
const FLIP_SPIN = 9;

// Card Art Canvas Space (1024 x 1440 logical, rendered at 1x — crisp text & portrait on HiDPI)
const ART_W = 1024;
const ART_H = 1440;
const ART_SCALE = 1;
const DISPLAY_FONT = "'Space Grotesk', 'Segoe UI', system-ui, sans-serif";
const SANS_FONT = "'DM Sans', 'Segoe UI', system-ui, sans-serif";
const MONO_FONT = "'JetBrains Mono', ui-monospace, 'Courier New', monospace";

// Solid Colors Only (Strict Zero-Gradient Policy — Sapphire Blue #0F52BA)
const SAPPHIRE_SOLID = '#0F52BA';
const SAPPHIRE_LIGHT = '#609BF2';
const CARD_DARK_BG = '#0B1220';
const CARD_STAGE_BG = '#131F38';
const CARD_BORDER_INK = 'rgba(255, 255, 255, 0.16)';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const seeded = (start: number) => {
  let state = start >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const traceRoundedRect = (
  path: PathLike,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) => {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const k = r * 0.4477;
  path.moveTo(x + r, y);
  path.lineTo(x + width - r, y);
  path.bezierCurveTo(x + width - k, y, x + width, y + k, x + width, y + r);
  path.lineTo(x + width, y + height - r);
  path.bezierCurveTo(x + width, y + height - k, x + width - k, y + height, x + width - r, y + height);
  path.lineTo(x + r, y + height);
  path.bezierCurveTo(x + k, y + height, x, y + height - k, x, y + height - r);
  path.lineTo(x, y + r);
  path.bezierCurveTo(x, y + k, x + k, y, x + r, y);
};

// ============================================================================
// Card & Strap HiDPI Canvas Artwork (Zero Gradients, Zero Emojis)
// ============================================================================

function makeHiDpiCanvas(width: number, height: number, scale: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }
  return { canvas, ctx };
}

function setLetterSpacing(ctx: CanvasRenderingContext2D, px: number) {
  (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${px}px`;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  family: string,
  startSize: number,
  maxWidth: number,
  minSize = 32
) {
  let size = startSize;
  ctx.font = `${weight} ${size}px ${family}`;
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  return size;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].replace(/[.,;:\s]+$/, '')}...`;
    return kept;
  }
  return lines;
}

/** Faceted portrait silhouette matching tiyoy.vercel.app lanyard card */
function blobPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number) {
  const points: Array<[number, number]> = [
    [0.28, 0],
    [0.72, 0],
    [0.95, 0.2],
    [0.94, 0.77],
    [0.74, 1],
    [0.24, 1],
    [0.05, 0.76],
    [0.06, 0.22],
  ];
  ctx.beginPath();
  points.forEach(([px, py], index) => {
    const x = cx - w / 2 + px * w;
    const y = cy - h / 2 + py * h;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function paintCardBase(ctx: CanvasRenderingContext2D) {
  // Pure solid dark architectural slate base (Zero gradients)
  ctx.fillStyle = CARD_DARK_BG;
  ctx.fillRect(0, 0, ART_W, ART_H);

  // Subtle solid Sapphire top accent strip inside bezel border
  ctx.fillStyle = SAPPHIRE_SOLID;
  ctx.fillRect(0, 0, ART_W, 14);

  // Crisp inner hairline frame
  roundRectPath(ctx, 26, 26, ART_W - 52, ART_H - 52, 62);
  ctx.strokeStyle = CARD_BORDER_INK;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function paintCardFooter(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = CARD_BORDER_INK;
  ctx.fillRect(72, 1290, ART_W - 144, 3);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 30px ${MONO_FONT}`;
  setLetterSpacing(ctx, 3);
  ctx.textAlign = 'left';
  ctx.fillText('PERSONAL PORTFOLIO', 72, 1360);
  ctx.textAlign = 'right';
  ctx.fillText(String(new Date().getFullYear()), ART_W - 72, 1360);
  ctx.textAlign = 'left';
  setLetterSpacing(ctx, 0);
}

function paintFrontCard(
  name: string,
  role: string,
  location: string,
  avatar: HTMLImageElement | null
): HTMLCanvasElement {
  const { canvas, ctx } = makeHiDpiCanvas(ART_W, ART_H, ART_SCALE);
  if (!ctx) return canvas;

  paintCardBase(ctx);

  // Top label + AVAILABLE status pill (cleanly below punched slot hole)
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = `500 32px ${MONO_FONT}`;
  setLetterSpacing(ctx, 4);
  ctx.textAlign = 'left';
  ctx.fillText('WEB DEVELOPER', 72, 232);
  setLetterSpacing(ctx, 0);

  const pill = { w: 292, h: 68 };
  const pillX = ART_W - 72 - pill.w;
  roundRectPath(ctx, pillX, 232 - pill.h / 2, pill.w, pill.h, pill.h / 2);
  ctx.fillStyle = '#0F291E';
  ctx.fill();
  ctx.strokeStyle = '#22C55E';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.arc(pillX + 38, 232, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#DCFCE7';
  ctx.font = `600 28px ${MONO_FONT}`;
  setLetterSpacing(ctx, 2);
  ctx.fillText('AVAILABLE', pillX + 64, 234);
  setLetterSpacing(ctx, 0);

  // Portrait Stage (Solid Deep Slate + Crisp Architectural Orbital Rings)
  const stage = { x: 60, y: 300, w: ART_W - 120, h: 620 };
  roundRectPath(ctx, stage.x, stage.y, stage.w, stage.h, 56);
  ctx.fillStyle = CARD_STAGE_BG;
  ctx.fill();
  ctx.strokeStyle = 'rgba(96, 155, 242, 0.28)';
  ctx.lineWidth = 3;
  ctx.stroke();

  const cx = ART_W / 2;
  const cy = stage.y + stage.h / 2;

  ctx.save();
  roundRectPath(ctx, stage.x, stage.y, stage.w, stage.h, 56);
  ctx.clip();

  // Concentric solid vector rings (no gradients)
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(96, 155, 242, 0.22)';
  ctx.beginPath();
  ctx.arc(cx, cy, 250, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([12, 14]);
  ctx.strokeStyle = 'rgba(96, 155, 242, 0.34)';
  ctx.beginPath();
  ctx.arc(cx, cy, 325, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Faceted geometric portrait cutout (matching tiyoy.vercel.app silhouette)
  const bh = stage.h;
  const bw = Math.round(stage.h * (370 / 450));

  ctx.save();
  blobPath(ctx, cx, cy, bw, bh);
  ctx.fillStyle = '#1E335B';
  ctx.fill();
  ctx.restore();

  if (avatar && avatar.naturalWidth > 0) {
    ctx.save();
    blobPath(ctx, cx, cy, bw, bh);
    ctx.clip();
    const scale = Math.max(bw / avatar.naturalWidth, bh / avatar.naturalHeight);
    const dw = avatar.naturalWidth * scale;
    const dh = avatar.naturalHeight * scale;
    ctx.drawImage(avatar, cx - dw / 2, cy - dh / 2, dw, dh);
    ctx.restore();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 220px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CM', cx, cy + 8);
  }

  blobPath(ctx, cx, cy, bw, bh);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Name, Role & Location
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  setLetterSpacing(ctx, -2);
  fitFont(ctx, name, 700, DISPLAY_FONT, 114, ART_W - 144, 56);
  ctx.fillText(name, 72, 1044);
  setLetterSpacing(ctx, 0);

  ctx.fillStyle = SAPPHIRE_LIGHT;
  fitFont(ctx, role, 600, SANS_FONT, 46, ART_W - 144, 28);
  ctx.fillText(role, 72, 1114);

  if (location) {
    ctx.strokeStyle = SAPPHIRE_LIGHT;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(88, 1168, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 34px ${MONO_FONT}`;
    setLetterSpacing(ctx, 1);
    fitFont(ctx, location, 500, MONO_FONT, 34, ART_W - 190, 24);
    ctx.fillText(location, 118, 1180);
    setLetterSpacing(ctx, 0);
  }

  paintCardFooter(ctx);
  return canvas;
}

function paintBackCard(headline: string, email: string, location: string): HTMLCanvasElement {
  const { canvas, ctx } = makeHiDpiCanvas(ART_W, ART_H, ART_SCALE);
  if (!ctx) return canvas;

  paintCardBase(ctx);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 34px ${MONO_FONT}`;
  setLetterSpacing(ctx, 4);
  ctx.fillText("LET'S CONNECT", 72, 232);
  setLetterSpacing(ctx, 0);

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 116px ${DISPLAY_FONT}`;
  setLetterSpacing(ctx, -4);
  ctx.fillText('Ide bagus', 72, 438);
  ctx.fillText('layak jadi', 72, 560);
  // Solid Sapphire accent (Zero gradients)
  ctx.fillStyle = SAPPHIRE_LIGHT;
  ctx.fillText('kenyataan.', 72, 682);
  setLetterSpacing(ctx, 0);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `500 40px ${SANS_FONT}`;
  wrapLines(ctx, headline, ART_W - 144, 3).forEach((line, index) => {
    ctx.fillText(line, 72, 788 + index * 58);
  });

  const rows: Array<[string, string]> = [
    ['EMAIL', email],
    ['LOKASI', location],
  ];

  rows.forEach(([label, value], index) => {
    const y = 1072 + index * 112;
    ctx.fillStyle = CARD_BORDER_INK;
    ctx.fillRect(72, y - 62, ART_W - 144, 3);
    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 26px ${MONO_FONT}`;
    setLetterSpacing(ctx, 4);
    ctx.fillText(label, 72, y - 18);
    setLetterSpacing(ctx, 0);
    ctx.fillStyle = '#FFFFFF';
    fitFont(ctx, value, 700, SANS_FONT, 44, ART_W - 144, 26);
    ctx.fillText(value, 72, y + 32);
  });

  paintCardFooter(ctx);
  return canvas;
}

/**
 * Motif tali lanyard: Biru Safir Solid (#0F52BA), jahitan putus-putus putih,
 * dan teks berulang tajam (100% solid colors, 0 gradients, 0 emojis).
 */
function paintStrapTextureCanvas(text: string): { canvas: HTMLCanvasElement; tileRatio: number } {
  const width = 960;
  const height = 160;
  const repeats = 3;

  // Step 1: draw horizontally (1x crisp strap art)
  const horiz = makeHiDpiCanvas(width, height, 1);
  const hctx = horiz.ctx;
  if (hctx) {
    // Pure solid Sapphire Blue strap fill
    hctx.fillStyle = SAPPHIRE_SOLID;
    hctx.fillRect(0, 0, width, height);

    // Subtle darker solid edge piping
    hctx.fillStyle = '#0B3D8C';
    hctx.fillRect(0, 0, width, 10);
    hctx.fillRect(0, height - 10, width, 10);

    // Dashed woven edge stitching
    hctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
    hctx.lineWidth = 3;
    hctx.setLineDash([16, 12]);
    [20, height - 20].forEach((y) => {
      hctx.beginPath();
      hctx.moveTo(0, y);
      hctx.lineTo(width, y);
      hctx.stroke();
    });
    hctx.setLineDash([]);

    const label = `${text}   /`;
    const unit = width / repeats;
    hctx.font = `700 40px ${MONO_FONT}`;
    setLetterSpacing(hctx, 5);
    const measured = hctx.measureText(label).width;
    const size = Math.min(54, Math.floor((40 * unit * 0.82) / Math.max(measured, 1)));
    hctx.font = `700 ${size}px ${MONO_FONT}`;
    hctx.fillStyle = '#FFFFFF';
    hctx.textAlign = 'center';
    hctx.textBaseline = 'middle';
    for (let i = 0; i < repeats; i++) {
      hctx.fillText(label, unit * (i + 0.5), height / 2 + 2);
    }
  }

  // Step 2: rotate 90deg onto vertical UV strap canvas (across x along)
  const across = 160;
  const along = Math.round((width / height) * across);
  const out = document.createElement('canvas');
  out.width = across;
  out.height = along;
  const octx = out.getContext('2d');
  if (octx) {
    octx.fillStyle = SAPPHIRE_SOLID;
    octx.fillRect(0, 0, across, along);
    octx.save();
    octx.translate(across, 0);
    octx.rotate(Math.PI / 2);
    octx.drawImage(horiz.canvas, 0, 0, along, across);
    octx.restore();
  }

  return { canvas: out, tileRatio: along / across };
}

// ============================================================================
// Three.js Procedural Geometries, Environment & Normal Maps
// ============================================================================

const createCardLayout = (): CardLayout => {
  const width = CARD_WIDTH;
  const height = CARD_HEIGHT;
  const radius = mix(0.03, Math.min(width, height) * 0.2, clamp(CORNER_RADIUS, 0, 1));
  const slot = { width: 0.34, height: 0.07, y: height / 2 - 0.13 };
  const ringY = height / 2 - 0.055;
  return { width, height, radius, slot, ringY, hangY: ringY + RING_RADIUS };
};

const buildCardGeometry = (layout: CardLayout) => {
  const { width, height, radius, slot } = layout;
  const outline = new Shape();
  traceRoundedRect(
    outline,
    -width / 2 + BEVEL,
    -height / 2 + BEVEL,
    width - BEVEL * 2,
    height - BEVEL * 2,
    Math.max(radius - BEVEL, 0.005)
  );
  const hole = new Path();
  traceRoundedRect(
    hole,
    -slot.width / 2 - BEVEL,
    slot.y - slot.height / 2 - BEVEL,
    slot.width + BEVEL * 2,
    slot.height + BEVEL * 2,
    slot.height / 2 + BEVEL
  );
  outline.holes.push(hole);

  const body = new ExtrudeGeometry(outline, {
    depth: THICKNESS,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 3,
    curveSegments: 18,
  });
  body.translate(0, 0, -THICKNESS / 2);

  // ShapeGeometry inherits the exact punched slot hole so the ring loops visibly through!
  const face = new ShapeGeometry(outline, 18);
  const position = face.getAttribute('position');
  const uv = face.getAttribute('uv');
  for (let i = 0; i < position.count; i++) {
    uv.setXY(
      i,
      (position.getX(i) + width / 2) / width,
      (position.getY(i) + height / 2) / height
    );
  }
  uv.needsUpdate = true;
  return { body, face };
};

const buildClampGeometry = (width: number) => {
  const shape = new Shape();
  const w = width * 1.16;
  traceRoundedRect(
    shape,
    -w / 2 + 0.014,
    -CLAMP_BODY / 2 + 0.014,
    w - 0.028,
    CLAMP_BODY - 0.028,
    0.024
  );
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 4,
    curveSegments: 8,
  });
  geometry.translate(0, 0, -0.01);
  return geometry;
};

const buildBandGeometry = (count: number) => {
  const columns = BAND_COLUMNS.length;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * columns * 3), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(count * columns * 3), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(count * columns * 2), 2));
  const index: number[] = [];
  for (let i = 0; i < count - 1; i++) {
    for (let c = 0; c < columns - 1; c++) {
      const a = i * columns + c;
      index.push(a, a + columns, a + 1, a + 1, a + columns, a + columns + 1);
    }
  }
  geometry.setIndex(index);
  return geometry;
};

const buildStudioEnvironment = (renderer: WebGLRenderer) => {
  const envScene = new Scene();
  envScene.background = new Color(0.04, 0.04, 0.05);
  const geometry = new PlaneGeometry(1, 1);
  const materials: Material[] = [];
  const addPanel = (
    intensity: number,
    position: [number, number, number],
    scale: [number, number],
    rotation = 0
  ) => {
    const material = new MeshBasicMaterial({
      color: new Color(intensity, intensity, intensity),
      side: DoubleSide,
    });
    materials.push(material);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(scale[0], scale[1], 1);
    mesh.lookAt(0, 0, 0);
    mesh.rotateZ(rotation);
    envScene.add(mesh);
  };

  addPanel(2.6, [0, 4.5, 8], [9, 4]);
  addPanel(6, [-5.5, 0.5, 7], [0.9, 14]);
  addPanel(4, [5, -0.5, 8], [0.6, 14]);
  addPanel(3.5, [0, -1, 9], [24, 0.35], Math.PI / 3);
  addPanel(2.5, [1, 2.5, 9], [24, 0.2], Math.PI / 3);
  addPanel(1.4, [0, 6, -6], [12, 4]);
  addPanel(0.5, [0, -7, 1], [16, 6]);
  addPanel(0.9, [8, 0, -2], [4, 10]);

  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  geometry.dispose();
  materials.forEach((m) => m.dispose());
  return target;
};

const buildGrainTexture = () => {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new CanvasTexture(canvas);
  const random = seeded(7);
  const field = Float32Array.from({ length: size * size }, () => random());
  const height = (x: number, y: number) => {
    let sum = 0;
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        sum += field[((y + j + size) % size) * size + ((x + i + size) % size)];
      }
    }
    return (sum / 9) * 1.6;
  };
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = height((x - 1 + size) % size, y) - height((x + 1) % size, y);
      const ny = height(x, (y - 1 + size) % size) - height(x, (y + 1) % size);
      const length = Math.hypot(nx, ny, 1);
      const i = (y * size + x) * 4;
      image.data[i] = ((nx / length) * 0.5 + 0.5) * 255;
      image.data[i + 1] = ((ny / length) * 0.5 + 0.5) * 255;
      image.data[i + 2] = ((1 / length) * 0.5 + 0.5) * 255;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(5, 7);
  return texture;
};

const buildWeaveTexture = () => {
  const size = 64;
  const threads = 8;
  const random = seeded(19);
  const fiber = Float32Array.from({ length: size * size }, () => random());
  const profile = (f: number) => Math.sqrt(Math.max(0, 1 - 4 * f * f));
  const height = (x: number, y: number) => {
    const px = ((x % size) + size) % size;
    const py = ((y % size) + size) % size;
    const u = (px / size) * threads;
    const v = (py / size) * threads;
    const cu = Math.floor(u);
    const cv = Math.floor(v);
    const fu = u - cu - 0.5;
    const fv = v - cv - 0.5;
    const lift = (cu + cv) % 2 === 0;
    const warp = profile(fu) * (0.55 + 0.45 * Math.cos(fv * Math.PI * (lift ? 1 : 0.6)));
    const weft = profile(fv) * (0.55 + 0.45 * Math.cos(fu * Math.PI * (lift ? 0.6 : 1)));
    return (lift ? Math.max(warp, weft * 0.7) : Math.max(weft, warp * 0.7)) + fiber[py * size + px] * 0.08;
  };
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (height(x - 1, y) - height(x + 1, y)) * 1.6;
      const ny = (height(x, y - 1) - height(x, y + 1)) * 1.6;
      const length = Math.hypot(nx, ny, 1);
      const i = (y * size + x) * 4;
      data[i] = ((nx / length) * 0.5 + 0.5) * 255;
      data[i + 1] = ((ny / length) * 0.5 + 0.5) * 255;
      data[i + 2] = ((1 / length) * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }
  const texture = new DataTexture(data, size, size);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
};

// ============================================================================
// 6-DOF Quaternion Rigid-Body + Strap Simulation (XPBD / Impulse Solver)
// ============================================================================

const createSimulation = (): Simulation => {
  const vectors = () => Array.from({ length: JOINTS + 1 }, () => new Vector3());
  return {
    nodes: vectors(),
    previous: vectors(),
    velocities: vectors(),
    lengths: new Float64Array(JOINTS),
    impulses: new Float64Array(JOINTS),
    rest: 1,
    anchor: new Vector3(),
    body: {
      position: new Vector3(),
      previous: new Vector3(),
      velocity: new Vector3(),
      quaternion: new Quaternion(),
      previousQuaternion: new Quaternion(),
      angular: new Vector3(),
      mass: 1,
      inverseInertia: new Vector3(1, 1, 1),
      hang: new Vector3(),
    },
    grab: null,
    turn: 0,
    twist: 0,
    twistRaw: 0,
    calm: 0,
  };
};

const scratch = {
  a: new Vector3(),
  b: new Vector3(),
  c: new Vector3(),
  d: new Vector3(),
  e: new Vector3(),
  f: new Vector3(),
  g: new Vector3(),
  pin: new Vector3(),
  q: new Quaternion(),
  r: new Quaternion(),
};

const applyInverseInertia = (body: Body, vector: Vector3, out: Vector3) => {
  scratch.r.copy(body.quaternion).invert();
  out.copy(vector).applyQuaternion(scratch.r);
  out.set(
    out.x * body.inverseInertia.x,
    out.y * body.inverseInertia.y,
    out.z * body.inverseInertia.z
  );
  return out.applyQuaternion(body.quaternion);
};

const rotateBody = (q: Quaternion, w: Vector3) => {
  const { x: qx, y: qy, z: qz, w: qw } = q;
  q.x += 0.5 * (w.x * qw + w.y * qz - w.z * qy);
  q.y += 0.5 * (w.y * qw + w.z * qx - w.x * qz);
  q.z += 0.5 * (w.z * qw + w.x * qy - w.y * qx);
  q.w += 0.5 * (-w.x * qx - w.y * qy - w.z * qz);
  q.normalize();
};

const bodyWeight = (body: Body, r: Vector3, normal: Vector3) => {
  const rn = scratch.c.crossVectors(r, normal);
  return 1 / body.mass + rn.dot(applyInverseInertia(body, rn, scratch.d));
};

const pushBody = (body: Body, r: Vector3, impulse: Vector3) => {
  body.position.addScaledVector(impulse, 1 / body.mass);
  rotateBody(
    body.quaternion,
    applyInverseInertia(body, scratch.e.crossVectors(r, impulse), scratch.f)
  );
};

const solveSegment = (sim: Simulation, i: number, h: number, physics: Physics) => {
  const { nodes, body } = sim;
  const a = nodes[i];
  const wa = i === 0 ? 0 : NODE_WEIGHT;
  const last = i === JOINTS - 1;
  const r = scratch.g;
  let b = nodes[i + 1];
  if (last) {
    r.copy(body.hang).applyQuaternion(body.quaternion);
    b = scratch.b.copy(body.position).add(r);
  }
  const delta = scratch.a.subVectors(b, a);
  const length = delta.length();
  const stretch = length - sim.rest;
  if (stretch <= 0 || length < 1e-9) return;
  const normal = delta.divideScalar(length);
  const wb = last ? bodyWeight(body, r, normal) : NODE_WEIGHT;
  const rate = (length - sim.lengths[i]) / h;
  const tension =
    physics.hold * Math.tanh((physics.stiffness * stretch) / physics.hold) +
    physics.spring * stretch +
    physics.bandDamping * Math.max(0, rate);
  const room = tension * h * h - sim.impulses[i];
  if (room <= 0) return;
  const lambda = Math.min(stretch / (wa + wb), room);
  sim.impulses[i] += lambda;
  if (wa) a.addScaledVector(normal, lambda * wa);
  if (last) pushBody(body, r, normal.multiplyScalar(-lambda));
  else b.addScaledVector(normal, -lambda * wb);
};

const solvePin = (body: Body, grab: Grab, target: Vector3) => {
  const r = scratch.g.copy(grab.local).applyQuaternion(body.quaternion);
  const delta = scratch.a.copy(target).sub(body.position).sub(r);
  const distance = delta.length();
  if (distance < 1e-9) return;
  const normal = delta.divideScalar(distance);
  const lambda = distance / bodyWeight(body, r, normal);
  pushBody(body, r, normal.multiplyScalar(lambda));
};

const placeHanging = (sim: Simulation, layout: CardLayout, intro: boolean) => {
  const { nodes, previous, velocities, body, anchor } = sim;
  nodes[0].copy(anchor);
  for (let i = 1; i <= JOINTS; i++) {
    nodes[i].copy(nodes[i - 1]);
    if (intro) nodes[i].x += sim.rest;
    else nodes[i].y -= sim.rest;
  }
  body.quaternion.identity();
  if (intro) body.quaternion.setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2);
  body.hang.set(0, layout.hangY, 0);
  const offset = scratch.a.copy(body.hang).applyQuaternion(body.quaternion);
  body.position.copy(nodes[JOINTS]).sub(offset);
  body.previous.copy(body.position);
  body.previousQuaternion.copy(body.quaternion);
  body.velocity.set(0, 0, 0);
  body.angular.set(0, 0, 0);
  for (let i = 0; i <= JOINTS; i++) {
    previous[i].copy(nodes[i]);
    velocities[i].set(0, 0, 0);
  }
  sim.lengths.fill(sim.rest);
  sim.turn = 0;
  sim.twist = 0;
  sim.twistRaw = 0;
  sim.calm = 0;
};

const configureSimulation = (sim: Simulation, layout: CardLayout, length: number) => {
  sim.rest = length / JOINTS;
  const { width, height } = layout;
  const body = sim.body;
  const t = THICKNESS + BEVEL * 2;
  body.mass = 1;
  body.inverseInertia.set(
    12 / (height * height + t * t),
    12 / (width * width + t * t),
    12 / (width * width + height * height)
  );
  body.hang.set(0, layout.hangY, 0);
};

const stepSimulation = (
  sim: Simulation,
  dt: number,
  physics: Physics,
  time: number,
  maxStep: number
) => {
  const steps = Math.max(1, Math.ceil(dt / maxStep - 1e-6));
  const h = dt / steps;
  const { nodes, previous, velocities, body } = sim;
  // Gentle organic left-right pendulum breeze (no vertical bouncing force)
  const windX =
    physics.breeze *
    (Math.sin(time * 0.85) * 0.72 + Math.sin(time * 1.55 + 1.3) * 0.28) *
    1.65;
  const windZ = physics.breeze * Math.sin(time * 0.52 + 0.7) * 0.22;
  const grab = sim.grab;
  const pin = scratch.pin;
  const nodeDrag = Math.exp(-physics.nodeDrag * h);
  const linearDrag = Math.exp(-physics.linearDrag * h);
  const angularDrag = Math.exp(-physics.angularDrag * h);

  for (let s = 0; s < steps; s++) {
    for (let i = 1; i < JOINTS; i++) {
      const v = velocities[i];
      v.y -= physics.gravity * h;
      v.x += windX * h;
      v.z += windZ * h;
      previous[i].copy(nodes[i]);
      nodes[i].addScaledVector(v, h);
    }

    body.previous.copy(body.position);
    body.previousQuaternion.copy(body.quaternion);
    const q = body.quaternion;

    if (grab) {
      const turn = scratch.q.copy(grab.rotation).multiply(scratch.r.copy(q).invert());
      if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
      const torque = scratch.a.set(turn.x, turn.y, turn.z).multiplyScalar(2 * physics.grip);
      torque.addScaledVector(body.angular, -physics.gripDamping);
      body.angular.addScaledVector(applyInverseInertia(body, torque, scratch.b), h);
    }

    const up = scratch.a.set(0, 1, 0).applyQuaternion(q);
    const front = scratch.b.set(-up.x * up.z, -up.y * up.z, 1 - up.z * up.z);
    if (front.lengthSq() > 1e-3) {
      const facing = scratch.d.set(0, 0, 1).applyQuaternion(q);
      const raw = Math.atan2(scratch.e.crossVectors(front, facing).dot(up), front.dot(facing));
      let turned = raw - sim.twistRaw;
      if (turned > Math.PI) turned -= Math.PI * 2;
      else if (turned < -Math.PI) turned += Math.PI * 2;
      sim.twist += turned;
      sim.twistRaw = raw;
    }

    if (!grab) {
      const spin = body.angular.dot(up);
      body.angular.addScaledVector(
        up,
        (physics.twist * (sim.turn - sim.twist) - physics.twistDamping * spin) * h
      );
    }

    body.velocity.y -= physics.gravity * h;
    body.velocity.x += windX * 0.35 * h;
    body.velocity.z += windZ * 0.35 * h;
    body.position.addScaledVector(body.velocity, h);
    rotateBody(body.quaternion, scratch.f.copy(body.angular).multiplyScalar(h));

    sim.impulses.fill(0);
    if (grab) pin.lerpVectors(grab.from, grab.target, (s + 1) / steps);
    for (let iteration = 0; iteration < ITERATIONS; iteration++) {
      for (let i = 0; i < JOINTS; i++) solveSegment(sim, i, h, physics);
      if (grab) solvePin(body, grab, pin);
    }

    for (let i = 1; i < JOINTS; i++) {
      const v = velocities[i]
        .subVectors(nodes[i], previous[i])
        .divideScalar(h)
        .multiplyScalar(nodeDrag);
      v.multiplyScalar(1 / (1 + physics.nodeAir * v.length() * h));
    }

    body.velocity.subVectors(body.position, body.previous).divideScalar(h);
    const dq = scratch.q.copy(body.previousQuaternion).invert().premultiply(body.quaternion);
    body.angular.set(dq.x, dq.y, dq.z).multiplyScalar((2 / h) * (dq.w < 0 ? -1 : 1));

    const normal = scratch.a.set(0, 0, 1).applyQuaternion(body.quaternion);
    const across = body.velocity.dot(normal);
    const along = scratch.b.copy(body.velocity).addScaledVector(normal, -across);
    along.multiplyScalar(1 / (1 + physics.air * along.length() * h));
    body.velocity
      .copy(along)
      .addScaledVector(normal, across / (1 + physics.broadside * Math.abs(across) * h))
      .multiplyScalar(linearDrag);
    body.angular.multiplyScalar(angularDrag / (1 + physics.spinAir * body.angular.length() * h));

    if (body.velocity.lengthSq() > 3600) body.velocity.setLength(60);
    if (body.angular.lengthSq() > 1600) body.angular.setLength(40);

    nodes[JOINTS].copy(body.hang).applyQuaternion(body.quaternion).add(body.position);
    for (let i = 0; i < JOINTS; i++) sim.lengths[i] = nodes[i].distanceTo(nodes[i + 1]);
  }

  if (grab) grab.from.copy(grab.target);
  let energy = body.velocity.lengthSq() + body.angular.lengthSq() * 0.3;
  for (let i = 1; i < JOINTS; i++) energy += velocities[i].lengthSq() * 0.05;
  sim.calm = energy < 0.06 ? sim.calm + dt : 0;
};

// Precomputed static physics parameters (critically damped fabric strap = 0 vertical bounce + subtle left-right idle sway)
const LANYARD_PHYSICS: Physics = Object.freeze({
  gravity: 40,
  hold: 185,
  stiffness: 40 * 14 * JOINTS,
  spring: 8 * JOINTS,
  bandDamping: 68 * JOINTS,
  linearDrag: 0.28 * Math.pow(16, 0.55),
  angularDrag: 0.55 * Math.pow(12, 0.55),
  air: 0.16,
  broadside: 0.55,
  spinAir: 0.035,
  nodeDrag: 2.8,
  nodeAir: 0.22,
  twist: 30,
  twistDamping: 3.8,
  grip: 40,
  gripDamping: 6.5,
  breeze: 0.45,
});

// ============================================================================
// Public Scene Initializer
// ============================================================================

export function initLanyardScene(options: LanyardOptions): LanyardController | null {
  const {
    canvas,
    container,
    avatarUrl,
    name,
    role,
    headline,
    email,
    location,
    strapText = 'CECEP MAULANA',
    onReady,
    onError,
  } = options;

  ColorManagement.enabled = true;

  const lowPower = (() => {
    try {
      const nav = navigator as Navigator & { deviceMemory?: number };
      return (nav.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory || 8) <= 4;
    } catch {
      return false;
    }
  })();
  const veryLowPower = (() => {
    try {
      const nav = navigator as Navigator & { deviceMemory?: number };
      return (nav.hardwareConcurrency || 8) <= 2 || (nav.deviceMemory || 8) <= 2;
    } catch {
      return false;
    }
  })();

  let renderer: WebGLRenderer;
  try {
    // UI/UX Pro Max: antialias MUST be set at construction time
    renderer = new WebGLRenderer({
      canvas,
      antialias: !veryLowPower,
      alpha: true,
      stencil: false,
      powerPreference: veryLowPower ? 'low-power' : 'default',
    });
  } catch {
    onError?.();
    return null;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;

  // UI/UX Pro Max Accessibility
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    `Kartu identitas lanyard 3D interaktif milik ${name}. Tarik dan ayunkan kartu, atau klik untuk membalik sisi kartu.`
  );
  canvas.style.touchAction = 'pan-y';

  // Maximum anisotropic filtering keeps the card art sharp at oblique 3D angles.
  const anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const scene = new Scene();
  const environment = buildStudioEnvironment(renderer);
  scene.environment = environment.texture;

  const camera = new PerspectiveCamera(FOV, 1, 0.1, 200);
  const keyLight = new DirectionalLight(0xffffff, 1.6);
  keyLight.position.set(-2.5, 4, 6);
  const fillLight = new DirectionalLight(0xffffff, 0.4);
  fillLight.position.set(3, -1, 4);
  scene.add(keyLight, fillLight);

  // Textures (Zero Gradients) — defer front texture draw until portrait + fonts load (single GPU upload)
  const grain = buildGrainTexture();
  const weave = buildWeaveTexture();
  let frontTexture: CanvasTexture | null = null;

  const backTexture = new CanvasTexture(paintBackCard(headline, email, location));
  backTexture.colorSpace = SRGBColorSpace;
  backTexture.anisotropy = anisotropy;

  const strapArt = paintStrapTextureCanvas(strapText);
  const strapTexture = new CanvasTexture(strapArt.canvas);
  strapTexture.colorSpace = SRGBColorSpace;
  strapTexture.anisotropy = anisotropy;
  strapTexture.wrapS = ClampToEdgeWrapping;
  strapTexture.wrapT = RepeatWrapping;
  const tileRatio = strapArt.tileRatio;
  weave.repeat.set(2, 2 * tileRatio);

  // Materials (Glossy finish, clean silver brushed metal, woven Sapphire strap)
  const frontMaterial = new MeshPhysicalMaterial({
    color: new Color(0xffffff),
    normalMap: grain,
    normalScale: new Vector2(0.06, 0.06),
    roughness: 0.4,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  });

  // MeshStandard (tanpa clearcoat) untuk sisi belakang & bezel: shader lebih murah,
  // sementara sisi depan tetap PhysicalMaterial agar kilau kaca tetap terjaga.
  const backMaterial = new MeshStandardMaterial({
    map: backTexture,
    normalMap: grain,
    normalScale: new Vector2(0.06, 0.06),
    roughness: 0.4,
    metalness: 0,
    envMapIntensity: 1.1,
  });

  const edgeMaterial = new MeshStandardMaterial({
    color: new Color(CARD_DARK_BG),
    roughness: 0.34,
    metalness: 0,
    envMapIntensity: 0.9,
  });

  const metalMaterial = new MeshStandardMaterial({
    color: new Color('#d9dce2'),
    metalness: 1,
    roughness: 0.16,
  });

  const bandMaterial = new MeshStandardMaterial({
    map: strapTexture,
    normalMap: weave,
    normalScale: new Vector2(0.55, 0.55),
    roughness: 0.72,
    metalness: 0.04,
    side: DoubleSide,
  });

  // Card Assembly (with real punched slot hole & looped silver ring)
  const layout = createCardLayout();
  const cardGeoms = buildCardGeometry(layout);
  const cardGroup = new Group();

  const bodyMesh = new Mesh(cardGeoms.body, edgeMaterial);
  const frontMesh = new Mesh(cardGeoms.face, frontMaterial);
  const backFaceGeom = cardGeoms.face.clone();
  const backMesh = new Mesh(backFaceGeom, backMaterial);
  frontMesh.position.z = THICKNESS / 2 + BEVEL + 0.0006;
  backMesh.rotation.y = Math.PI;
  backMesh.position.z = -(THICKNESS / 2 + BEVEL + 0.0006);

  const ringGeom = new TorusGeometry(RING_RADIUS, RING_TUBE, 12, 48);
  const ringMesh = new Mesh(ringGeom, metalMaterial);
  ringMesh.rotation.y = Math.PI / 2 - 0.7;
  ringMesh.position.set(0, layout.ringY, 0);

  cardGroup.add(bodyMesh, frontMesh, backMesh, ringMesh);
  scene.add(cardGroup);
  [bodyMesh, frontMesh, backMesh, ringMesh].forEach((mesh) => {
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
  });

  // Curved 4-Column Ribbon Band
  const strapScale = STRAP_BASE_WIDTH * STRAP_WIDTH_MULT;
  const bandGeometry = buildBandGeometry(SAMPLES);
  const bandMesh = new Mesh(bandGeometry, bandMaterial);
  bandMesh.frustumCulled = false;
  bandMesh.updateMatrix();
  bandMesh.matrixAutoUpdate = false;
  scene.add(bandMesh);

  // Brushed Silver Clamp + Eyelet Hardware
  const clampGroup = new Group();
  const clampGeom = buildClampGeometry(strapScale);
  const clampMesh = new Mesh(clampGeom, metalMaterial);
  clampMesh.position.y = EYELET_RADIUS + CLAMP_BODY / 2 - 0.004;
  const eyeletGeom = new TorusGeometry(EYELET_RADIUS, 0.0105, 10, 28);
  const eyeletMesh = new Mesh(eyeletGeom, metalMaterial);
  clampGroup.add(clampMesh, eyeletMesh);
  [clampMesh, eyeletMesh].forEach((mesh) => {
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
  });
  scene.add(clampGroup);

  // Physics State
  const sim = createSimulation();
  const controls: Vector3[] = [];
  const mouth = new Vector3();
  const tuck = new Vector3();
  const curve = new CatmullRomCurve3(controls, false, 'centripetal');
  curve.arcLengthDivisions = 24;
  const view = { width: 1, height: 1 };

  const points = Array.from({ length: SAMPLES }, () => new Vector3());
  const sides = Array.from({ length: SAMPLES }, () => new Vector3());
  const bends = BAND_BEND.map((angle) => [Math.cos(angle), Math.sin(angle)] as [number, number]);
  const work = {
    tangent: new Vector3(),
    toCamera: new Vector3(),
    basis: new Matrix4(),
    up: new Vector3(),
    across: new Vector3(),
    facing: new Vector3(),
    end: new Vector3(),
  };

  let raf = 0;
  let hoverRaf = 0;
  let last = performance.now();
  let time = 0;
  let visible = true;
  let alive = true;
  let placed = false;
  let textureReady = false;
  let hovering = false;
  let press: Press | null = null;
  let canvasRect: DOMRect | null = null;
  let pendingHoverX = 0;
  let pendingHoverY = 0;
  let lastBandUvRepeat = Number.NaN;
  let sleeping = false;
  let baseDpr = 1;
  let qualityScale = lowPower ? 0.82 : 1;
  let lastAppliedDpr = 0;
  let frameEma = 16.7;
  let qualityFrames = 0;
  let qualityCooldown = QUALITY_WARMUP_FRAMES;
  let pendingScaleApply = false;

  // UI/UX Pro Max: Reactive prefers-reduced-motion listener
  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionMq.matches;
  const onMotionChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
    if (reducedMotion) {
      placeHanging(sim, layout, false);
      if (textureReady) render();
    } else if (textureReady) {
      start();
    }
  };
  reducedMotionMq.addEventListener('change', onMotionChange);

  const frameView = () => {
    const aspect = view.width / Math.max(view.height, 1);
    let viewHeight = layout.height / CARD_VIEW_SIZE;
    const minimumWidth = layout.width / 0.72;
    if (viewHeight * aspect < minimumWidth) viewHeight = minimumWidth / aspect;

    camera.aspect = aspect;
    camera.position.set(0, 0, viewHeight / 2 / Math.tan((FOV * Math.PI) / 360));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    const anchorY = viewHeight / 2 + 0.2;
    const cardTop = viewHeight / 2 - viewHeight * mix(0.12, 0.42, STRAP_LENGTH_RATIO);
    const hangTop = cardTop + (layout.hangY - layout.height / 2);
    sim.anchor.set(0, anchorY, 0);
    configureSimulation(sim, layout, Math.max(0.6, anchorY - hangTop));
    sim.nodes[0].copy(sim.anchor);
    sim.previous[0].copy(sim.anchor);
  };

  const updateBand = () => {
    const hang = sim.nodes[JOINTS];
    const reach = EYELET_RADIUS + CLAMP_BODY + 0.05;
    let guide = JOINTS - 1;
    while (guide > 0 && sim.nodes[guide].distanceTo(hang) < reach * 1.1) guide--;

    const axis = work.up.subVectors(sim.nodes[guide], hang);
    if (axis.lengthSq() < 1e-8) axis.set(0, 1, 0).applyQuaternion(sim.body.quaternion);
    axis.normalize();

    mouth.copy(hang).addScaledVector(axis, reach);
    tuck.copy(hang).addScaledVector(axis, EYELET_RADIUS + CLAMP_BODY * 0.35);

    controls.length = 0;
    for (let i = 0; i <= guide; i++) controls.push(sim.nodes[i]);
    controls.push(mouth, tuck);
    curve.updateArcLengths();

    for (let i = 0; i < SAMPLES; i++) curve.getPointAt(i / (SAMPLES - 1), points[i]);
    const length = curve.getLength();
    const held = 1 - mouth.distanceTo(tuck) / Math.max(length, 0.001);

    const position = bandGeometry.getAttribute('position');
    const normal = bandGeometry.getAttribute('normal');
    const uv = bandGeometry.getAttribute('uv');
    const columns = BAND_COLUMNS.length;
    const restLength = sim.rest * JOINTS;
    const repeats = restLength / (strapScale * tileRatio);
    const width = strapScale / Math.pow(Math.max(1, length / Math.max(restLength, 0.001)), 0.35);

    // UV strap hanya berubah saat panjang rest/scale berubah (resize), bukan tiap frame.
    if (repeats !== lastBandUvRepeat) {
      lastBandUvRepeat = repeats;
      for (let i = 0; i < SAMPLES; i++) {
        const v = (1 - i / (SAMPLES - 1)) * repeats;
        for (let c = 0; c < columns; c++) uv.setXY(i * columns + c, BAND_COLUMNS[c], v);
      }
      uv.needsUpdate = true;
    }

    const { tangent, toCamera, across, facing } = work;
    for (let i = 0; i < SAMPLES; i++) {
      tangent.subVectors(points[Math.min(SAMPLES - 1, i + 1)], points[Math.max(0, i - 1)]);
      if (tangent.lengthSq() < 1e-12) tangent.set(0, -1, 0);
      tangent.normalize();
      toCamera.subVectors(camera.position, points[i]).normalize();
      const side = sides[i].crossVectors(toCamera, tangent);
      if (side.lengthSq() < 1e-10) {
        side.copy(i > 0 ? sides[i - 1] : scratch.a.set(1, 0, 0));
      }
      side.normalize();
      if (i > 0 && side.dot(sides[i - 1]) < 0) side.negate();

      const angle = -sim.twist * Math.pow(Math.min(1, i / (SAMPLES - 1) / Math.max(held, 0.05)), 1.3);
      facing.crossVectors(tangent, side);
      across.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(facing, Math.sin(angle));
      facing.crossVectors(tangent, across);

      const p = points[i];
      for (let c = 0; c < columns; c++) {
        const k = i * columns + c;
        const offset = (BAND_COLUMNS[c] - 0.5) * width;
        const [bendCos, bendSin] = bends[c];
        position.setXYZ(k, p.x + across.x * offset, p.y + across.y * offset, p.z + across.z * offset);
        normal.setXYZ(
          k,
          facing.x * bendCos + across.x * bendSin,
          facing.y * bendCos + across.y * bendSin,
          facing.z * bendCos + across.z * bendSin
        );
      }
    }

    work.end.copy(across);
    position.needsUpdate = true;
    normal.needsUpdate = true;

    across.copy(work.end).addScaledVector(axis, -work.end.dot(axis)).normalize();
    facing.crossVectors(across, axis).normalize();
    work.basis.makeBasis(across, axis, facing);
    clampGroup.quaternion.setFromRotationMatrix(work.basis);
    clampGroup.position.copy(hang);
  };

  const render = () => {
    cardGroup.position.copy(sim.body.position);
    cardGroup.quaternion.copy(sim.body.quaternion);
    updateBand();
    renderer.render(scene, camera);
  };

  const applyRenderScale = () => {
    if (view.width <= 1 || view.height <= 1) return;
    const next = Math.max(1, Math.min(baseDpr, baseDpr * qualityScale));
    if (next === lastAppliedDpr) return;
    lastAppliedDpr = next;
    renderer.setPixelRatio(next);
    renderer.setSize(view.width, view.height, false);
  };

  const tuneRenderScale = (frameMs: number) => {
    if (frameMs > 0 && frameMs < 120) {
      frameEma += (frameMs - frameEma) * 0.08;
    }
    if (qualityCooldown > 0) {
      qualityCooldown--;
      return;
    }
    qualityFrames++;
    if (qualityFrames < 30) return;
    qualityFrames = 0;

    if (frameEma > SLOW_FRAME_MS && qualityScale > MIN_QUALITY_SCALE) {
      qualityScale = Math.max(MIN_QUALITY_SCALE, qualityScale - 0.1);
      qualityCooldown = QUALITY_COOLDOWN_FRAMES;
      pendingScaleApply = true;
    } else if (frameEma < FAST_FRAME_MS && qualityScale < 1) {
      qualityScale = Math.min(1, qualityScale + 0.05);
      qualityCooldown = QUALITY_COOLDOWN_FRAMES;
      pendingScaleApply = true;
    }
  };

  const start = () => {
    sim.calm = 0;
    sleeping = false;
    if (raf || !visible || !alive || !textureReady) return;
    if (reducedMotion && !sim.grab) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  const tick = (now: number) => {
    raf = 0;
    if (!alive) return;
    if (pendingScaleApply) {
      pendingScaleApply = false;
      applyRenderScale();
    }

    const elapsedMs = now - last;
    const isIdleSway = !sim.grab && sim.calm > 0.45 && !reducedMotion;
    const dt = Math.min(1 / 24, Math.max(1 / 240, elapsedMs / 1000));
    last = now;
    time += dt;

    stepSimulation(
      sim,
      dt,
      LANYARD_PHYSICS,
      time,
      isIdleSway ? MAX_STEP_IDLE : MAX_STEP_ACTIVE
    );

    const body = sim.body;
    if (!Number.isFinite(body.position.x + body.position.y + body.position.z + body.quaternion.w)) {
      sim.grab = null;
      placeHanging(sim, layout, false);
    }

    render();
    tuneRenderScale(elapsedMs);

    // Setelah benar-benar tenang, hentikan loop total: 0% CPU/GPU idle.
    // Pointer move / drag / flip / resize akan membangunkan loop kembali.
    if (!reducedMotion && !sim.grab && sim.calm > SLEEP_AFTER_CALM) {
      sleeping = true;
      return;
    }

    const shouldContinue = !reducedMotion || Boolean(sim.grab) || sim.calm <= 0.45;
    if (visible && !document.hidden && shouldContinue) {
      raf = requestAnimationFrame(tick);
    }
  };

  // Load actual portrait photo `tiyoy.jpeg` asynchronously + await web fonts, then paint & upload front card ONCE
  const loadFrontPortrait = async () => {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts
    }

    const avatarImg = await new Promise<HTMLImageElement | null>((resolve) => {
      if (!avatarUrl) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = avatarUrl;
    });

    if (!alive) return;

    frontTexture = new CanvasTexture(paintFrontCard(name, role, location, avatarImg));
    frontTexture.colorSpace = SRGBColorSpace;
    frontTexture.anisotropy = anisotropy;
    frontMaterial.map = frontTexture;
    frontMaterial.needsUpdate = true;
    textureReady = true;

    render();
    onReady?.();
    start();
  };

  // Raycasting, Drag & Click-to-Flip (cached rect + rAF-throttled hover raycast on lightweight face meshes)
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const faceTargets = [frontMesh, backMesh];
  const fullTargets = [frontMesh, backMesh, bodyMesh];

  const getCanvasRect = () => {
    if (!canvasRect) {
      canvasRect = canvas.getBoundingClientRect();
    }
    return canvasRect;
  };

  const toPointer = (clientX: number, clientY: number) => {
    const rect = getCanvasRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    pointer.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(pointer, camera);
    return true;
  };

  const pickCard = (includeBodyEdge: boolean) => {
    cardGroup.updateMatrixWorld();
    const hits = raycaster.intersectObjects(includeBodyEdge ? fullTargets : faceTargets, false);
    return hits[0] || null;
  };

  const setCursor = (value: string) => {
    if (canvas.style.cursor !== value) canvas.style.cursor = value;
  };

  const flipCard = (hitPoint?: Vector3) => {
    const body = sim.body;
    const up = scratch.a.set(0, 1, 0).applyQuaternion(body.quaternion);
    let direction = sim.turn > 0 ? -1 : 1;
    if (sim.turn === 0 && hitPoint) {
      const away = scratch.c.subVectors(hitPoint, camera.position).normalize();
      direction = scratch.b.subVectors(hitPoint, body.position).cross(away).dot(up) < 0 ? -1 : 1;
    }
    sim.turn = sim.turn === 0 ? Math.PI * direction : 0;
    if (reducedMotion) {
      body.quaternion.setFromAxisAngle(new Vector3(0, 1, 0), sim.turn);
      sim.twist = sim.turn;
      sim.twistRaw = sim.turn;
      if (textureReady) render();
    } else {
      body.angular.addScaledVector(up, FLIP_SPIN * direction);
      start();
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button > 0 || !textureReady) return;
    canvasRect = canvas.getBoundingClientRect();
    if (!toPointer(event.clientX, event.clientY)) return;
    const hit = pickCard(true);
    if (!hit) return;

    sim.grab = {
      local: hit.point
        .clone()
        .sub(sim.body.position)
        .applyQuaternion(sim.body.quaternion.clone().invert()),
      rotation: sim.body.quaternion.clone(),
      reach: hit.distance,
      from: hit.point.clone(),
      target: hit.point.clone(),
    };
    press = { x: event.clientX, y: event.clientY, time: performance.now(), point: hit.point.clone() };
    canvas.setPointerCapture?.(event.pointerId);
    setCursor('grabbing');
    event.preventDefault();
    start();
  };

  const runHoverHitTest = () => {
    hoverRaf = 0;
    if (!alive || !visible || !textureReady || sim.grab) return;
    if (!toPointer(pendingHoverX, pendingHoverY)) return;
    hovering = !!pickCard(false);
    setCursor(hovering ? 'grab' : '');
    if (hovering && sleeping) start();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!visible || !textureReady) return;
    if (sim.grab) {
      if (!toPointer(event.clientX, event.clientY)) return;
      if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) {
        press = null;
      }
      raycaster.ray.at(sim.grab.reach, sim.grab.target);
      start();
      return;
    }
    if (event.pointerType === 'touch') return;
    pendingHoverX = event.clientX;
    pendingHoverY = event.clientY;
    if (!hoverRaf) {
      hoverRaf = requestAnimationFrame(runHoverHitTest);
    }
  };

  const onPointerLeave = () => {
    if (hoverRaf) {
      cancelAnimationFrame(hoverRaf);
      hoverRaf = 0;
    }
    if (!sim.grab) {
      hovering = false;
      setCursor('');
    }
  };

  const onPointerUp = (event: PointerEvent) => {
    if (!sim.grab) return;
    sim.grab = null;
    if (press && event.type === 'pointerup' && performance.now() - press.time < 450) {
      flipCard(press.point);
    }
    press = null;
    canvas.releasePointerCapture?.(event.pointerId);
    setCursor(hovering && event.pointerType !== 'touch' ? 'grab' : '');
    start();
  };

  const onTouchStart = (event: TouchEvent) => {
    if (event.touches.length !== 1 || !textureReady) return;
    canvasRect = canvas.getBoundingClientRect();
    if (!toPointer(event.touches[0].clientX, event.touches[0].clientY)) return;
    if (pickCard(true)) event.preventDefault();
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('lostpointercapture', onPointerUp);
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });

  // ResizeObserver (UI/UX Pro Max — DPR capped at 2 desktop / 1.5 mobile for crisp card art)
  const resize = () => {
    const nextW = Math.max(1, container.clientWidth);
    const nextH = Math.max(1, container.clientHeight);
    const nextBaseDpr = Math.min(
      window.devicePixelRatio || 1,
      window.innerWidth < 768 ? MAX_DPR_MOBILE : MAX_DPR_DESKTOP
    );
    canvasRect = null;
    if (
      placed &&
      nextW === view.width &&
      nextH === view.height &&
      nextBaseDpr === baseDpr &&
      lastAppliedDpr > 0
    ) {
      return;
    }
    view.width = nextW;
    view.height = nextH;
    baseDpr = nextBaseDpr;
    qualityScale = lowPower ? 0.82 : 1;
    frameEma = 16.7;
    qualityFrames = 0;
    qualityCooldown = QUALITY_WARMUP_FRAMES;
    lastAppliedDpr = 0;
    applyRenderScale();
    frameView();
    if (!placed) {
      placeHanging(sim, layout, !reducedMotion);
      placed = true;
    }
    if (textureReady) {
      render();
      start();
    }
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  const resumeIfActive = () => {
    if (!visible || document.hidden || !textureReady || raf) return;
    if (reducedMotion && !sim.grab) return;
    sleeping = false;
    sim.calm = 0;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  const intersectionObserver = new IntersectionObserver(
    ([entry]) => {
      visible = entry?.isIntersecting ?? true;
      canvasRect = null;
      if (!visible && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (visible) {
        resumeIfActive();
      }
    },
    { threshold: 0, rootMargin: '160px 0px' }
  );
  intersectionObserver.observe(container);

  // Only invalidate cached hit-test rect on scroll (keep WebGL presenting smoothly on mobile while visible)
  const onWindowScroll = () => {
    canvasRect = null;
  };
  window.addEventListener('scroll', onWindowScroll, { passive: true });

  const onVisibility = () => {
    if (document.hidden && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (!document.hidden) {
      resumeIfActive();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  resize();
  void loadFrontPortrait();

  return {
    flip() {
      flipCard();
    },
    reset() {
      sim.grab = null;
      placeHanging(sim, layout, false);
      if (textureReady) render();
      start();
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      if (hoverRaf) cancelAnimationFrame(hoverRaf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('scroll', onWindowScroll);
      reducedMotionMq.removeEventListener('change', onMotionChange);

      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('lostpointercapture', onPointerUp);
      canvas.removeEventListener('touchstart', onTouchStart);

      // Explicit GPU disposal
      cardGeoms.body.dispose();
      cardGeoms.face.dispose();
      backFaceGeom.dispose();
      ringGeom.dispose();
      bandGeometry.dispose();
      clampGeom.dispose();
      eyeletGeom.dispose();

      frontMaterial.dispose();
      backMaterial.dispose();
      edgeMaterial.dispose();
      metalMaterial.dispose();
      bandMaterial.dispose();

      frontTexture?.dispose();
      backTexture.dispose();
      strapTexture.dispose();
      grain.dispose();
      weave.dispose();
      environment.dispose();
      renderer.dispose();
    },
  };
}
