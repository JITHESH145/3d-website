"use client";

import { Canvas, createPortal, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { setFlag, stage, useFlag } from "@/lib/stage";
import { Bird } from "./bird";
import { House } from "./house";

/**
 * One light rig for both scenes, so the bird and the house read as lit by the same
 * sun: a warm key from the upper left, a cool rim from behind right, a low navy fill.
 */
function Lights() {
  return (
    <>
      <hemisphereLight args={["#31455c", "#05090c", 0.9]} />
      <directionalLight color="#ffd9b8" intensity={2.6} position={[-6, 9, 10]} />
      <directionalLight color="#7fa3d6" intensity={1.5} position={[7, 3, -8]} />
    </>
  );
}

type CompositorProps = {
  phone: boolean;
  /** Called when the frame rate will not hold: first to lower the resolution, then to give up. */
  onStruggle(): void;
};

/**
 * Draws both scenes into the one canvas. The bird's scene covers the viewport; the
 * house's scene is drawn afterwards into the box of its section, using a scissor.
 * This is the "equivalent scissor approach" to drei's View: View never clears a
 * transparent canvas between frames, which leaves trails behind anything that moves.
 */
function Compositor({ phone, onStruggle }: CompositorProps) {
  const gl = useThree((state) => state.gl);
  const houseNear = useFlag("houseNear");

  const world = useMemo(() => {
    const birdCamera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    birdCamera.position.set(0, 0, 20);
    return {
      birdScene: new THREE.Scene(),
      houseScene: new THREE.Scene(),
      birdCamera,
      houseCamera: new THREE.PerspectiveCamera(32, 1, 0.5, 200),
    };
  }, []);

  // A small procedural room to reflect: it is what makes the copper and the glass read as glossy.
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04).texture;
    world.birdScene.environment = environment;
    world.houseScene.environment = environment;
    world.birdScene.environmentIntensity = 0.4;
    world.houseScene.environmentIntensity = 0.35;
    setFlag("sceneLive", true);
    return () => {
      setFlag("sceneLive", false);
      world.birdScene.environment = null;
      world.houseScene.environment = null;
      environment.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, world]);

  // Frame-rate watch. `?gfx=full` in the address switches it off, for testing on slow renderers.
  const watch = useRef({ time: 0, frames: 0, warmup: 3, strikes: 0 });
  const watching = useMemo(() => !window.location.search.includes("gfx=full"), []);

  useFrame((state, delta) => {
    const { width, height } = state.size;

    gl.setScissorTest(false);
    gl.setViewport(0, 0, width, height);
    gl.clear();

    world.birdCamera.aspect = width / height;
    world.birdCamera.updateProjectionMatrix();
    gl.render(world.birdScene, world.birdCamera);

    const target = stage.house.el;
    if (houseNear && target) {
      const box = target.getBoundingClientRect();
      if (box.width > 0 && box.bottom > 0 && box.top < height) {
        const bottom = height - box.bottom;
        gl.setViewport(box.left, bottom, box.width, box.height);
        gl.setScissor(box.left, bottom, box.width, box.height);
        gl.setScissorTest(true);
        gl.clearDepth();
        world.houseCamera.aspect = box.width / box.height;
        gl.render(world.houseScene, world.houseCamera);
        gl.setScissorTest(false);
      }
    }

    if (!watching || delta > 0.25) return;
    const w = watch.current;
    if (w.warmup > 0) {
      w.warmup -= delta;
      return;
    }
    w.time += delta;
    w.frames += 1;
    if (w.time >= 2) {
      const fps = w.frames / w.time;
      w.time = 0;
      w.frames = 0;
      if (fps < 42) {
        w.strikes += 1;
        w.warmup = 1;
        onStruggle();
      }
    }
  }, 1);

  return (
    <>
      {createPortal(
        <>
          <Lights />
          <Suspense fallback={null}>
            <Bird phone={phone} />
          </Suspense>
        </>,
        world.birdScene,
      )}
      {houseNear &&
        createPortal(
          <>
            <Lights />
            <House camera={world.houseCamera} />
          </>,
          world.houseScene,
        )}
    </>
  );
}

export default function SceneCanvas() {
  const phone = useMemo(() => window.matchMedia("(max-width: 767px)").matches, []);
  const [pixelRatio, setPixelRatio] = useState(() =>
    Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2),
  );
  const [visible, setVisible] = useState(() => !document.hidden);

  // `?gfx=low` in the address forces the low-power fallback after three seconds, to
  // test what a struggling phone would see.
  useEffect(() => {
    if (!window.location.search.includes("gfx=low")) return;
    const timer = window.setTimeout(() => setFlag("lowPower", true), 3000);
    return () => window.clearTimeout(timer);
  }, []);

  // Nothing is drawn while the tab is in the background.
  useEffect(() => {
    const onVisibility = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const onStruggle = () => {
    // First give up resolution. If that was already done, give up the 3D for this visit:
    // the house falls back to its still, and the bird goes.
    if (pixelRatio > 1) setPixelRatio(1);
    else setFlag("lowPower", true);
  };

  return (
    <Canvas
      dpr={pixelRatio}
      frameloop={visible ? "always" : "never"}
      gl={{ alpha: true, antialias: !phone, stencil: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.autoClear = false;
        gl.setClearColor(0x000000, 0);
      }}
    >
      <Compositor phone={phone} onStruggle={onStruggle} />
    </Canvas>
  );
}
