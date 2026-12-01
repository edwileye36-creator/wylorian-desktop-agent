"use client";

import { useEffect, useRef } from "react";
import type * as Three from "three";
import type { VRM } from "@pixiv/three-vrm";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { AvatarState } from "./avatarState";

const DEG = Math.PI / 180;

/** Drop a VRM file at `public/avatar.vrm` to replace the placeholder body. */
const VRM_PATH = "/avatar.vrm";

export interface AvatarStageProps {
  /** What the agent is doing right now. */
  state?: AvatarState;
  /** 0..1 mouth openness, normally driven from TTS amplitude. */
  speechLevel?: number;
  className?: string;
}

/**
 * A three.js stage that renders a full-body avatar and animates it from
 * `state`. Everything is built inside an effect, and three itself is imported
 * dynamically, so nothing touches WebGL or `window` during server rendering.
 *
 * Two bodies are supported:
 *  - a VRM model from `public/avatar.vrm` (real bones, real expressions), probed
 *    first so a missing file costs nothing;
 *  - a procedural placeholder built from primitives, so the stage is useful
 *    before you own a model.
 */
export function AvatarStage({
  state = "idle",
  speechLevel = 0,
  className,
}: AvatarStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<AvatarState>(state);
  const levelRef = useRef(0);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    levelRef.current = speechLevel;
  }, [speechLevel]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let frame = 0;
    let rendererRef: Three.WebGLRenderer | null = null;
    let onResize: (() => void) | null = null;

    (async () => {
      const THREE: typeof import("three") = await import("three");
      if (disposed || !mountRef.current) return;

      const width = mount.clientWidth || 640;
      const height = mount.clientHeight || 640;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = true;
      mount.appendChild(renderer.domElement);
      rendererRef = renderer;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
      camera.position.set(0, 1.24, 3.45);
      camera.lookAt(0, 1.02, 0);

      scene.add(new THREE.HemisphereLight(0xfff4e6, 0x3a2f26, 1.5));

      const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
      keyLight.position.set(1.6, 3.2, 2.4);
      keyLight.castShadow = true;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xffd9a8, 0.9);
      rimLight.position.set(-2.2, 1.8, -1.6);
      scene.add(rimLight);

      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(1.5, 48),
        new THREE.MeshStandardMaterial({
          color: 0xe7ded4,
          roughness: 0.95,
          metalness: 0,
        }),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      // ------------------------------------------------------------- body ---
      const rig = new THREE.Group();
      scene.add(rig);

      const skinMat = new THREE.MeshStandardMaterial({
        color: 0xf0d2b4,
        roughness: 0.72,
        metalness: 0,
      });
      const clothMat = new THREE.MeshStandardMaterial({
        color: 0x4a3f36,
        roughness: 0.85,
        metalness: 0,
      });
      const dressMat = new THREE.MeshStandardMaterial({
        color: 0x6b4a3c,
        roughness: 0.78,
        metalness: 0,
      });
      const hairMat = new THREE.MeshStandardMaterial({
        color: 0x1b1714,
        roughness: 0.6,
        metalness: 0,
      });

      const torso = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.2, 0.3, 8, 20),
        dressMat,
      );
      torso.position.y = 1.06;
      torso.castShadow = true;
      rig.add(torso);

      const waist = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.152, 0.1, 6, 16),
        dressMat,
      );
      waist.position.y = 0.89;
      waist.castShadow = true;
      rig.add(waist);

      const hips = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.225, 0.12, 6, 16),
        dressMat,
      );
      hips.position.y = 0.72;
      hips.castShadow = true;
      rig.add(hips);

      // A-line skirt: the clearest silhouette cue on a low-poly figure.
      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.285, 0.34, 24),
        dressMat,
      );
      skirt.position.y = 0.56;
      skirt.castShadow = true;
      rig.add(skirt);

      // Head hangs off a neck pivot so gaze and tilt read naturally.
      const neck = new THREE.Group();
      neck.position.set(0, 1.34, 0);
      rig.add(neck);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.178, 32, 32), skinMat);
      head.position.y = 0.11;
      head.scale.set(0.98, 1.06, 0.99);
      head.castShadow = true;
      neck.add(head);

      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.184, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.46),
        hairMat,
      );
      hairCap.position.y = 0.125;
      hairCap.castShadow = true;
      neck.add(hairCap);

      // Long hair: a back mass past the shoulders plus two side strands.
      const hairBack = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.135, 0.34, 8, 18),
        hairMat,
      );
      hairBack.position.set(0, -0.1, -0.05);
      hairBack.scale.set(1, 1, 0.62);
      hairBack.castShadow = true;
      neck.add(hairBack);

      for (const side of [-1, 1] as const) {
        const strand = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.043, 0.3, 6, 12),
          hairMat,
        );
        strand.position.set(side * 0.132, -0.07, 0.03);
        strand.castShadow = true;
        neck.add(strand);
      }

      const eyeGeo = new THREE.SphereGeometry(0.021, 16, 16);
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0x1a1410,
        roughness: 0.35,
      });
      const eyes: Three.Mesh[] = [];
      for (const x of [-0.062, 0.062]) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(x, 0.135, 0.157);
        neck.add(eye);
        eyes.push(eye);
      }

      // Jaw proxy: scaled to fake mouth movement until real visemes exist.
      const jaw = new THREE.Mesh(
        new THREE.SphereGeometry(0.052, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0x7d4b45, roughness: 0.6 }),
      );
      jaw.position.set(0, 0.05, 0.16);
      jaw.scale.set(1.5, 0.32, 0.6);
      neck.add(jaw);

      // Arms hang from shoulder pivots so a gesture rotates the whole limb.
      const makeArm = (side: -1 | 1): Three.Group => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.268, 1.22, 0);
        rig.add(pivot);

        const upper = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.05, 0.26, 6, 14),
          dressMat,
        );
        upper.position.y = -0.16;
        upper.castShadow = true;
        pivot.add(upper);

        const fore = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.043, 0.24, 6, 14),
          skinMat,
        );
        fore.position.y = -0.44;
        fore.castShadow = true;
        pivot.add(fore);

        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), skinMat);
        hand.position.y = -0.6;
        hand.scale.set(1, 1.15, 0.7);
        hand.castShadow = true;
        pivot.add(hand);

        return pivot;
      };

      const rightPivot = makeArm(1);
      const leftPivot = makeArm(-1);

      for (const side of [-1, 1] as const) {
        const leg = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.058, 0.42, 6, 14),
          clothMat,
        );
        leg.position.set(side * 0.1, 0.32, 0);
        leg.castShadow = true;
        rig.add(leg);

        const foot = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.052, 0.1, 6, 12),
          new THREE.MeshStandardMaterial({ color: 0x151210, roughness: 0.8 }),
        );
        foot.rotation.z = Math.PI / 2;
        foot.position.set(side * 0.1, 0.05, 0.03);
        foot.castShadow = true;
        rig.add(foot);
      }

      // ---------------------------------------------- optional VRM swap ---
      let vrm: VRM | null = null;

      try {
        const probe = await fetch(VRM_PATH, { method: "HEAD" });
        if (probe.ok && !disposed) {
          const [{ GLTFLoader }, vrmMod] = await Promise.all([
            import("three/examples/jsm/loaders/GLTFLoader.js"),
            import("@pixiv/three-vrm"),
          ]);

          const loader = new GLTFLoader();
          loader.register((parser) => new vrmMod.VRMLoaderPlugin(parser));

          const gltf: GLTF = await loader.loadAsync(VRM_PATH);
          const loaded = (gltf.userData as { vrm?: VRM }).vrm;

          if (loaded && !disposed) {
            vrm = loaded;
            vrmMod.VRMUtils.removeUnnecessaryVertices(gltf.scene);
            vrm.scene.rotation.y = Math.PI; // VRM faces -Z by default
            vrm.scene.traverse((obj) => {
              (obj as Three.Mesh).castShadow = true;
              obj.frustumCulled = false;
            });
            scene.add(vrm.scene);
            rig.visible = false;
          }
        }
      } catch {
        // Missing or unparsable model: the placeholder stays on screen.
        vrm = null;
        rig.visible = true;
      }

      // -------------------------------------------------------- animation ---
      const clock = new THREE.Clock();
      let blinkAt = 1.5;
      let blinkLeft = 0;

      const pose = {
        headPitch: 0,
        headYaw: 0,
        lean: 0,
        armRight: 10 * DEG,
        armLeft: -10 * DEG,
        jaw: 0,
      };

      const approach = (from: number, to: number, weight: number) =>
        from + (to - from) * weight;

      const tick = () => {
        if (disposed) return;
        frame = requestAnimationFrame(tick);

        const t = clock.getElapsedTime();
        const active = stateRef.current;
        const level = levelRef.current;

        // Target pose per state: this is the whole acting model.
        let headPitch = 0;
        let headYaw = Math.sin(t * 0.45) * 0.07;
        let lean = 0;
        let armRight = 10 * DEG;
        let armLeft = -10 * DEG;
        let jawOpen = 0;

        if (active === "listening") {
          headPitch = 0.09;
          headYaw = Math.sin(t * 0.6) * 0.05;
        } else if (active === "thinking") {
          headPitch = -0.12;
          headYaw = Math.sin(t * 0.7) * 0.14;
          armRight = 18 * DEG;
          lean = 0.01;
        } else if (active === "talking") {
          headPitch = Math.sin(t * 2.1) * 0.03;
          jawOpen =
            Math.max(0, level > 0 ? level : 0.35 + Math.sin(t * 9) * 0.25) * 0.9;
          armRight = 16 * DEG + Math.sin(t * 1.6) * 5 * DEG;
          armLeft = -14 * DEG + Math.sin(t * 1.3 + 1) * 4 * DEG;
        } else if (active === "acting") {
          // Reaching for the mouse: right arm up and forward, torso toward it.
          const reach = 0.5 + Math.sin(t * 1.1) * 0.5;
          headPitch = 0.16;
          headYaw = 0.2;
          lean = -0.05;
          // Forward reach comes from rotation.x below, not from splaying out.
          armRight = (18 + reach * 8) * DEG;
        }

        pose.headPitch = approach(pose.headPitch, headPitch, 0.12);
        pose.headYaw = approach(pose.headYaw, headYaw, 0.08);
        pose.lean = approach(pose.lean, lean, 0.08);
        pose.armRight = approach(pose.armRight, armRight, 0.09);
        pose.armLeft = approach(pose.armLeft, armLeft, 0.09);
        pose.jaw = approach(pose.jaw, jawOpen, 0.35);

        // Breathing, always present so the body never looks frozen.
        const breath = Math.sin(t * 1.55) * 0.011;

        if (t > blinkAt) {
          blinkLeft = 0.15;
          blinkAt = t + 2.6 + Math.random() * 3.2;
        }
        blinkLeft = Math.max(0, blinkLeft - 1 / 60);

        if (!vrm) {
          neck.rotation.x = pose.headPitch;
          neck.rotation.y = pose.headYaw;
          rig.position.x = pose.lean;
          rig.rotation.z = Math.sin(t * 0.8) * 0.006;
          torso.scale.y = 1 + breath;
          torso.position.y = 1.06 + breath * 0.5;
          rightPivot.rotation.z = pose.armRight;
          leftPivot.rotation.z = pose.armLeft;
          rightPivot.rotation.x =
            active === "acting" ? -1.05 : approach(rightPivot.rotation.x, 0, 0.1);
          jaw.scale.y = 0.32 + pose.jaw * 0.75;

          const eyeScale = blinkLeft > 0 ? 0.12 : 1;
          for (const eye of eyes) {
            eye.scale.y = approach(eye.scale.y, eyeScale, 0.5);
          }
        } else {
          const humanoid = vrm.humanoid;
          const spine = humanoid.getNormalizedBoneNode("spine");
          const headBone = humanoid.getNormalizedBoneNode("head");
          const rightArm = humanoid.getNormalizedBoneNode("rightUpperArm");
          const leftArm = humanoid.getNormalizedBoneNode("leftUpperArm");

          if (spine) spine.scale.y = 1 + breath;
          if (headBone) {
            headBone.rotation.x = pose.headPitch;
            headBone.rotation.y = pose.headYaw;
          }
          if (rightArm) rightArm.rotation.z = -pose.armRight;
          if (leftArm) leftArm.rotation.z = -pose.armLeft;

          const manager = vrm.expressionManager;
          if (manager) {
            manager.setValue("blink", blinkLeft > 0 ? 1 : 0);
            manager.setValue("aa", pose.jaw);
          }

          vrm.update(1 / 60);
        }

        renderer.render(scene, camera);
      };

      tick();

      onResize = () => {
        if (disposed || !mountRef.current) return;
        const w = mountRef.current.clientWidth || width;
        const h = mountRef.current.clientHeight || height;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      window.addEventListener("resize", onResize);
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      if (onResize) window.removeEventListener("resize", onResize);
      if (rendererRef) {
        rendererRef.dispose();
        const canvas = rendererRef.domElement;
        if (canvas?.parentNode) canvas.parentNode.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-label="Animated avatar"
      role="img"
    />
  );
}
