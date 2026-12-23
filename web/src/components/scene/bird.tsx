"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { stage } from "@/lib/stage";

const MODEL = "/models/stork.glb";
/** The model's wingspan in its own units (its bounding box is about 197 wide, 174 long). */
const WINGSPAN = 197;
/** The camera sits 20 units back with a 30 degree lens, so this many world units fill the screen's height. */
const WORLD_HEIGHT = 2 * 20 * Math.tan(THREE.MathUtils.degToRad(15));

const clamp = THREE.MathUtils.clamp;
/** Frame-rate independent easing: how far to move toward a target this frame. */
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/**
 * The background stork.
 *
 * It is steered frame by frame (straight-ahead animation): it chases a point that
 * itself eases after the pointer, so it always arrives late and in a curve. Roll
 * follows turn rate, pitch follows climb, and wing beat follows airspeed.
 */
export function Bird({ phone, onReady }: { phone: boolean; onReady?: () => void }) {
  const gltf = useGLTF(MODEL);
  const group = useRef<THREE.Group>(null);

  // The model has arrived and is in the scene: the loading screen is waiting to hear this.
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  const rig = useMemo(() => {
    // Brand copper, glassy: low roughness, a clearcoat, slightly see-through.
    // No `transmission`: it costs a second render pass, which phones cannot spare.
    const material = new THREE.MeshPhysicalMaterial({
      // Deeper than the logo's copper: under the key light and the clearcoat it
      // lands on the brand colour instead of washing out to cream.
      color: "#d88a58",
      metalness: 0.4,
      roughness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.18,
      flatShading: true,
      transparent: true,
      opacity: 0,
    });
    // The model has no skeleton, only a wing-beat morph. Follow-through is added in
    // the vertex shader: the body bows along its length in a turn, so neck and legs
    // trail, and the front third leans toward whatever the bird is watching.
    const uniforms = { uBend: { value: 0 }, uHeadX: { value: 0 }, uHeadY: { value: 0 } };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader =
        "uniform float uBend;\nuniform float uHeadX;\nuniform float uHeadY;\n" +
        shader.vertexShader.replace(
          "#include <morphtarget_vertex>",
          `#include <morphtarget_vertex>
          float fnAlong = transformed.z / 90.0;
          transformed.x += uBend * fnAlong * fnAlong * 24.0;
          float fnHead = smoothstep(0.4, 1.0, fnAlong);
          transformed.x += uHeadX * fnHead * 16.0;
          transformed.y += uHeadY * fnHead * 10.0;`,
        );
    };

    const mixer = new THREE.AnimationMixer(gltf.scene);
    mixer.clipAction(gltf.animations[0]).play();
    return { material, uniforms, mixer };
  }, [gltf]);

  // Dressing the model is a side effect, so it lives in an effect, not in the memo
  // above: React may run a memo twice and keep only one result, which would leave
  // the mesh wearing a material nobody is animating.
  useLayoutEffect(() => {
    const geometries: THREE.BufferGeometry[] = [];
    gltf.scene.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.material = rig.material;
      mesh.frustumCulled = false;
      geometries.push(mesh.geometry);
    });
    return () => {
      // Frees the GPU side only; three rebuilds it if the bird is ever drawn again.
      rig.material.dispose();
      geometries.forEach((geometry) => geometry.dispose());
    };
  }, [gltf, rig]);

  /** The flight state, in viewport pixels (y down). */
  const sim = useRef({
    alive: false,
    age: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    targetX: 0,
    targetY: 0,
    orbit: 0,
    orbitRadius: 0,
    heading: 0,
    bank: 0,
    bend: 0,
    stretch: 0,
    beat: 1,
    dip: 0,
    dart: 0,
    dartRest: 0,
    nudge: 0,
    scrollY: 0,
    time: 0,
  });
  const basis = useMemo(
    () => ({
      forward: new THREE.Vector3(),
      right: new THREE.Vector3(),
      up: new THREE.Vector3(),
      // Seen a little from above as well as from the side, so the wings read at 70px.
      sky: new THREE.Vector3(0, 0.75, 0.66).normalize(),
      matrix: new THREE.Matrix4(),
      roll: new THREE.Quaternion(),
      axis: new THREE.Vector3(0, 0, 1),
    }),
    [],
  );

  useFrame((state, rawDelta) => {
    const body = group.current;
    if (!body) return;
    const dt = Math.min(rawDelta, 0.05);
    const { width, height } = state.size;
    const b = sim.current;
    b.time += dt;

    // Out of sight until released. On pages with no hero it lets itself in from the left.
    if (!b.alive) {
      if (!stage.bird.released && b.time > 1.5 && !document.querySelector(".hero")) {
        stage.bird.released = true;
      }
      if (!stage.bird.released) return;
      const spawn = stage.bird.spawn ?? { x: -40, y: height * 0.3 };
      b.x = spawn.x;
      b.y = spawn.y;
      b.targetX = spawn.x;
      b.targetY = spawn.y;
      // Anticipation: it drops out of the mark before it climbs away.
      b.vx = 90;
      b.vy = 150;
      b.scrollY = window.scrollY;
      b.alive = true;
    }
    b.age += dt;

    const pointer = stage.pointer;
    const now = performance.now();
    // A finger leaves no hovering cursor: follow the last touch for a while, then wander.
    const following = pointer.active && (!pointer.touch || now - pointer.movedAt < 4000);
    // Staging, and manners: it steps aside while a section's own animation plays, and
    // whenever the pointer rests on text, a photograph or a control.
    const quiet = stage.quiet > 0 || (following && pointer.onContent);

    // --- Where it wants to be.
    let goalX: number;
    let goalY: number;
    if (quiet) {
      // Staging: another animation has the floor. Hold a small circle in the margin.
      goalX = width - Math.max(56, width * 0.07) + Math.cos(b.time * 0.9) * 22;
      goalY = height * 0.24 + Math.sin(b.time * 0.9) * 14;
    } else if (following) {
      const k = ease(3.2, dt);
      b.targetX += (pointer.x - b.targetX) * k;
      b.targetY += (pointer.y - b.targetY) * k;
      // Pointer at rest: circle it.
      const resting = now - pointer.movedAt > 900;
      b.orbitRadius += ((resting ? 64 : 0) - b.orbitRadius) * ease(2, dt);
      b.orbit += dt * 1.5;
      // It keeps station up and to one side of the pointer, never on top of it.
      goalX = b.targetX + 64 + Math.cos(b.orbit) * b.orbitRadius;
      goalY = b.targetY - 56 + Math.sin(b.orbit) * b.orbitRadius * 0.7;
    } else {
      // Nobody to follow: a slow wandering figure across the upper screen.
      goalX = width * (0.5 + 0.34 * Math.sin(b.time * 0.13));
      goalY = height * (0.4 + 0.2 * Math.sin(b.time * 0.21 + 1));
      b.targetX = goalX;
      b.targetY = goalY;
    }

    // --- Scrolling carries it along with the page, then lets go.
    const scrollY = window.scrollY;
    const scrollSpeed = (scrollY - b.scrollY) / dt;
    b.scrollY = scrollY;
    b.nudge += (clamp(-scrollSpeed * 0.1, -260, 260) - b.nudge) * ease(5, dt);

    // --- Steering: seek the goal, with a ceiling on speed and on how hard it can turn.
    const dx = goalX - b.x;
    const dy = goalY - b.y;
    const distance = Math.hypot(dx, dy) || 1;
    const speed = Math.hypot(b.vx, b.vy);

    b.dartRest -= dt;
    if (!quiet && b.dartRest <= 0 && distance > 260 && speed < 170) {
      // Anticipation: a short dip and hold before it darts after a far target.
      b.dip = 0.16;
      b.dart = 0.9;
      b.dartRest = 1.6;
    }
    b.dip -= dt;
    b.dart -= dt;

    const topSpeed = quiet ? 150 : (phone ? 380 : 560) * (b.dart > 0 ? 1.3 : 1);
    const wanted = clamp(distance * 1.9, quiet ? 45 : 70, topSpeed);
    let ax = (dx / distance) * wanted - b.vx;
    let ay = (dy / distance) * wanted - b.vy;
    const pull = Math.hypot(ax, ay) || 1;
    const maxPull = quiet ? 260 : 950;
    if (pull > maxPull) {
      ax = (ax / pull) * maxPull;
      ay = (ay / pull) * maxPull;
    }
    if (b.dip > 0) {
      ax *= 0.25;
      ay = ay * 0.25 + 520;
    }
    b.vx += ax * dt;
    b.vy += ay * dt;
    b.x += b.vx * dt;
    b.y += (b.vy + b.nudge) * dt;

    // --- Attitude. Screen y runs down; world y runs up.
    const heading = Math.atan2(-(b.vy + b.nudge), b.vx);
    let turn = heading - b.heading;
    if (turn > Math.PI) turn -= Math.PI * 2;
    if (turn < -Math.PI) turn += Math.PI * 2;
    const turnRate = b.age > 0.1 ? turn / dt : 0;
    b.heading = heading;
    b.bank += (clamp(turnRate * 0.38, -1, 1) - b.bank) * ease(6, dt);
    // The bow lags the turn that causes it: follow-through.
    b.bend += (clamp(turnRate * 0.22, -1, 1) - b.bend) * ease(3, dt);
    // A hard pull lengthens the body a few percent: squash and stretch.
    b.stretch += (clamp(Math.min(pull, maxPull) / 16000, 0, 0.05) - b.stretch) * ease(8, dt);

    basis.forward.set(Math.cos(heading), Math.sin(heading), 0);
    basis.right.crossVectors(basis.sky, basis.forward).normalize();
    basis.up.crossVectors(basis.forward, basis.right);
    basis.matrix.makeBasis(basis.right, basis.up, basis.forward);
    body.quaternion.setFromRotationMatrix(basis.matrix);
    body.quaternion.multiply(basis.roll.setFromAxisAngle(basis.axis, -b.bank));

    const unit = height / WORLD_HEIGHT;
    const span = phone ? 48 : clamp(width * 0.052, 60, 90);
    const size = span / unit / WINGSPAN;
    // It grows out of its spawn point over the first third of a second.
    const grown = size * Math.min(1, b.age / 0.35);
    body.position.set((b.x - width / 2) / unit, -(b.y - height / 2) / unit, 0);
    body.scale.set(grown * (1 - b.stretch / 2), grown * (1 - b.stretch / 2), grown * (1 + b.stretch));

    // --- Wings: faster with airspeed, nearly held when it slows to a glide.
    const pace = clamp((speed - 70) / 420, 0, 1);
    const beat = speed < 95 ? 0.28 : 0.75 + 1.25 * pace;
    b.beat += (beat - b.beat) * ease(4, dt);
    rig.mixer.update(dt * b.beat);

    // --- Secondary action: the head keeps turning to the pointer while the wings carry on.
    let headX = 0;
    let headY = 0;
    if (following && !quiet) {
      const lookX = pointer.x - b.x;
      const lookY = -(pointer.y - b.y);
      const reach = Math.hypot(lookX, lookY) || 1;
      headX = clamp((lookX * basis.right.x + lookY * basis.right.y) / reach, -0.8, 0.8);
      headY = clamp((lookX * basis.up.x + lookY * basis.up.y) / reach, -0.6, 0.6);
    }
    const u = rig.uniforms;
    u.uBend.value = b.bend;
    u.uHeadX.value += (headX - u.uHeadX.value) * ease(5, dt);
    u.uHeadY.value += (headY - u.uHeadY.value) * ease(5, dt);

    // --- It dims when it steps aside.
    // Full strength only when it has been invited: following a pointer over open ground.
    const opacity = (quiet ? 0.42 : following ? 0.86 : 0.6) * Math.min(1, b.age / 0.5);
    rig.material.opacity += (opacity - rig.material.opacity) * ease(4, dt);
  });

  return (
    <group ref={group} scale={0}>
      <primitive object={gltf.scene} />
    </group>
  );
}
