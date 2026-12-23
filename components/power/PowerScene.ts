import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { circuit, type Point } from "@/lib/graph/circuit";
import { fitCamera } from "@/lib/graph/layout";
import { createPace } from "@/lib/graph/pace";
import type { Power } from "@/lib/graph/power";
import type { Graph } from "@/lib/graph/types";
import { POWER_LABEL } from "./labels";

const BACKGROUND = "#0d2a36";
const STEP = 430; // ms for the current to run from one topic to the next
const CUT_AT = 0.4; // where along its wire a broken topic's break sits

// Values above 1 are brighter than the screen can show, so only they bloom.
const LOOK: Record<Power, { core: THREE.Color; glass: THREE.Color; halo: number }> = {
  lit: { core: new THREE.Color("#ffb53c").multiplyScalar(3.4), glass: new THREE.Color("#ffc661"), halo: 0.62 },
  open: { core: new THREE.Color("#d99a3a").multiplyScalar(0.95), glass: new THREE.Color("#a9894f"), halo: 0.13 },
  cut: { core: new THREE.Color("#2f5160"), glass: new THREE.Color("#5d8393"), halo: 0 },
  broken: { core: new THREE.Color("#ff5a36").multiplyScalar(1.9), glass: new THREE.Color("#ff6b4a"), halo: 0.3 },
};
const CURRENT: Record<Power, number> = { lit: 0.62, open: 0.3, cut: 0, broken: 0 };
const RADIUS = 4.6;
// The page's title sits over the top of the map and the buttons over the bottom: keep topics clear of both (px).
const HEAD = 44;
const FOOT = 58;

type Bulb = {
  id: string;
  group: THREE.Group;
  whole: THREE.Mesh;
  snapped: THREE.Group;
  core: THREE.MeshBasicMaterial;
  glass: THREE.ShaderMaterial;
  halo: THREE.SpriteMaterial;
  hit: THREE.Mesh;
  label: CSS2DObject;
  power: Power;
  size: number;
  flash: number;
};
type Cable = { source: string; target: string; mesh: THREE.Mesh; ink: THREE.ShaderMaterial; flow: number; level: number; starts: number; at: THREE.Vector3 };

const wireVertex = /* glsl */ `
  varying vec2 vUv; varying vec3 vN;
  void main() { vUv = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const wireFragment = /* glsl */ `
  uniform vec3 uHot; uniform vec3 uCold; uniform float uFlow; uniform float uLevel; uniform float uTime; uniform float uLength; uniform float uBroken; uniform float uFront; uniform float uFocus;
  varying vec2 vUv; varying vec3 vN;
  void main() {
    float x = vUv.x;
    if (uBroken > 0.5 && abs(x - ${CUT_AT}) < 3.4 / uLength) discard;
    float shade = 0.55 + 0.45 * max(0.0, dot(normalize(vN), normalize(vec3(0.3, 0.7, 0.65))));
    float on = 1.0 - smoothstep(uFlow - 0.015, uFlow + 0.001, x);
    float p = fract(x * uLength / 34.0 - uTime * 0.42);
    float pulse = smoothstep(0.0, 0.16, p) * (1.0 - smoothstep(0.16, 0.34, p));
    vec3 hot = uHot * mix(0.34, 1.2, uLevel) * mix(0.72, 1.15, uFocus) * (shade + pulse * 2.6 * uFocus);
    vec3 c = mix(uCold * shade, hot, on * step(0.01, uLevel));
    c += uHot * 5.0 * uFront * exp(-abs(x - uFlow) * uLength * 0.35);
    if (uBroken > 0.5) c = mix(vec3(1.5, 0.16, 0.06), uCold * shade, step(${CUT_AT}, x));
    gl_FragColor = vec4(c, 1.0);
  }`;
const glassVertex = /* glsl */ `
  varying vec3 vN; varying vec3 vV;
  void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`;
const glassFragment = /* glsl */ `
  uniform vec3 uColor; varying vec3 vN; varying vec3 vV;
  void main() {
    vec3 n = normalize(vN);
    float rim = pow(1.0 - max(0.0, dot(n, normalize(vV))), 2.2);
    float shine = pow(max(0.0, dot(n, normalize(vec3(-0.45, 0.6, 0.66)))), 48.0);
    gl_FragColor = vec4(uColor * (0.35 + rim) + shine * 0.7, 0.13 + rim * 0.85 + shine * 0.6);
  }`;

/** A small steady depth for each topic, so the board has relief when it is turned. */
function reliefOf(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return (Math.abs(h) % 17) - 8;
}

function roundedPath(pts: THREE.Vector3[]): THREE.CurvePath<THREE.Vector3> {
  const path = new THREE.CurvePath<THREE.Vector3>();
  let from = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const r = Math.min(4, from.distanceTo(pts[i]) / 2, pts[i].distanceTo(pts[i + 1]) / 2);
    const a = pts[i].clone().lerp(from, r / from.distanceTo(pts[i]));
    const b = pts[i].clone().lerp(pts[i + 1], r / pts[i].distanceTo(pts[i + 1]));
    path.add(new THREE.LineCurve3(from, a));
    path.add(new THREE.QuadraticBezierCurve3(a, pts[i], b));
    from = b;
  }
  path.add(new THREE.LineCurve3(from, pts[pts.length - 1]));
  return path;
}

const filament = (pts: [number, number][]) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "catmullrom", 0.2), 40, 0.115, 6);

export type SceneOptions = { reduce: boolean; onSelect: (id: string) => void; onLost: () => void };

/** The concept map as a live circuit. Plain three.js: React only passes it which topics have power. */
export class PowerScene {
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private labels = new CSS2DRenderer();
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 1, 4000);
  private controls: OrbitControls;
  private bulbs = new Map<string, Bulb>();
  private cables: Cable[] = [];
  private sparks: THREE.Points;
  private sparkState: { v: THREE.Vector3; life: number }[] = [];
  private board = new THREE.Group();
  private plan: ReturnType<typeof circuit>;
  private upright: boolean | null = null;
  private raf = 0;
  private seen = true;
  private touched = false;
  private selected: string | null = null;
  private power: Record<string, Power> = {};
  private events: { at: number; run: () => void }[] = [];
  private last = 0;
  private pace = createPace(Math.min(window.devicePixelRatio || 1, 2));
  private tick = 0;
  private nextBurst = 0;
  private home = { target: new THREE.Vector3(), dist: 300 };
  private glide: { t0: number; from: THREE.Vector3; aim: THREE.Vector3; to: THREE.Vector3; look: THREE.Vector3 } | null = null;
  private watch: (ResizeObserver | IntersectionObserver)[] = [];
  private junk: { dispose(): void }[] = [];

  constructor(private host: HTMLElement, private graph: Graph, private opts: SceneOptions) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(this.pace.sharpness);
    this.scene.background = new THREE.Color(BACKGROUND);
    const canvas = this.renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    this.labels.domElement.className = "power-labels";
    host.append(canvas, this.labels.domElement);
    canvas.addEventListener("webglcontextlost", this.lost);

    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.62, 0.55, 1));
    this.composer.addPass(new OutputPass());

    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, enableZoom: false, rotateSpeed: 0.6, minPolarAngle: 0.75, maxPolarAngle: 2.2, minAzimuthAngle: -1.05, maxAzimuthAngle: 1.05 });
    canvas.style.touchAction = "pan-y"; // a sideways drag turns the map; an up-and-down one still scrolls the page
    canvas.addEventListener("pointerdown", this.down);
    canvas.addEventListener("pointerup", this.up);
    canvas.addEventListener("pointermove", this.move);

    this.plan = circuit(graph);
    this.scene.add(this.board);
    const count = 34;
    const g = this.keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3).fill(1e5), 3));
    this.sparks = new THREE.Points(g, this.keep(new THREE.PointsMaterial({ color: new THREE.Color("#ffb36b").multiplyScalar(4), size: 1.5, transparent: true, depthWrite: false })));
    this.sparks.frustumCulled = false;
    this.sparkState = Array.from({ length: count }, () => ({ v: new THREE.Vector3(), life: 0 }));
    this.scene.add(this.sparks);

    const ro = new ResizeObserver(([e]) => this.resize(e.contentRect.width, e.contentRect.height));
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => {
      this.seen = e.isIntersecting;
      if (this.seen) this.play();
    });
    io.observe(host);
    this.watch.push(ro, io);
  }

  private keep<T extends { dispose(): void }>(x: T): T {
    this.junk.push(x);
    return x;
  }
  private lost = (e: Event) => {
    e.preventDefault();
    this.opts.onLost();
  };

  /** Rebuilt only when the frame turns between wide and tall: columns become rows, foundations at the bottom. */
  private build(upright: boolean, w: number, h: number) {
    this.upright = upright;
    for (const b of this.bulbs.values()) b.label.removeFromParent();
    this.board.clear();
    this.bulbs.clear();
    this.cables = [];
    // A tall frame has little width to spare, so spread the rows to use all of it: names need the room.
    const span = (k: "x" | "y") => {
      const v = Object.values(this.plan.at).map((p) => p[k]);
      return Math.max(1, Math.max(...v) - Math.min(...v));
    };
    const wide = THREE.MathUtils.clamp((((w - 116) / Math.max(1, h - 170)) * span("x")) / span("y"), 1.2, 3.2);
    const turn = (p: Point, z: number) => (upright ? new THREE.Vector3(p.y * wide, p.x, z) : new THREE.Vector3(p.x, -p.y, z));
    const relief = new Map(this.graph.nodes.map((n) => [n.id, reliefOf(n.id)]));
    const cold = new THREE.Color("#3d6473");
    const hot = new THREE.Color("#ffb53c");

    for (const w of this.plan.wires) {
      const [z0, z1] = [relief.get(w.source)!, relief.get(w.target)!];
      // Wires stop at the glass, not at the middle of the bulb.
      const ends = w.points.map((p) => ({ ...p }));
      ends[0].x += RADIUS * 0.94;
      ends[ends.length - 1].x -= RADIUS * 0.94;
      const n = ends.length - 1;
      const curve = roundedPath(ends.map((p, i) => turn(p, z0 + ((z1 - z0) * i) / n)));
      const length = curve.getLength();
      const ink = this.keep(new THREE.ShaderMaterial({
        vertexShader: wireVertex,
        fragmentShader: wireFragment,
        uniforms: { uHot: { value: hot }, uCold: { value: cold }, uFlow: { value: 0 }, uLevel: { value: 0 }, uTime: { value: 0 }, uLength: { value: length }, uBroken: { value: 0 }, uFront: { value: 0 }, uFocus: { value: 0 } },
      }));
      const mesh = new THREE.Mesh(this.keep(new THREE.TubeGeometry(curve, Math.max(12, Math.round(length / 1.6)), 0.52, 8)), ink);
      this.board.add(mesh);
      this.cables.push({ source: w.source, target: w.target, mesh, ink, flow: 0, level: 0, starts: 0, at: curve.getPointAt(CUT_AT) });
    }

    const sphere = this.keep(new THREE.SphereGeometry(1, 40, 28));
    const hitBall = this.keep(new THREE.SphereGeometry(2.1, 8, 6));
    const wholeWire = this.keep(filament([[-0.5, -0.5], [-0.3, 0.4], [0, -0.12], [0.3, 0.4], [0.5, -0.5]]));
    const left = this.keep(filament([[-0.56, -0.48], [-0.42, 0.34], [-0.18, 0.02]]));
    const right = this.keep(filament([[0.56, -0.48], [0.44, 0.26], [0.24, 0.46]]));
    const blank = this.keep(new THREE.MeshBasicMaterial({ visible: false }));
    const glow = this.keep(haloTexture());
    // Back to front in reading order, so keyboard focus moves from the foundations up.
    const nodes = [...this.graph.nodes].sort((a, b) => this.plan.at[a.id].x - this.plan.at[b.id].x || this.plan.at[a.id].y - this.plan.at[b.id].y);
    for (const n of nodes) {
      const group = new THREE.Group();
      group.position.copy(turn(this.plan.at[n.id], relief.get(n.id)!));
      const core = this.keep(new THREE.MeshBasicMaterial({ color: LOOK.cut.core.clone() }));
      const glass = this.keep(new THREE.ShaderMaterial({ vertexShader: glassVertex, fragmentShader: glassFragment, uniforms: { uColor: { value: LOOK.cut.glass.clone() } }, transparent: true, depthWrite: false }));
      const halo = this.keep(new THREE.SpriteMaterial({ map: glow, color: "#ffb53c", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      // The far half of the glass is dark, so the filament stands out from the wires behind it.
      const inside = new THREE.Mesh(sphere, this.keep(new THREE.MeshBasicMaterial({ color: "#0f313e", side: THREE.BackSide })));
      inside.scale.setScalar(0.96);
      const whole = new THREE.Mesh(wholeWire, core);
      const snapped = new THREE.Group().add(new THREE.Mesh(left, core), new THREE.Mesh(right, core));
      const glow3 = new THREE.Sprite(halo);
      glow3.scale.setScalar(7.5);
      const hit = new THREE.Mesh(hitBall, blank);
      hit.userData.id = n.id;
      group.add(glow3, inside, whole, snapped, new THREE.Mesh(sphere, glass), hit);

      const el = document.createElement("button");
      el.type = "button";
      el.className = "power-label";
      el.textContent = n.name;
      el.addEventListener("click", () => this.opts.onSelect(n.id));
      const label = new CSS2DObject(el);
      label.center.set(0.5, 0);
      label.position.set(0, -1.35, 0);
      group.add(label);
      this.board.add(group);
      this.bulbs.set(n.id, { id: n.id, group, whole, snapped, core, glass, halo, hit, label, power: "cut", size: RADIUS, flash: 0 });
    }
    this.apply(true);
    this.select(this.selected);
  }

  /** `steps`: when power comes back, how many topics the current passes before it reaches each one. */
  setPower(next: Record<string, Power>, steps: Record<string, number> = {}): void {
    this.power = next;
    if (this.upright === null) return;
    // Anything still on its way from an earlier change lands first.
    this.events.forEach((e) => e.run());
    this.events = [];
    if (this.opts.reduce || !Object.keys(steps).length) return this.apply(this.opts.reduce);
    const now = performance.now() + 260;
    for (const b of this.bulbs.values()) {
      const wait = steps[b.id];
      if (wait === undefined) this.setBulb(b, next[b.id]);
      else this.events.push({ at: now + wait * STEP, run: () => (this.setBulb(b, next[b.id]), (b.flash = 1)) });
    }
    for (const c of this.cables) {
      const wait = steps[c.source];
      if (wait === undefined) this.setCable(c, next[c.source], false);
      else this.events.push({ at: now + wait * STEP, run: () => this.setCable(c, next[c.source], true) });
    }
    this.play();
  }

  private apply(instant: boolean) {
    for (const b of this.bulbs.values()) this.setBulb(b, this.power[b.id] ?? "cut");
    for (const c of this.cables) {
      this.setCable(c, this.power[c.source] ?? "cut", false);
      if (instant) c.ink.uniforms.uLevel.value = c.level;
    }
    if (instant) for (const b of this.bulbs.values()) this.paint(b, 1);
    this.play();
  }

  private setBulb(b: Bulb, p: Power) {
    b.power = p;
    b.whole.visible = p !== "broken";
    b.snapped.visible = p === "broken";
    b.halo.color.set(p === "broken" ? "#ff5a36" : "#ffb53c");
    const el = b.label.element;
    el.dataset.power = p;
    const name = this.graph.nodes.find((n) => n.id === b.id)!.name;
    el.setAttribute("aria-label", `${name}: ${POWER_LABEL[p]}`);
  }

  private setCable(c: Cable, p: Power, run: boolean) {
    c.level = CURRENT[p];
    c.ink.uniforms.uBroken.value = p === "broken" ? 1 : 0;
    if (run) {
      c.flow = 0;
      c.starts = performance.now();
      c.ink.uniforms.uLevel.value = c.level;
    } else {
      c.flow = c.level > 0 ? 1 : 0;
      c.starts = 0;
    }
  }

  select(id: string | null): void {
    this.selected = id;
    for (const b of this.bulbs.values()) {
      b.size = b.id === id ? RADIUS * 1.32 : RADIUS;
      if (b.id === id) b.label.element.setAttribute("aria-pressed", "true");
      else b.label.element.setAttribute("aria-pressed", "false");
    }
    this.play();
  }

  zoom(by: number): void {
    this.touched = true;
    const offset = this.camera.position.clone().sub(this.controls.target);
    const dist = THREE.MathUtils.clamp(offset.length() / by, this.home.dist * 0.3, this.home.dist * 1.25);
    // Zooming in goes towards the chosen topic, not the empty middle of the map.
    const chosen = by > 1 && this.selected ? this.bulbs.get(this.selected)?.group.position : null;
    const look = chosen ? this.controls.target.clone().lerp(chosen, 0.65) : by < 1 ? this.controls.target.clone().lerp(this.home.target, 0.5) : this.controls.target.clone();
    this.moveTo(look.clone().add(offset.setLength(dist)), look);
  }

  reset(): void {
    this.touched = false;
    this.moveTo(this.home.target.clone().add(new THREE.Vector3(0, 0, this.home.dist)), this.home.target);
  }

  private moveTo(to: THREE.Vector3, look: THREE.Vector3) {
    if (this.opts.reduce) {
      this.camera.position.copy(to);
      this.controls.target.copy(look);
    } else this.glide = { t0: performance.now(), from: this.camera.position.clone(), aim: this.controls.target.clone(), to: to.clone(), look: look.clone() };
    this.play();
  }

  private resize(w: number, h: number) {
    if (w < 2 || h < 2) return;
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.labels.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const upright = h > w * 0.95;
    if (upright !== this.upright) this.build(upright, w, h);
    const box = new THREE.Box3().setFromPoints([...this.bulbs.values()].map((b) => b.group.position));
    const size = box.getSize(new THREE.Vector3());
    const mid = box.getCenter(new THREE.Vector3());
    const fit = fitCamera({ spanX: size.x + 14, spanY: size.y + 14, spanZ: size.z, width: w, height: h, label: { w: 84, h: 36 }, fovDeg: this.camera.fov, inset: FOOT + HEAD, margin: 14, maxScale: 6 });
    this.home = { target: new THREE.Vector3(mid.x, mid.y - fit.shiftY + HEAD / fit.scale, 0), dist: fit.dist * 0.95 };
    this.touched = false;
    this.glide = null;
    this.controls.target.copy(this.home.target);
    this.camera.position.copy(this.home.target).add(new THREE.Vector3(0, 0, this.home.dist));
    this.play();
  }

  private press: { x: number; y: number } | null = null;
  private ray = new THREE.Raycaster();
  private pick(e: PointerEvent): string | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    return (this.ray.intersectObjects([...this.bulbs.values()].map((b) => b.hit), false)[0]?.object.userData.id as string) ?? null;
  }
  private down = (e: PointerEvent) => {
    this.press = { x: e.clientX, y: e.clientY };
    this.touched = true;
    this.glide = null;
    this.play();
  };
  private up = (e: PointerEvent) => {
    const p = this.press;
    this.press = null;
    if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) return;
    const id = this.pick(e);
    if (id) this.opts.onSelect(id);
  };
  private move = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && !this.press) this.renderer.domElement.style.cursor = this.pick(e) ? "pointer" : "grab";
  };

  private play() {
    if (this.raf || !this.seen || this.upright === null) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (!this.seen) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    // Labels are HTML, so they stay sharp whatever the map is drawn at.
    if (this.pace.frame(now - this.last)) {
      this.renderer.setPixelRatio(this.pace.sharpness);
      this.composer.setPixelRatio(this.pace.sharpness);
    }
    this.last = now;
    const due = this.events.filter((e) => e.at <= now);
    if (due.length) {
      this.events = this.events.filter((e) => e.at > now);
      due.forEach((e) => e.run());
    }
    const ease = this.opts.reduce ? 1 : 1 - Math.exp(-dt * 7);
    for (const b of this.bulbs.values()) this.paint(b, ease, now);
    for (const c of this.cables) {
      const u = c.ink.uniforms;
      if (c.starts) {
        c.flow = Math.min(1, (now - c.starts) / (STEP * 0.92));
        if (c.flow >= 1) c.starts = 0;
      }
      u.uFlow.value = c.flow >= 1 ? 1.1 : c.flow;
      u.uFront.value = c.starts ? 1 : 0;
      u.uLevel.value += (c.level - u.uLevel.value) * ease;
      // Current is only seen moving where it matters: into the chosen topic, and while power is coming back.
      const focus = c.starts || c.target === this.selected || (this.events.length > 0 && c.flow > 0) ? 1 : 0;
      u.uFocus.value += (focus - u.uFocus.value) * ease;
      u.uTime.value = this.opts.reduce ? 0 : now / 1000;
    }
    if (!this.opts.reduce) this.spark(dt, now);
    if (this.glide) {
      const g = this.glide;
      const k = Math.min(1, (now - g.t0) / 520);
      const s = 1 - Math.pow(1 - k, 3);
      this.camera.position.lerpVectors(g.from, g.to, s);
      this.controls.target.lerpVectors(g.aim, g.look, s);
      if (k >= 1) this.glide = null;
    } else if (!this.touched && !this.opts.reduce) {
      // A slow sway shows the depth until someone takes hold of the map.
      const a = Math.sin(now / 3600) * 0.13;
      this.camera.position.set(this.home.target.x + Math.sin(a) * this.home.dist, this.home.target.y + this.home.dist * 0.07, this.home.target.z + Math.cos(a) * this.home.dist);
    }
    this.controls.update(dt);
    this.composer.render(dt);
    this.labels.render(this.scene, this.camera);
    if (this.tick++ % 8 === 0) this.declutter();
    // Under reduced motion nothing moves by itself, so stop once the picture is settled.
    if (!this.opts.reduce || this.press || this.tick < 12) this.raf = requestAnimationFrame(this.frame);
  };

  private paint(b: Bulb, ease: number, now = 0) {
    const look = LOOK[b.power];
    const calm = this.opts.reduce;
    // A failing bulb flickers a little; everything else is steady.
    const flicker = b.power === "broken" && !calm ? 0.72 + 0.28 * Math.sin(now / 47) * Math.sin(now / 131) : 1;
    b.flash *= 1 - ease * 0.45;
    b.core.color.lerp(look.core.clone().multiplyScalar(flicker * (1 + b.flash * 2.2)), ease);
    (b.glass.uniforms.uColor.value as THREE.Color).lerp(look.glass, ease);
    b.halo.opacity += (Math.min(1, look.halo * flicker + b.flash * 0.7) - b.halo.opacity) * ease;
    const s = b.group.scale.x + (b.size * (1 + b.flash * 0.16) - b.group.scale.x) * ease;
    b.group.scale.setScalar(s);
  }

  private spark(dt: number, now: number) {
    const breaks = this.cables.filter((c) => c.ink.uniforms.uBroken.value > 0.5);
    const pos = this.sparks.geometry.attributes.position as THREE.BufferAttribute;
    if (breaks.length && now > this.nextBurst) {
      this.nextBurst = now + 700 + Math.random() * 1300;
      const from = breaks[Math.floor(Math.random() * breaks.length)].at;
      for (let i = 0, n = 9 + Math.floor(Math.random() * 8); i < n; i++) {
        const k = this.sparkState.findIndex((s) => s.life <= 0);
        if (k < 0) break;
        this.sparkState[k] = { v: new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.3).multiplyScalar(36), life: 0.35 + Math.random() * 0.4 };
        pos.setXYZ(k, from.x, from.y, from.z);
      }
    }
    this.sparkState.forEach((s, i) => {
      if (s.life <= 0) return;
      s.life -= dt;
      s.v.y -= 62 * dt;
      if (s.life <= 0) pos.setXYZ(i, 1e5, 1e5, 1e5);
      else pos.setXYZ(i, pos.getX(i) + s.v.x * dt, pos.getY(i) + s.v.y * dt, pos.getZ(i) + s.v.z * dt);
    });
    pos.needsUpdate = true;
  }

  /** Where two names would overlap, the less important one steps aside until there's room. */
  private declutter() {
    const host = this.host.getBoundingClientRect();
    const rank: Record<Power, number> = { broken: 0, lit: 2, cut: 3, open: 4 };
    const items = [...this.bulbs.values()]
      .map((b) => ({ b, el: b.label.element, key: b.id === this.selected ? -1 : rank[b.power] }))
      .sort((a, b) => a.key - b.key);
    const boxes = items.map(({ el }) => el.getBoundingClientRect());
    const placed: DOMRect[] = [];
    items.forEach(({ el }, i) => {
      const r = boxes[i];
      if (!r.width) return;
      const pad = el.dataset.away ? 3 : -1;
      const clash = placed.some((p) => r.left - pad < p.right && r.right + pad > p.left && r.top - pad < p.bottom && r.bottom + pad > p.top);
      const outside = r.left < host.left - 2 || r.right > host.right + 2 || r.bottom > host.bottom + 2;
      if (clash || outside) el.dataset.away = "1";
      else {
        delete el.dataset.away;
        placed.push(r);
      }
    });
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.watch.forEach((w) => w.disconnect());
    const canvas = this.renderer.domElement;
    canvas.removeEventListener("webglcontextlost", this.lost);
    canvas.removeEventListener("pointerdown", this.down);
    canvas.removeEventListener("pointerup", this.up);
    canvas.removeEventListener("pointermove", this.move);
    this.controls.dispose();
    this.junk.forEach((j) => j.dispose());
    this.composer.passes.forEach((p) => p.dispose());
    this.composer.dispose();
    this.renderer.dispose();
    canvas.remove();
    this.labels.domElement.remove();
  }
}

function haloTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 10, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,.8)");
  g.addColorStop(0.35, "rgba(255,255,255,.26)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
