"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { stage } from "@/lib/stage";

/*
 * A procedural two-storey house in the manner of the firm's own elevations: a tall
 * main block, a lower side block set forward of it, a car porch with a terrace over
 * it, a pergola, a tall stair window. Units are metres, y is up, the front faces +z.
 *
 * Nothing here is animated on its own. Every part reads a channel of
 * `stage.house.rig`, which the section's scroll timeline tweens.
 */

/** A box as [x0, x1, y0, y1, z0, z1]. */
type Span = [number, number, number, number, number, number];

const WALL = 0.2;
const STOREY = 3;
const TOP_A = 6;
const TOP_B = 5.8;

/** Wall panels facing the viewer (constant z), given as [x0, x1, y0, y1]. Gaps between panels are the openings. */
const front = (z: number, panels: number[][]): Span[] =>
  panels.map(([x0, x1, y0, y1]) => [x0, x1, y0, y1, z - WALL, z]);
/** Wall panels on a side (constant x), given as [z0, z1, y0, y1]. */
const side = (x: number, panels: number[][]): Span[] =>
  panels.map(([z0, z1, y0, y1]) => [x - WALL / 2, x + WALL / 2, y0, y1, z0, z1]);

const WALLS: Span[] = [
  // Main block, front: a door onto the porch and a window below; a wide terrace door and the stair window above.
  ...front(4, [
    [-5, -3.9, 0, 3],
    [-3.9, -2.7, 2.3, 3],
    [-2.7, -1.4, 0, 3],
    [-1.4, 0.2, 0, 0.9],
    [-1.4, 0.2, 2.4, 3],
    [0.2, 1, 0, 3],
    [-5, -4.4, 3, 6],
    [-4.4, -2.2, 5.4, 6],
    [-2.2, -0.9, 3, 6],
    [-0.9, 0.1, 3, 3.5],
    [-0.9, 0.1, 5.6, 6],
    [0.1, 1, 3, 6],
  ]),
  ...front(-3.8, [[-5, 1, 0, 6]]),
  ...side(-4.9, [
    [-4, -1, 0, 6],
    [1, 4, 0, 6],
    [-1, 1, 0, 3.9],
    [-1, 1, 5.2, 6],
  ]),
  ...side(0.9, [
    [-4, -2, 0, 6],
    [-2, 4, 5.8, 6],
  ]),
  // Side block: ground floor only. Its upper floor is clad in dark stone (below).
  ...front(5, [
    [1, 1.7, 0, 3],
    [4.3, 5, 0, 3],
    [1.7, 4.3, 0, 0.8],
    [1.7, 4.3, 2.4, 3],
  ]),
  ...front(-1.8, [[1, 5, 0, 3]]),
  ...side(4.9, [[-2, 5, 0, 3]]),
  ...side(1.1, [[4, 5, 0, 3]]),
];

const STONE: Span[] = [
  ...front(5, [
    [1, 2.2, 3, TOP_B],
    [3.8, 5, 3, TOP_B],
    [2.2, 3.8, 3, 3.9],
    [2.2, 3.8, 5.1, TOP_B],
  ]),
  ...front(-1.8, [[1, 5, 3, TOP_B]]),
  ...side(4.9, [[-2, 5, 3, TOP_B]]),
  ...side(1.1, [[4, 5, 3, TOP_B]]),
  // Plinth under everything.
  [-5.2, 5.2, -0.3, 0, -4.2, 5.2],
  [-5.2, -1.4, -0.3, 0, 4, 7.6],
];

const GLASS: Span[] = [
  [-1.4, 0.2, 0.9, 2.4, 3.86, 3.9],
  [-4.4, -2.2, 3, 5.4, 3.86, 3.9],
  [-0.9, 0.1, 3.5, 5.6, 3.86, 3.9],
  [1.7, 4.3, 0.8, 2.4, 4.86, 4.9],
  [2.2, 3.8, 3.9, 5.1, 4.86, 4.9],
  [-4.92, -4.88, 3.9, 5.2, -1, 1],
  // Terrace rail: front and two returns.
  [-5, -1.6, 3, 4, 7.34, 7.38],
  [-5.0, -4.96, 3, 4, 4, 7.38],
  [-1.64, -1.6, 3, 4, 4, 7.38],
];

/** Warm panels just inside each window: the house lit from within at handover. */
const GLOW: Span[] = [
  [-1.4, 0.2, 0.9, 2.4, 3.6, 3.62],
  [-4.4, -2.2, 3, 5.4, 3.6, 3.62],
  [-0.9, 0.1, 3.5, 5.6, 3.6, 3.62],
  [1.7, 4.3, 0.8, 2.4, 4.6, 4.62],
  [2.2, 3.8, 3.9, 5.1, 4.6, 4.62],
];

const SLABS: Span[] = [
  [-5, 1, 0, 0.12, -4, 4],
  [1, 5, 0, 0.12, -2, 5],
  [-5, 1, 2.85, 3, -4, 4],
  [1, 5, 2.85, 3, -2, 5],
  // Porch slab, which is also the terrace floor, on two columns.
  [-5.1, -1.5, 2.8, 3, 4, 7.5],
  [-4.95, -4.65, 0, 2.8, 7.1, 7.4],
  [-1.95, -1.65, 0, 2.8, 7.1, 7.4],
  // An inside partition.
  [-2.1, -1.9, 0.12, 2.85, -4, 1.5],
];

const WOOD: Span[] = [
  // Front door.
  [-3.9, -2.7, 0, 2.3, 3.84, 3.92],
  // A stair behind the tall window: fourteen treads.
  ...Array.from({ length: 14 }, (_, i): Span => {
    const z = 3.4 - i * 0.22;
    const y = 0.2 + i * 0.2;
    return [-0.9, 0.1, y, y + 0.07, z - 0.26, z];
  }),
];

const ROOF: Span[] = [
  [-5.4, 1.4, TOP_A, TOP_A + 0.26, -4.4, 4.4],
  [0.8, 5.4, TOP_B, TOP_B + 0.26, -2.4, 5.4],
];

const PERGOLA: Span[] = [
  [-5.0, -1.6, 5.5, 5.72, 7.2, 7.38],
  [-5.0, -4.82, 3, 5.5, 7.2, 7.38],
  [-1.78, -1.6, 3, 5.5, 7.2, 7.38],
  ...Array.from({ length: 7 }, (_, i): Span => {
    const x = -4.8 + i * 0.5;
    return [x, x + 0.12, 5.72, 5.9, 4, 7.5];
  }),
];

/** The concrete frame, one group per storey, measured from that storey's floor. */
const columnsAt = (points: number[][], height: number): Span[] =>
  points.map(([x, z]) => [x - 0.16, x + 0.16, 0, height, z - 0.16, z + 0.16]);
const ringBeam = (x0: number, x1: number, z0: number, z1: number, y: number): Span[] => [
  [x0, x1, y - 0.34, y, z0 - 0.15, z0 + 0.15],
  [x0, x1, y - 0.34, y, z1 - 0.15, z1 + 0.15],
  [x0 - 0.15, x0 + 0.15, y - 0.34, y, z0, z1],
  [x1 - 0.15, x1 + 0.15, y - 0.34, y, z0, z1],
];
const GRID_A = [-5, -2, 1].flatMap((x) => [-4, 0, 4].map((z) => [x, z]));
const GRID_B = [3, 5].flatMap((x) => [-2, 1.5, 5].map((z) => [x, z])).concat([[1, 5]]);
const FRAME_LOWER: Span[] = [
  ...columnsAt([...GRID_A, ...GRID_B], STOREY),
  ...columnsAt(
    [
      [-4.8, 7.25],
      [-1.8, 7.25],
    ],
    STOREY,
  ),
  ...ringBeam(-5, 1, -4, 4, STOREY),
  ...ringBeam(1, 5, -2, 5, STOREY),
  ...ringBeam(-5, -1.6, 4, 7.4, STOREY),
];
const FRAME_UPPER: Span[] = [
  ...columnsAt(GRID_A, TOP_A - STOREY),
  ...columnsAt(GRID_B, TOP_B - STOREY),
  ...ringBeam(-5, 1, -4, 4, TOP_A - STOREY),
  ...ringBeam(1, 5, -2, 5, TOP_B - STOREY),
];

/** The massing drawn as outlines when the plan first stands up. */
const MASSING: Span[] = [
  [-5, 1, 0, TOP_A, -4, 4],
  [1, 5, 0, TOP_B, -2, 5],
  [-5, -1.6, 0, STOREY, 4, 7.4],
];

/** The plan, as line segments on the ground, in the order they are drawn. */
function planSegments(): number[] {
  const y = 0.03;
  const points: number[] = [];
  const line = (x0: number, z0: number, x1: number, z1: number) => points.push(x0, y, z0, x1, y, z1);
  const rect = (x0: number, z0: number, x1: number, z1: number) => {
    line(x0, z0, x1, z0);
    line(x1, z0, x1, z1);
    line(x1, z1, x0, z1);
    line(x0, z1, x0, z0);
  };
  rect(-5, -4, 1, 4);
  rect(1, -2, 5, 5);
  rect(-5, 4, -1.6, 7.4);
  // Rooms.
  line(-2, -4, -2, 1.5);
  line(-5, 0, -2, 0);
  line(1, 1.5, 5, 1.5);
  rect(-0.9, 0.4, 0.1, 3.4);
  for (let i = 1; i < 10; i += 1) line(-0.9, 0.4 + i * 0.3, 0.1, 0.4 + i * 0.3);
  // Door swing.
  for (let i = 0; i < 6; i += 1) {
    const a0 = (i / 6) * (Math.PI / 2);
    const a1 = ((i + 1) / 6) * (Math.PI / 2);
    line(-3.9 + Math.cos(a0) * 1.2, 4 + Math.sin(a0) * 1.2, -3.9 + Math.cos(a1) * 1.2, 4 + Math.sin(a1) * 1.2);
  }
  // Dimension lines, with ticks, along the front and the right side.
  line(-5, 8.6, 5, 8.6);
  [-5, -1.6, 1, 5].forEach((x) => line(x, 8.3, x, 8.9));
  line(6.2, -4, 6.2, 5);
  [-4, -2, 1.5, 5].forEach((z) => line(5.9, z, 6.5, z));
  return points;
}

const boxGeometry = ([x0, x1, y0, y1, z0, z1]: Span) =>
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

function solid(spans: Span[], material: THREE.Material) {
  const parts = spans.map(boxGeometry);
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return new THREE.Mesh(merged, material);
}

function outline(spans: Span[], material: THREE.Material) {
  const points: number[] = [];
  spans.forEach((span) => {
    const box = boxGeometry(span);
    const edges = new THREE.EdgesGeometry(box);
    points.push(...(edges.getAttribute("position").array as Float32Array));
    box.dispose();
    edges.dispose();
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  return new THREE.LineSegments(geometry, material);
}

function build() {
  const root = new THREE.Group();
  const copper = "#e39f71";
  const surface = (color: string, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, roughness, transparent: true, opacity: 0 });
  const stroke = (opacity: number) =>
    new THREE.LineBasicMaterial({ color: copper, transparent: true, opacity });

  const materials = {
    grid: stroke(0.1),
    plan: stroke(1),
    massing: stroke(0),
    frame: stroke(0),
    wall: surface("#ece7df", 0.9),
    stone: surface("#39434f", 0.8),
    slab: surface("#cbc5ba", 0.85),
    wood: surface("#9a6a45", 0.55),
    // The pergola is timber too, but it arrives with the roof, so it fades on its own.
    pergola: surface("#9a6a45", 0.55),
    roof: surface("#e4dfd6", 0.8),
    glass: new THREE.MeshPhysicalMaterial({
      color: "#a9c0d4",
      roughness: 0.06,
      transparent: true,
      opacity: 0,
      envMapIntensity: 1.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    glow: new THREE.MeshBasicMaterial({ color: "#ffb469", transparent: true, opacity: 0 }),
  };

  // The drawing board: a faint one-metre grid.
  const gridPoints: number[] = [];
  for (let i = -14; i <= 14; i += 1) gridPoints.push(i, 0, -14, i, 0, 14, -14, 0, i, 14, 0, i);
  const gridGeometry = new THREE.BufferGeometry();
  gridGeometry.setAttribute("position", new THREE.Float32BufferAttribute(gridPoints, 3));
  const grid = new THREE.LineSegments(gridGeometry, materials.grid);

  const planGeometry = new THREE.BufferGeometry();
  planGeometry.setAttribute("position", new THREE.Float32BufferAttribute(planSegments(), 3));
  const plan = new THREE.LineSegments(planGeometry, materials.plan);
  const planVertices = planGeometry.getAttribute("position").count;

  const massing = outline(MASSING, materials.massing);
  const frameLower = outline(FRAME_LOWER, materials.frame);
  const frameUpper = outline(FRAME_UPPER, materials.frame);
  frameUpper.position.y = STOREY;

  const walls = solid(WALLS, materials.wall);
  const stone = solid(STONE, materials.stone);
  const slabs = solid(SLABS, materials.slab);
  const wood = solid(WOOD, materials.wood);
  const glass = solid(GLASS, materials.glass);
  const glow = solid(GLOW, materials.glow);
  const roof = new THREE.Group();
  roof.add(solid(ROOF, materials.roof), solid(PERGOLA, materials.pergola));

  const lamp = new THREE.PointLight("#ffb777", 0, 16, 1.6);
  lamp.position.set(-2.6, 2.2, 6);

  root.add(grid, plan, massing, frameLower, frameUpper, slabs, wood, walls, stone, glow, glass, roof, lamp);

  const dispose = () => {
    root.traverse((node) => {
      const drawable = node as THREE.Mesh;
      drawable.geometry?.dispose();
    });
    Object.values(materials).forEach((material) => material.dispose());
  };

  return { root, materials, plan, planVertices, massing, frameLower, frameUpper, roof, lamp, dispose };
}

const fade = (material: THREE.Material, opacity: number) => {
  material.opacity = opacity;
  material.visible = opacity > 0.003;
};

export function House({ camera }: { camera: THREE.PerspectiveCamera }) {
  const house = useMemo(() => build(), []);
  useEffect(() => () => house.dispose(), [house]);

  const sway = useRef({ x: 0, y: 0 });
  const target = useMemo(() => new THREE.Vector3(0, 2.7, 0.8), []);

  useFrame((state, delta) => {
    const rig = stage.house.rig;
    const m = house.materials;

    // --- Stage 1: the plan draws itself, then the massing stands up from it.
    const planCount = Math.floor((house.planVertices * THREE.MathUtils.clamp(rig.plan, 0, 1)) / 2) * 2;
    house.plan.geometry.setDrawRange(0, planCount);
    fade(m.plan, 0.25 + 0.75 * rig.lines);
    house.massing.scale.y = Math.max(rig.outline, 0.0001);
    // The massing is a sketch: it gives way as the real frame goes up.
    fade(m.massing, rig.outline * (1 - rig.frame1) * 0.7 * rig.lines);

    // --- Stage 2: the frame, a storey at a time.
    house.frameLower.scale.y = Math.max(rig.frame1, 0.0001);
    house.frameUpper.scale.y = Math.max(rig.frame2, 0.0001);
    house.frameLower.visible = rig.frame1 > 0.001;
    house.frameUpper.visible = rig.frame2 > 0.001;
    fade(m.frame, rig.lines);

    // --- Stage 3: surfaces and joinery.
    fade(m.wall, rig.walls);
    fade(m.stone, rig.walls);
    fade(m.slab, rig.interior);
    fade(m.wood, rig.interior);

    // --- Stage 4: the roof seats (the tween overshoots a little), glass goes in, lights come on.
    house.roof.position.y = (1 - rig.roof) * 3;
    fade(m.roof, THREE.MathUtils.clamp(rig.roof * 2.5, 0, 1));
    fade(m.pergola, THREE.MathUtils.clamp(rig.roof * 2.5, 0, 1));
    fade(m.glass, rig.glass * 0.34);
    fade(m.glow, rig.lights * 0.95);
    house.lamp.intensity = rig.lights * 60;
    // Night falls as the lights come on: the sun and sky dim, so the windows and the
    // porch lamp become the light in the picture.
    const dusk = 1 - rig.lights * 0.72;
    state.scene.traverse((node) => {
      const light = node as THREE.Light;
      if (!light.isLight || light === house.lamp) return;
      light.userData.full ??= light.intensity;
      light.intensity = light.userData.full * dusk;
    });
    state.scene.environmentIntensity = 0.35 * dusk;

    // --- Camera: an orbit set by the timeline, leaning a few degrees toward the pointer.
    const pointer = stage.pointer;
    const k = 1 - Math.exp(-3 * Math.min(delta, 0.05));
    const leanX = pointer.active ? (pointer.x / state.size.width) * 2 - 1 : 0;
    const leanY = pointer.active ? (pointer.y / state.size.height) * 2 - 1 : 0;
    sway.current.x += (leanX - sway.current.x) * k;
    sway.current.y += (leanY - sway.current.y) * k;

    const aspect = camera.aspect || 1;
    const azimuth = rig.azimuth + sway.current.x * 0.08;
    // A narrow, upright view needs the camera further back to hold the whole house.
    const distance = rig.distance * THREE.MathUtils.clamp(1.12 / aspect, 1, 2.5);
    camera.position.set(
      target.x + Math.sin(azimuth) * distance,
      rig.height - sway.current.y * 0.6,
      target.z + Math.cos(azimuth) * distance,
    );
    camera.lookAt(target);
    // Shift the picture inside its frame: to the right on a wide screen, clear of
    // the text; upward on a phone, clear of the stage card.
    const wide = aspect > 1.1;
    camera.setViewOffset(1000 * aspect, 1000, wide ? -170 * aspect : 0, wide ? 0 : 20, 1000 * aspect, 1000);
  });

  return <primitive object={house.root} />;
}
