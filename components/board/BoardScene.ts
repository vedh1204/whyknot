import * as THREE from "three";
import { boardHeight, pinboard, type Point } from "@/lib/graph/pinboard";
import type { CardState } from "@/lib/graph/power";
import { Rope, mend } from "@/lib/graph/rope";
import type { Graph } from "@/lib/graph/types";
import type { StateWords } from "./labels";
import { LOOK } from "./looks";
import { BLEED, seeded, sheet, tape, yarn, type Part } from "./paper";

const STEP = 230; // ms between one topic changing and the next one below it
const TAUT = 1.012;
const SLACK = 1.075;
const PIN_FROM_TOP = 9;
const THICK = 2.1; // the yarn's radius
const PAD = { x: 26, top: 34, bottom: 44 };
const FOV = 26;
const PHONE = 480;

type Spring = { x: number; v: number; to: number };
type Card = {
  id: string;
  home: Point; // the pin, in scene units
  side: number;
  tilt: number;
  group: THREE.Group;
  spin: THREE.Group;
  halves: Record<Part, THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>>;
  strips: THREE.Mesh[];
  button: HTMLButtonElement;
  state: CardState;
  shown: CardState | null;
  torn: boolean; // has been ripped at some point, so it shows as two halves
  swing: Spring;
  lift: Spring;
  rip: Spring;
  tape: Spring;
  turn: number; // 0 to 1 while the card flips over
};
type String3 = {
  source: string;
  target: string;
  ropes: Rope[];
  tubes: Tube[];
  knot: THREE.Mesh;
  mended: boolean;
  ink: THREE.MeshLambertMaterial;
  limp: Spring;
  mark: Spring; // on the path back
};

export type SceneOptions = { words: StateWords; reduce: boolean; font: string; room: number | null; onSelect: (id: string) => void; onLost: () => void };

const spring = (x: number): Spring => ({ x, v: 0, to: x });
function pull(s: Spring, dt: number, stiff: number, drag: number): boolean {
  s.v += (-stiff * (s.x - s.to) - drag * s.v) * dt;
  s.x += s.v * dt;
  if (Math.abs(s.x - s.to) < 0.0006 && Math.abs(s.v) < 0.006) {
    s.x = s.to;
    s.v = 0;
    return false;
  }
  return true;
}

/** The concept map as cards pinned to a wall. Plain three.js: React only passes it each topic's state. One unit is one pixel. */
export class BoardScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 10, 9000);
  private sun = new THREE.DirectionalLight("#fff6e6", 2.15);
  private wall: THREE.Mesh;
  private keys = document.createElement("div"); // real buttons over the cards, for keyboards and screen readers
  private cards = new Map<string, Card>();
  private strings: String3[] = [];
  private pictures = new Map<string, THREE.Texture>();
  private built: { dispose(): void }[] = [];
  private kept: { dispose(): void }[] = [];
  private size = { w: 0, h: 0 };
  private card = { w: 0, h: 0 };
  private sharp = Math.min(window.devicePixelRatio || 1, 2);
  private power: Record<string, CardState> = {};
  private selected: string | null = null;
  private events: { at: number; run: () => void }[] = [];
  private limp = new THREE.Color(LOOK.limp);
  private marked = new THREE.Color(LOOK.mark);
  private path = new Set<string>();
  private yaw = spring(0);
  private pitch = spring(0);
  private raf = 0;
  private last = 0;
  private owed = 0;
  private seen = true;
  private press: { x: number; y: number; at: number; moved: boolean } | null = null;
  private brush: { x: number; id: string | null } | null = null;
  private ray = new THREE.Raycaster();
  private watch: (ResizeObserver | IntersectionObserver)[] = [];

  constructor(private host: HTMLElement, private graph: Graph, private opts: SceneOptions) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(this.sharp);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const canvas = this.renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.touchAction = "pan-y"; // a sideways drag turns the board; an up-and-down one still scrolls the page
    this.keys.className = "board-keys";
    host.append(canvas, this.keys);

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 7;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 1.2;
    // Only the shadow is drawn: the wall itself is the page.
    this.wall = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(1, 1)), this.keep(new THREE.ShadowMaterial({ color: LOOK.shadow, opacity: 0.42 })));
    this.wall.receiveShadow = true;
    this.scene.add(this.wall, this.sun, this.sun.target, new THREE.HemisphereLight("#ffffff", "#efe6dc", 1.42));

    canvas.addEventListener("webglcontextlost", this.lost);
    canvas.addEventListener("pointerdown", this.down);
    window.addEventListener("pointermove", this.move, { passive: true });
    window.addEventListener("pointerup", this.up);
    window.addEventListener("pointercancel", this.up);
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
    this.kept.push(x);
    return x;
  }
  private make<T extends { dispose(): void }>(x: T): T {
    this.built.push(x);
    return x;
  }
  private lost = (e: Event) => {
    e.preventDefault();
    this.opts.onLost();
  };

  /** The biggest cards that fit. When even small ones don't, or on a phone, the board gets taller and the page scrolls. */
  private plan(w: number, h: number) {
    const across = w - PAD.x * 2;
    const phone = w < PHONE;
    const card = { w: phone ? Math.min(150, (across * 0.93) / 3) : 178, h: 0 };
    const size = () => (card.h = card.w * (phone ? 0.8 : 0.67));
    size();
    if (!phone)
      while (card.w > 106 && boardHeight(this.graph, across, card) > h - PAD.top - PAD.bottom) {
        card.w -= 4;
        size();
      }
    return { card, ...pinboard(this.graph, across, card) };
  }

  /** How tall the board should be when its topics fit. Without one it fills whatever holds it. */
  setRoom(height: number | null): void {
    this.opts.room = height;
    const r = this.host.getBoundingClientRect();
    this.resize(r.width, r.height);
  }

  private resize(w: number, h: number) {
    if (w < 2 || h < 2) return;
    const board = this.plan(w, this.opts.room ?? h);
    const need = Math.ceil(board.height + PAD.top + PAD.bottom);
    const tall = w < PHONE ? need : Math.max(need, this.opts.room ?? h);
    if (Math.abs(tall - h) > 1) {
      this.host.style.height = `${tall}px`; // comes back through the observer
      return;
    }
    this.size = { w, h };
    this.card = board.card;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const reach = Math.max(w, h);
    this.wall.scale.set(w * 3, h * 3, 1);
    this.sun.position.set(-reach * 0.34, reach * 0.62, reach * 1.05);
    const lens = this.sun.shadow.camera;
    Object.assign(lens, { left: -reach * 0.62, right: reach * 0.62, top: reach * 0.62, bottom: -reach * 0.62, near: 10, far: reach * 3 });
    lens.updateProjectionMatrix();
    this.build(board.at, board.height);
  }

  private build(at: Record<string, Point>, height: number) {
    this.clear();
    const { w, h } = this.card;
    const drop = PAD.top + Math.max(0, (this.size.h - PAD.top - PAD.bottom - height) / 2);
    const face = this.make(bent(w + BLEED * 2, h + BLEED * 2, h * 0.085));
    const strip = this.make(new THREE.PlaneGeometry(w * 0.38, w * 0.125));
    const stick = this.make(new THREE.MeshLambertMaterial({ map: this.picture("tape", () => tape(3, LOOK.tape)), transparent: true, depthWrite: false }));
    const head = this.make(new THREE.SphereGeometry(5.6, 24, 16));
    const neck = this.make(new THREE.CylinderGeometry(1.1, 1.1, 14, 8).rotateX(Math.PI / 2));
    const plastic = this.make(new THREE.MeshStandardMaterial({ color: LOOK.pin, roughness: 0.42 }));

    const order = [...this.graph.nodes].sort((a, b) => at[a.id].y - at[b.id].y || at[a.id].x - at[b.id].x);
    order.forEach((n, i) => {
      const rnd = seeded(`${n.id}*`);
      const centre = { x: at[n.id].x + PAD.x - this.size.w / 2, y: this.size.h / 2 - drop - at[n.id].y };
      // A torn card's loose half slips away from its pin, so near an edge the pin goes on the outer half and nothing slips off the board.
      const toss = rnd() > 0.5 ? 1 : -1;
      const side = this.size.w / 2 - Math.abs(centre.x) < w * 0.75 ? Math.sign(centre.x) : toss;
      const off = side * w * (0.12 + rnd() * 0.08);
      const home = { x: centre.x + off, y: centre.y + h / 2 - PIN_FROM_TOP };
      const group = new THREE.Group();
      const spin = new THREE.Group();
      group.position.set(home.x, home.y, 6 + i * 0.12);
      const half = () => {
        const m = new THREE.Mesh(face, this.make(new THREE.MeshLambertMaterial({ alphaTest: 0.5, alphaToCoverage: true, premultipliedAlpha: true, side: THREE.DoubleSide })));
        m.position.set(-off, -(h / 2 - PIN_FROM_TOP), 0);
        m.castShadow = m.receiveShadow = true;
        m.userData.id = n.id;
        spin.add(m);
        return m;
      };
      const halves = { whole: half(), left: half(), right: half() };
      const strips = [0.3, 0.68].map((down, k) => {
        const m = new THREE.Mesh(strip, stick);
        m.position.set(-off + w * (0.03 - 0.04 * k), PIN_FROM_TOP - h * down, 1.4 + h * 0.085 * down * down + k * 0.3);
        m.rotation.z = k ? 0.13 : -0.1;
        m.renderOrder = 2;
        spin.add(m);
        return m;
      });
      group.add(spin);
      this.scene.add(group);
      const pin = new THREE.Group().add(new THREE.Mesh(head, plastic), new THREE.Mesh(neck, plastic));
      pin.children[0].position.z = 19;
      pin.children[1].position.z = 11;
      pin.children.forEach((c) => (c.castShadow = true));
      pin.position.set(home.x, home.y, 0);
      this.scene.add(pin);

      const button = document.createElement("button");
      button.type = "button";
      button.addEventListener("click", () => this.opts.onSelect(n.id));
      button.addEventListener("focus", () => this.play());
      this.keys.append(button);
      const tilt = (rnd() - 0.5) * 0.085;
      this.cards.set(n.id, { id: n.id, home, side, tilt, group, spin, halves, strips, button, state: "open", shown: null, torn: false, swing: spring(tilt), lift: spring(0), rip: spring(0), tape: spring(0), turn: 1 });
    });

    const twist = this.picture("yarn", () => yarn(LOOK.string, LOOK.strand));
    const knotShape = this.make(new THREE.TorusKnotGeometry(4.2, 2, 48, 8, 2, 3));
    for (const l of this.graph.links) {
      const [a, b] = [this.cards.get(l.source), this.cards.get(l.target)];
      if (!a || !b) continue;
      const ink = this.make(new THREE.MeshLambertMaterial({ map: twist }));
      const tubes = [new Tube(ink), new Tube(ink)];
      tubes.forEach((t) => (this.make(t.geometry), this.scene.add(t.mesh)));
      const knot = new THREE.Mesh(knotShape, ink);
      knot.castShadow = true;
      this.scene.add(knot);
      this.strings.push({ source: l.source, target: l.target, ropes: [new Rope(a.home, b.home, gapOf(a, b) * TAUT)], tubes, knot, mended: false, ink, limp: spring(0), mark: spring(0) });
    }
    // A rebuilt board (a resized window) shows where things stand, without replaying how they got there.
    this.events = [];
    this.apply(true);
    this.select(this.selected);
    this.trace([...this.path], true);
  }

  private picture(key: string, paint: () => THREE.Texture): THREE.Texture {
    let t = this.pictures.get(key);
    if (!t) this.pictures.set(key, (t = paint()));
    return t;
  }

  /** `steps`: when the change spreads, how many topics it passes before it reaches each one. */
  setPower(next: Record<string, CardState>, steps: Record<string, number> = {}, delay = 0): void {
    this.power = next;
    if (!this.cards.size) return;
    // Anything still on its way from an earlier change lands first.
    this.events.forEach((e) => e.run());
    this.events = [];
    // The words are right straight away. The cards may turn later, or not until the board is on screen.
    for (const c of this.cards.values()) this.name(c, next[c.id] ?? "open");
    if (this.opts.reduce || !Object.keys(steps).length) return this.apply(this.opts.reduce);
    const start = performance.now() + delay;
    for (const c of this.cards.values()) {
      const go = () => this.setCard(c, next[c.id] ?? "open");
      if (steps[c.id] === undefined) go();
      else this.events.push({ at: start + steps[c.id] * STEP, run: go });
    }
    for (const s of this.strings) {
      const go = () => this.setString(s, next[s.source] ?? "open");
      if (steps[s.source] === undefined) go();
      else this.events.push({ at: start + steps[s.source] * STEP + 110, run: go });
    }
    this.play();
  }

  private apply(instant: boolean) {
    for (const c of this.cards.values()) this.setCard(c, this.power[c.id] ?? "open", instant);
    for (const s of this.strings) this.setString(s, this.power[s.source] ?? "open", instant);
    this.play();
  }

  /** What a screen reader hears for a card. */
  private name(c: Card, state: CardState) {
    c.button.textContent = `${this.graph.nodes.find((n) => n.id === c.id)!.name}: ${this.opts.words[state]}`;
  }

  private setCard(c: Card, state: CardState, instant = false) {
    this.name(c, state);
    const changed = c.state !== state || c.shown === null;
    if (state === "broken") c.torn = true;
    c.state = state;
    c.swing.to = state === "cut" ? c.side * (0.2 + Math.abs(c.tilt) * 1.6) : c.tilt;
    c.rip.to = state === "broken" ? 1 : 0;
    c.tape.to = c.torn && state !== "broken" ? 1 : 0;
    if (instant) for (const s of [c.swing, c.rip, c.tape]) Object.assign(s, { x: s.to, v: 0 });
    if (!changed) return;
    // A rip shows at once. Any other change turns the card over.
    if (instant || state === "broken" || c.shown === null) {
      c.turn = 1;
      this.dress(c);
      if (state === "broken" && !instant) c.swing.v += 3;
    } else c.turn = 0;
  }

  private dress(c: Card) {
    c.shown = c.state;
    const n = this.graph.nodes.find((x) => x.id === c.id)!;
    for (const part of ["whole", "left", "right"] as const) {
      const m = c.halves[part];
      m.visible = (part === "whole") !== c.torn;
      if (!m.visible) continue;
      const { w, h } = this.card;
      const map = this.picture(`${c.id}/${c.state}/${part}/${Math.round(w)}`, () => sheet({ id: c.id, name: n.name, w, h, font: this.opts.font, paper: LOOK.paper[c.state], loose: !n.fromNotes }, c.state, part, this.sharp * 1.5));
      if (m.material.map !== map) {
        const first = !m.material.map;
        m.material.map = map;
        if (first) m.material.needsUpdate = true;
      }
    }
  }

  private setString(s: String3, from: CardState, instant = false) {
    const [a, b] = [this.cards.get(s.source)!, this.cards.get(s.target)!];
    const whole = gapOf(a, b);
    s.limp.to = from === "cut" || from === "broken" ? 1 : 0;
    if (instant) s.limp.x = s.limp.to;
    if (from === "broken" && s.ropes.length === 1) {
      const at = s.ropes[0].points;
      const first = new Rope(a.home, null, this.card.h * 1.42, at[7]);
      const second = new Rope(b.home, null, Math.min(whole * 0.36, this.card.h * 0.5), at[8]);
      if (!instant) {
        first.push(9 * a.side);
        second.push(-9 * b.side);
      }
      s.ropes = [first, second];
      s.mended = false;
    } else if (from !== "broken" && s.ropes.length === 2) {
      s.ropes = [instant ? new Rope(a.home, b.home, whole * TAUT) : mend(s.ropes[0], s.ropes[1], whole * TAUT)];
      s.mended = true;
    }
    if (s.ropes.length === 1) {
      s.ropes[0].length = whole * (from === "cut" ? SLACK : TAUT);
      s.ropes[0].wake();
    }
    if (instant) for (const r of s.ropes) for (let i = 0; i < 700 && !r.still; i++) r.step(1 / 60);
  }

  select(id: string | null): void {
    this.selected = id;
    for (const c of this.cards.values()) {
      c.lift.to = c.id === id ? 1 : 0;
      if (this.opts.reduce) c.lift.x = c.lift.to;
      c.button.setAttribute("aria-pressed", String(c.id === id));
    }
    this.play();
  }

  /** Colours the string between the topics on a path. */
  trace(ids: string[], instant = false): void {
    this.path = new Set(ids);
    for (const s of this.strings) {
      s.mark.to = this.path.has(s.source) && this.path.has(s.target) ? 1 : 0;
      if (instant) s.mark.x = s.mark.to;
    }
    this.play();
  }

  /** A knock on one card, to show where something just happened. */
  knock(id: string): void {
    const c = this.cards.get(id);
    if (!c || this.opts.reduce) return;
    c.swing.v += c.side * 2.6;
    this.play();
  }

  private pick(e: PointerEvent): string | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    const seen = [...this.cards.values()].flatMap((c) => (c.torn ? [c.halves.left, c.halves.right] : [c.halves.whole]));
    return (this.ray.intersectObjects(seen, false)[0]?.object.userData.id as string) ?? null;
  }
  private down = (e: PointerEvent) => {
    this.press = { x: e.clientX, y: e.clientY, at: this.yaw.to, moved: false };
  };
  private up = (e: PointerEvent) => {
    const p = this.press;
    this.press = null;
    if (!p) return;
    this.yaw.to = this.pitch.to = 0; // let go and the board swings back to face you
    this.play();
    if (p.moved || e.type === "pointercancel") return;
    const id = this.pick(e);
    if (id) this.opts.onSelect(id);
  };
  private move = (e: PointerEvent) => {
    if (this.press) {
      const [dx, dy] = [e.clientX - this.press.x, e.clientY - this.press.y];
      if (Math.hypot(dx, dy) > 6) this.press.moved = true;
      // The further it turns, the harder it resists.
      this.yaw.to = -0.62 * Math.tanh(dx / 330);
      if (e.pointerType === "mouse") this.pitch.to = 0.34 * Math.tanh(dy / 330);
      if (this.opts.reduce) [this.yaw.x, this.pitch.x] = [this.yaw.to, this.pitch.to];
      return this.play();
    }
    if (e.pointerType !== "mouse" || !this.seen) return;
    const r = this.host.getBoundingClientRect();
    const over = e.target === this.renderer.domElement;
    if (!this.opts.reduce) {
      // Leaning with the pointer is what shows the paper stands off the wall.
      const near = THREE.MathUtils.clamp((e.clientX - r.left) / r.width, -0.6, 1);
      this.yaw.to = (near - 0.5) * 0.15;
      this.pitch.to = -(THREE.MathUtils.clamp((e.clientY - r.top) / r.height, 0, 1) - 0.5) * 0.09;
      this.play();
    }
    const id = over ? this.pick(e) : null;
    this.renderer.domElement.style.cursor = id ? "pointer" : "grab";
    // Brush past a card and it swings on its pin; the string it hangs from moves too.
    if (id && !this.opts.reduce && this.brush?.id !== id) {
      const speed = THREE.MathUtils.clamp(e.clientX - (this.brush?.x ?? e.clientX), -26, 26);
      const c = this.cards.get(id)!;
      c.swing.v += speed * 0.055 || c.side * 0.35;
      this.strings.filter((s) => s.target === id || s.source === id).forEach((s) => s.ropes.forEach((rope) => rope.push(speed * 0.07)));
    }
    this.brush = { x: e.clientX, id };
  };

  private play() {
    if (this.raf || !this.seen || !this.cards.size) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (!this.seen) return;
    const dt = Math.min(0.04, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    const due = this.events.filter((e) => e.at <= now);
    if (due.length) {
      this.events = this.events.filter((e) => e.at > now);
      due.forEach((e) => e.run());
    }
    let busy = this.events.length > 0 || this.press !== null;
    const move = (s: Spring, stiff: number, drag: number) => {
      if (this.opts.reduce) Object.assign(s, { x: s.to, v: 0 });
      else if (pull(s, dt, stiff, drag)) busy = true;
    };

    move(this.yaw, 70, 15);
    move(this.pitch, 70, 15);
    for (const c of this.cards.values()) {
      move(c.swing, 95, 5.2);
      move(c.lift, 210, 21);
      move(c.rip, 120, 11);
      if (c.rip.x < 0.25 || c.tape.to === 0) move(c.tape, 260, 24);
      if (c.turn < 1) {
        busy = true;
        const was = c.turn;
        c.turn = Math.min(1, c.turn + dt / 0.42);
        if (was < 0.5 && c.turn >= 0.5) this.dress(c);
      }
      this.pose(c);
    }
    // String moves in even steps whatever the screen's refresh rate, or it would behave differently on each one.
    this.owed = Math.min(this.owed + dt, 0.05);
    const steps = Math.floor(this.owed * 120);
    this.owed -= steps / 120;
    for (const s of this.strings) {
      move(s.limp, 60, 14);
      move(s.mark, 60, 14);
      s.ink.color.set("#ffffff").lerp(this.limp, s.limp.x).lerp(this.marked, s.mark.x);
      for (const r of s.ropes) {
        if (r.still) continue;
        busy = true;
        for (let i = 0; i < steps; i++) r.step(1 / 120);
      }
      const front = 15 + this.cards.get(s.target)!.lift.x * 22 + this.card.h * 0.03;
      const tail = s.ropes.length === 1;
      s.tubes[0].follow(s.ropes[0].points, (t) => (tail ? 2.2 + 11 * THREE.MathUtils.smoothstep(t, 0.93, 1) : 2.2 + 8 * t));
      s.tubes[1].mesh.visible = !tail;
      if (!tail) s.tubes[1].follow(s.ropes[1].points, () => front);
      s.knot.visible = tail && s.mended;
      const mid = s.ropes[0].points[9];
      s.knot.position.set(mid.x, mid.y, 5);
    }
    this.look();
    this.renderer.render(this.scene, this.camera);
    this.place();
    if (busy) this.raf = requestAnimationFrame(this.frame);
  };

  private pose(c: Card) {
    const { w } = this.card;
    c.group.rotation.z = c.swing.x;
    c.group.position.z = 6 + c.lift.x * 22 + (c.turn < 1 ? Math.sin(c.turn * Math.PI) * w * 0.4 : 0);
    c.group.scale.setScalar(1 + c.lift.x * 0.09);
    // Over to one side, then in again from the other, so the words are never back to front.
    c.spin.rotation.y = c.turn < 0.5 ? c.turn * Math.PI * c.side : (c.turn - 1) * Math.PI * c.side;
    if (!c.torn) {
      c.strips.forEach((m) => (m.visible = false));
      return;
    }
    const base = c.halves.whole.position;
    const { left, right } = c.halves;
    // The half with the pin through it stays up; the other one slips.
    const [stays, slips] = c.side < 0 ? [left, right] : [right, left];
    stays.position.set(base.x + c.side * 2.5 * c.rip.x, base.y, 0);
    stays.rotation.z = -c.side * 0.035 * c.rip.x;
    slips.position.set(base.x - c.side * w * 0.1 * c.rip.x, base.y - w * 0.085 * c.rip.x, 0.6 + 3 * c.rip.x);
    slips.rotation.z = c.side * 0.09 * c.rip.x;
    // The right half carries the pale core, which tucks under the left one when the card is taped shut.
    right.position.z = left.position.z - 1;
    c.strips.forEach((m, k) => {
      const on = THREE.MathUtils.clamp(c.tape.x * 1.5 - k * 0.5, 0, 1.2);
      m.visible = on > 0.02;
      m.scale.setScalar(1 + (1 - Math.min(1, on)) * 0.7);
    });
  }

  private look() {
    const dist = this.size.h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const [y, p] = [this.yaw.x, this.pitch.x];
    this.camera.position.set(Math.sin(y) * Math.cos(p) * dist, Math.sin(p) * dist, Math.cos(y) * Math.cos(p) * dist);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateMatrixWorld();
  }

  /** Keeps each card's real button exactly over the card. */
  private place() {
    const v = new THREE.Vector3();
    for (const c of this.cards.values()) {
      c.group.updateWorldMatrix(true, true);
      c.halves.whole.getWorldPosition(v).project(this.camera);
      const [x, y] = [((v.x + 1) / 2) * this.size.w, ((1 - v.y) / 2) * this.size.h];
      c.button.style.cssText = `width:${this.card.w}px;height:${this.card.h}px;transform:translate(${x - this.card.w / 2}px,${y - this.card.h / 2}px) rotate(${-c.swing.x}rad) scale(${1 + c.lift.x * 0.12})`;
    }
  }

  private clear() {
    this.scene.children.filter((o) => ![this.wall, this.sun, this.sun.target].includes(o as never) && !(o instanceof THREE.Light)).forEach((o) => o.removeFromParent());
    this.built.forEach((b) => b.dispose());
    this.pictures.forEach((t) => t.dispose());
    this.built = [];
    this.pictures.clear();
    this.cards.clear();
    this.strings = [];
    this.keys.replaceChildren();
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.watch.forEach((w) => w.disconnect());
    const canvas = this.renderer.domElement;
    canvas.removeEventListener("webglcontextlost", this.lost);
    canvas.removeEventListener("pointerdown", this.down);
    window.removeEventListener("pointermove", this.move);
    window.removeEventListener("pointerup", this.up);
    window.removeEventListener("pointercancel", this.up);
    this.clear();
    this.kept.forEach((k) => k.dispose());
    this.sun.dispose();
    this.renderer.dispose();
    canvas.remove();
    this.keys.remove();
    this.host.style.height = "";
  }
}

const gapOf = (a: Card, b: Card) => Math.hypot(a.home.x - b.home.x, a.home.y - b.home.y);

/** A sheet held at the top: its lower edge lifts off the wall and its corners a little more. */
function bent(w: number, h: number, lift: number): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, h, 12, 10);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const down = 0.5 - p.getY(i) / h;
    const out = (p.getX(i) / w) * 2;
    p.setZ(i, lift * (down * down * (0.75 + 0.5 * out * out) + 0.12 * out * out));
  }
  g.computeVertexNormals();
  return g;
}

/** Yarn drawn along a rope's points. Its shape is rewritten in place each frame. */
class Tube {
  geometry = new THREE.BufferGeometry();
  mesh: THREE.Mesh;
  private static RINGS = 57;
  private static SIDES = 7;
  constructor(ink: THREE.Material) {
    const { RINGS, SIDES } = Tube;
    const count = RINGS * (SIDES + 1);
    for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]] as const) this.geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * size), size));
    const index: number[] = [];
    for (let i = 0; i + 1 < RINGS; i++)
      for (let k = 0; k < SIDES; k++) {
        const a = i * (SIDES + 1) + k, b = a + SIDES + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    this.geometry.setIndex(index);
    this.mesh = new THREE.Mesh(this.geometry, ink);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
  }
  follow(points: Point[], z: (t: number) => number) {
    const { RINGS, SIDES } = Tube;
    const curve = new THREE.CatmullRomCurve3(points.map((p, i) => new THREE.Vector3(p.x, p.y, z(i / (points.length - 1)))));
    const { position, normal, uv } = this.geometry.attributes as Record<string, THREE.BufferAttribute>;
    const at = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3();
    const out = new THREE.Vector3(0, 0, 1);
    const was = new THREE.Vector3();
    let run = 0;
    for (let i = 0; i < RINGS; i++) {
      const u = i / (RINGS - 1);
      curve.getPoint(u, at);
      curve.getTangent(u, t);
      if (i) run += at.distanceTo(was);
      was.copy(at);
      n.crossVectors(out, t).normalize();
      b.crossVectors(t, n);
      for (let k = 0; k <= SIDES; k++) {
        const a = (k / SIDES) * Math.PI * 2;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const j = i * (SIDES + 1) + k;
        normal.setXYZ(j, n.x * c + b.x * s, n.y * c + b.y * s, n.z * c + b.z * s);
        position.setXYZ(j, at.x + normal.getX(j) * THICK, at.y + normal.getY(j) * THICK, at.z + normal.getZ(j) * THICK);
        uv.setXY(j, run / 7, k / SIDES);
      }
    }
    position.needsUpdate = normal.needsUpdate = uv.needsUpdate = true;
  }
}
