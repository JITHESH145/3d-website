"use client";

import { Canvas, createPortal, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { boot } from "@/lib/boot";
import { setFlag, stage } from "@/lib/stage";
import { Bird } from "./bird";

/** The bird's light: a warm key from the upper left, a cool rim from behind right, a low navy fill. */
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
  /** Called every two seconds with the frame rate measured over them. */
  onSample(fps: number): void;
};

/**
 * Draws the bird's scene over the whole viewport. (The construction villa has its own
 * canvas in its section: components/house/house-section.tsx.)
 */
function Compositor({ phone, onSample }: CompositorProps) {
  const gl = useThree((state) => state.gl);
  const [birdReady, setBirdReady] = useState(false);
  const onBirdReady = useCallback(() => setBirdReady(true), []);

  const world = useMemo(() => {
    const birdCamera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    birdCamera.position.set(0, 0, 20);
    return {
      birdScene: new THREE.Scene(),
      birdCamera,
    };
  }, []);

  // A small procedural room to reflect: it is what makes the copper and the glass read as glossy.
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04).texture;
    world.birdScene.environment = environment;
    world.birdScene.environmentIntensity = 0.4;
    setFlag("sceneLive", true);
    return () => {
      setFlag("sceneLive", false);
      world.birdScene.environment = null;
      environment.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, world]);

  // The loading screen waits for this: the bird's model is in and its shaders are
  // compiled, so it does not stall the page the first time it is drawn.
  useEffect(() => {
    if (!birdReady) return;
    try {
      gl.compile(world.birdScene, world.birdCamera);
    } catch {
      // Compiling ahead is only a head start; the first draw compiles whatever is left.
    }
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => boot.task("scene").done());
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [birdReady, gl, world]);

  // If the browser takes the graphics context away (memory pressure on a phone), fall
  // back to the still versions rather than leave an empty canvas.
  useEffect(() => {
    const canvas = gl.domElement;
    const onLost = (event: Event) => {
      event.preventDefault();
      setFlag("lowPower", true);
    };
    canvas.addEventListener("webglcontextlost", onLost);
    return () => canvas.removeEventListener("webglcontextlost", onLost);
  }, [gl]);

  // Frame-rate watch. `?gfx=full` in the address switches it off, for testing on slow renderers.
  // It does not start until the page has opened and settled: while frames are still
  // decoding under the loading screen, a slow second says nothing about the device.
  const watch = useRef({ time: 0, frames: 0, warmup: 4 });
  const watching = useMemo(() => !window.location.search.includes("gfx=full"), []);

  useFrame((state, delta) => {
    const { width, height } = state.size;

    gl.setViewport(0, 0, width, height);
    gl.clear();

    world.birdCamera.aspect = width / height;
    world.birdCamera.updateProjectionMatrix();
    gl.render(world.birdScene, world.birdCamera);

    // Not while a section's main animation plays (the villa's build, the gallery): its
    // own drawing is what this would be measuring, not whether the bird can keep up.
    if (!watching || delta > 0.25 || !boot.isOpen() || stage.quiet > 0) return;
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
      if (fps < 42) w.warmup = 1;
      onSample(fps);
    }
  }, 1);

  return (
    <>
      {createPortal(
        <>
          <Lights />
          <Suspense fallback={null}>
            <Bird phone={phone} onReady={onBirdReady} />
          </Suspense>
        </>,
        world.birdScene,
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

  // What to do about a slow two seconds. First give up resolution. Only if the device
  // then stays under 30 frames a second for two more samples is the 3D given up for
  // the visit (the bird and the moss go; the villa has its own canvas and stays). One slow
  // patch, such as a burst of image decoding during a fast scroll, no longer does it.
  const strikes = useRef(0);
  const onSample = (fps: number) => {
    if (fps >= 42) {
      strikes.current = 0;
      return;
    }
    if (pixelRatio > 1) {
      setPixelRatio(1);
      return;
    }
    if (fps >= 30) return;
    strikes.current += 1;
    if (strikes.current >= 2) setFlag("lowPower", true);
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
      <Compositor phone={phone} onSample={onSample} />
    </Canvas>
  );
}
