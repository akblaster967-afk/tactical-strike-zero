import * as THREE from 'three';
import { SurfaceMaterial } from './types';
import { PhysicsWorld } from './physics';

interface SpriteParticle {
  sprite: THREE.Sprite;
  vel: THREE.Vector3;
  drag: number;
  gravity: number;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  startOpacity: number;
  rotSpeed: number;
  colorStart?: THREE.Color;
  colorEnd?: THREE.Color;
}

interface MeshParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  bounce: number;
  bouncesLeft: number;
  fadeOut: boolean;
  sharedMat: boolean;
}

interface TracerStreak {
  mesh: THREE.Mesh;
  start: THREE.Vector3;
  end: THREE.Vector3;
  dir: THREE.Vector3;
  totalDist: number;
  traveled: number;
  speed: number;
  streakLen: number;
  life: number;
  maxLife: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  startOpacity: number;
}

interface DecalEntry {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

function makeCanvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSmokeTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(128, (ctx, s) => {
    const cx = s * 0.5;
    const cy = s * 0.5;
    // Layered off-center soft puffs for an organic billowing silhouette
    const puffs = [
      [0, 0, 0.44, 0.52],
      [-0.14, -0.08, 0.30, 0.36],
      [0.15, -0.05, 0.28, 0.34],
      [-0.08, 0.14, 0.31, 0.34],
      [0.12, 0.12, 0.27, 0.32],
      [0.02, -0.16, 0.24, 0.28],
    ];
    for (const [ox, oy, rad, alpha] of puffs) {
      const px = cx + ox * s;
      const py = cy + oy * s;
      const r = rad * s;
      const g = ctx.createRadialGradient(px, py, r * 0.08, px, py, r);
      g.addColorStop(0, `rgba(255,255,255,${alpha})`);
      g.addColorStop(0.52, `rgba(235,235,235,${alpha * 0.55})`);
      g.addColorStop(1, 'rgba(210,210,210,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function createMuzzleStarTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(128, (ctx, s) => {
    const cx = s * 0.5;
    const cy = s * 0.5;

    // Warm outer halo
    const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 0.48);
    halo.addColorStop(0, 'rgba(255, 252, 232, 1.0)');
    halo.addColorStop(0.22, 'rgba(255, 210, 110, 0.92)');
    halo.addColorStop(0.55, 'rgba(255, 130, 35, 0.35)');
    halo.addColorStop(1, 'rgba(255, 80, 10, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, s, s);

    // Sharp asymmetric tactical muzzle spikes
    ctx.save();
    ctx.translate(cx, cy);
    const spikes = [
      { a: 0, len: 0.48, w: 0.07 },
      { a: Math.PI * 0.5, len: 0.46, w: 0.07 },
      { a: Math.PI, len: 0.48, w: 0.07 },
      { a: Math.PI * 1.5, len: 0.46, w: 0.07 },
      { a: Math.PI * 0.25, len: 0.35, w: 0.045 },
      { a: Math.PI * 0.75, len: 0.33, w: 0.045 },
      { a: Math.PI * 1.25, len: 0.35, w: 0.045 },
      { a: Math.PI * 1.75, len: 0.33, w: 0.045 },
    ];
    for (const sp of spikes) {
      ctx.save();
      ctx.rotate(sp.a);
      const grad = ctx.createLinearGradient(0, 0, sp.len * s, 0);
      grad.addColorStop(0, 'rgba(255, 255, 240, 0.98)');
      grad.addColorStop(0.45, 'rgba(255, 195, 80, 0.85)');
      grad.addColorStop(1, 'rgba(255, 110, 20, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -sp.w * s);
      ctx.lineTo(sp.len * s, 0);
      ctx.lineTo(0, sp.w * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  });
}

function createShockwaveTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(128, (ctx, s) => {
    const cx = s * 0.5;
    const cy = s * 0.5;
    const g = ctx.createRadialGradient(cx, cy, s * 0.28, cx, cy, s * 0.49);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.48, 'rgba(255,255,255,0.12)');
    g.addColorStop(0.76, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.88, 'rgba(255,240,210,0.65)');
    g.addColorStop(1, 'rgba(255,220,180,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

function createScorchTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(64, (ctx, s) => {
    const cx = s * 0.5;
    const cy = s * 0.5;
    // Subtle chipped bright-gray outer spall rim
    const rim = ctx.createRadialGradient(cx, cy, s * 0.18, cx, cy, s * 0.46);
    rim.addColorStop(0, 'rgba(12, 10, 9, 0.96)');
    rim.addColorStop(0.32, 'rgba(22, 20, 18, 0.85)');
    rim.addColorStop(0.55, 'rgba(130, 124, 114, 0.45)');
    rim.addColorStop(0.76, 'rgba(46, 42, 38, 0.24)');
    rim.addColorStop(1, 'rgba(42, 38, 34, 0)');
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.46, 0, Math.PI * 2);
    ctx.fill();

    // Crisp dark impact crater center
    ctx.fillStyle = 'rgba(6, 6, 6, 0.95)';
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createDustMoteTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(32, (ctx, s) => {
    const cx = s * 0.5;
    const cy = s * 0.5;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, s * 0.48);
    g.addColorStop(0, 'rgba(255, 250, 235, 0.9)');
    g.addColorStop(0.45, 'rgba(245, 236, 215, 0.42)');
    g.addColorStop(1, 'rgba(245, 236, 215, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

function createHexShieldTexture(): THREE.CanvasTexture {
  const tex = makeCanvasTexture(128, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(110, 235, 255, 0.65)';
    ctx.lineWidth = 2;
    const r = 16;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    for (let row = -1; row < s / dy + 2; row++) {
      for (let col = -1; col < s / dx + 2; col++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    // Subtle vertical energy fade
    const grad = ctx.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, 'rgba(56, 217, 255, 0.08)');
    grad.addColorStop(0.5, 'rgba(56, 217, 255, 0.24)');
    grad.addColorStop(1, 'rgba(56, 217, 255, 0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

// Shared singleton procedural textures (created lazily once)
let sharedTextures: {
  smoke: THREE.CanvasTexture;
  muzzle: THREE.CanvasTexture;
  shockwave: THREE.CanvasTexture;
  scorch: THREE.CanvasTexture;
  dustMote: THREE.CanvasTexture;
  hexShield: THREE.CanvasTexture;
} | null = null;

export function getVfxTextures() {
  if (!sharedTextures) {
    sharedTextures = {
      smoke: createSmokeTexture(),
      muzzle: createMuzzleStarTexture(),
      shockwave: createShockwaveTexture(),
      scorch: createScorchTexture(),
      dustMote: createDustMoteTexture(),
      hexShield: createHexShieldTexture(),
    };
  }
  return sharedTextures;
}

/**
 * Builds a crisp multi-layered 3D first-person muzzle flash group using procedural starburst textures.
 */
export function createViewmodelMuzzleFlash(): THREE.Group {
  const tex = getVfxTextures().muzzle;
  const grp = new THREE.Group();

  const frontMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: 0xffe0a0,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  // Front-facing starburst plane
  const frontStar = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), frontMat);
  grp.add(frontStar);

  // Longitudinal crossed flash plumes along -Z barrel axis
  const sideMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: 0xffa838,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sideGeo = new THREE.PlaneGeometry(0.28, 0.15);
  for (let i = 0; i < 2; i++) {
    const plume = new THREE.Mesh(sideGeo, sideMat);
    plume.rotation.y = Math.PI * 0.5;
    plume.rotation.x = i === 0 ? 0 : Math.PI * 0.5;
    plume.position.z = -0.11;
    grp.add(plume);
  }

  // Twin lateral muzzle-brake gas port flares (left & right vents)
  const ventGeo = new THREE.PlaneGeometry(0.18, 0.08);
  const ventMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: 0xffc66e,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (const sx of [-1, 1]) {
    const vent = new THREE.Mesh(ventGeo, ventMat);
    vent.position.set(sx * 0.075, 0, -0.025);
    vent.rotation.y = sx * 0.28;
    grp.add(vent);
  }

  // Hot incandescent inner core
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xfffce8,
    transparent: true,
    opacity: 0.98,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), coreMat);
  core.position.z = -0.02;
  grp.add(core);

  return grp;
}

export function createHexShieldMaterial(): THREE.MeshBasicMaterial {
  const tex = getVfxTextures().hexShield;
  return new THREE.MeshBasicMaterial({
    map: tex,
    color: 0x4ae4ff,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

export class VfxManager {
  private scene: THREE.Scene;
  private sprites: SpriteParticle[] = [];
  private meshes: MeshParticle[] = [];
  private tracers: TracerStreak[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private decals: DecalEntry[] = [];

  // Pooled dynamic world point lights
  private explosionLight: THREE.PointLight;
  private explosionLightTimer = 0;
  private explosionLightMax = 0.45;
  private explosionLightPeak = 32;

  private botFlashLight: THREE.PointLight;
  private botFlashTimer = 0;

  // Atmospheric sunlit dust motes
  private dustPoints: THREE.Points;
  private dustBaseY: Float32Array;
  private dustPhases: Float32Array;
  private dustCount = 340;
  private dustElapsed = 0;

  // Trauma-based camera shake
  private shakeTrauma = 0;
  private shakeTime = 0;

  // Shared geometries & materials for zero-allocation common particles
  private shellGeo = new THREE.CylinderGeometry(0.0075, 0.008, 0.032, 6);
  private shellMat = new THREE.MeshStandardMaterial({
    color: 0xe2bc52,
    metalness: 0.92,
    roughness: 0.22,
  });
  private chipGeo = new THREE.BoxGeometry(0.048, 0.036, 0.055);
  private splinterGeo = new THREE.BoxGeometry(0.018, 0.02, 0.15);
  private sparkGeo = new THREE.BoxGeometry(0.016, 0.016, 0.14);
  private debrisGeo = new THREE.DodecahedronGeometry(0.085, 0);
  private tracerGeo = new THREE.CylinderGeometry(0.011, 0.016, 1, 5);
  private shockPlaneGeo = new THREE.PlaneGeometry(1, 1);
  private decalGeo = new THREE.PlaneGeometry(1, 1);

  private matStoneChip = new THREE.MeshStandardMaterial({ color: 0x7c7870, roughness: 0.92, metalness: 0.04 });
  private matSandGrit = new THREE.MeshStandardMaterial({ color: 0xc4a97c, roughness: 0.95, metalness: 0.0 });
  private matWoodSplinter = new THREE.MeshStandardMaterial({ color: 0x9c7448, roughness: 0.85, metalness: 0.02 });
  private matDebrisDark = new THREE.MeshStandardMaterial({ color: 0x2c2b29, roughness: 0.88, metalness: 0.18 });
  private matMetalSpark = new THREE.MeshBasicMaterial({ color: 0xffe08a });
  private matEmberHot = new THREE.MeshBasicMaterial({ color: 0xff7b29 });
  private matCyanSpark = new THREE.MeshBasicMaterial({ color: 0x6ef4ff });

  // Active deployable Aegis Barrier(s)
  private barriers: {
    group: THREE.Group;
    panelMat: THREE.MeshBasicMaterial;
    frameMat: THREE.MeshBasicMaterial;
    light: THREE.PointLight;
    center: THREE.Vector3;
    normal: THREE.Vector3;
    right: THREE.Vector3;
    halfWidth: number;
    height: number;
    life: number;
    maxLife: number;
    age: number;
    hitFlash: number;
  }[] = [];

  // Active Volumetric Smoke Spheres (block bot LOS & obscure sightlines)
  private smokeClouds: {
    group: THREE.Group;
    center: THREE.Vector3;
    radius: number;
    life: number;
    maxLife: number;
    mats: THREE.Material[];
  }[] = [];

  // Active Area-Denial Molotov / Cryo-Snare Hazard Zones
  public hazardZones: {
    group: THREE.Group;
    center: THREE.Vector3;
    radius: number;
    kind: 'fire' | 'trap';
    colorHex: number;
    life: number;
    maxLife: number;
    tickAccum: number;
    particleAccum: number;
    mats: THREE.Material[];
  }[] = [];

  private abilityLight: THREE.PointLight;
  private abilityLightTimer = 0;
  private abilityLightMax = 0.35;
  private abilityLightPeak = 20;

  private readonly MAX_SPRITES = 220;
  private readonly MAX_MESHES = 130;
  private readonly MAX_DECALS = 44;
  private readonly MAX_TRACERS = 40;

  private tmpUp = new THREE.Vector3(0, 1, 0);
  private tmpQuat = new THREE.Quaternion();
  private tmpDir = new THREE.Vector3();

  public onBarrierExpired?: () => void;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    const tex = getVfxTextures();

    this.explosionLight = new THREE.PointLight(0xff9238, 0, 26, 1.6);
    this.scene.add(this.explosionLight);

    this.botFlashLight = new THREE.PointLight(0xffb84d, 0, 9, 2.0);
    this.scene.add(this.botFlashLight);

    this.abilityLight = new THREE.PointLight(0x38e8ff, 0, 22, 1.6);
    this.scene.add(this.abilityLight);

    // Sunlit atmospheric dust motes
    const positions = new Float32Array(this.dustCount * 3);
    this.dustBaseY = new Float32Array(this.dustCount);
    this.dustPhases = new Float32Array(this.dustCount);
    for (let i = 0; i < this.dustCount; i++) {
      const x = (Math.random() - 0.5) * 62;
      const y = 0.6 + Math.random() * 8.5;
      const z = (Math.random() - 0.5) * 62;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.dustBaseY[i] = y;
      this.dustPhases[i] = Math.random() * Math.PI * 2;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const dustMat = new THREE.PointsMaterial({
      map: tex.dustMote,
      color: 0xffecc8,
      size: 0.16,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.dustPoints.frustumCulled = false;
    this.scene.add(this.dustPoints);
  }

  public setAtmosphereTheme(moteColorHex: number, opacity = 0.34): void {
    const mat = this.dustPoints.material as THREE.PointsMaterial;
    mat.color.setHex(moteColorHex);
    mat.opacity = opacity;
  }

  public setDustDensity(scale: number): void {
    const count = Math.max(40, Math.round(this.dustCount * Math.max(0.2, Math.min(1, scale))));
    this.dustPoints.geometry.setDrawRange(0, count);
  }

  public addCameraShake(trauma: number): void {
    this.shakeTrauma = Math.min(1.0, this.shakeTrauma + trauma);
  }

  public getCameraShakeOffset(dt: number): { pitch: number; yaw: number; roll: number } {
    if (this.shakeTrauma <= 0.001) return { pitch: 0, yaw: 0, roll: 0 };
    this.shakeTime += dt * 36;
    const amt = this.shakeTrauma * this.shakeTrauma;
    const pitch = Math.sin(this.shakeTime * 1.13) * 0.032 * amt;
    const yaw = Math.cos(this.shakeTime * 0.91) * 0.024 * amt;
    const roll = Math.sin(this.shakeTime * 1.47) * 0.038 * amt;
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.85);
    return { pitch, yaw, roll };
  }

  private pushSprite(p: SpriteParticle): void {
    if (this.sprites.length >= this.MAX_SPRITES) {
      const old = this.sprites.shift()!;
      this.scene.remove(old.sprite);
      old.sprite.material.dispose();
    }
    this.scene.add(p.sprite);
    this.sprites.push(p);
  }

  private pushMesh(p: MeshParticle): void {
    if (this.meshes.length >= this.MAX_MESHES) {
      const old = this.meshes.shift()!;
      this.scene.remove(old.mesh);
      if (!old.sharedMat) (old.mesh.material as THREE.Material).dispose();
    }
    this.scene.add(p.mesh);
    this.meshes.push(p);
  }

  private pushDecal(pos: THREE.Vector3, normal: THREE.Vector3, size: number, opacity: number, life: number): void {
    const tex = getVfxTextures().scorch;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const mesh = new THREE.Mesh(this.decalGeo, mat);
    mesh.position.copy(pos).addScaledVector(normal, 0.015);
    this.tmpQuat.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    mesh.quaternion.copy(this.tmpQuat);
    mesh.rotateZ(Math.random() * Math.PI * 2);
    mesh.scale.setScalar(size);

    if (this.decals.length >= this.MAX_DECALS) {
      const old = this.decals.shift()!;
      this.scene.remove(old.mesh);
      (old.mesh.material as THREE.Material).dispose();
    }
    this.scene.add(mesh);
    this.decals.push({ mesh, life, maxLife: life });
  }

  public spawnShellCasing(origin: THREE.Vector3, rightDir: THREE.Vector3, upDir: THREE.Vector3, forwardDir?: THREE.Vector3): void {
    const mesh = new THREE.Mesh(this.shellGeo, this.shellMat);
    mesh.position.copy(origin);
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);

    const vel = rightDir.clone().multiplyScalar(1.9 + Math.random() * 1.1)
      .addScaledVector(upDir, 1.35 + Math.random() * 0.65);
    if (forwardDir) {
      vel.addScaledVector(forwardDir, (Math.random() - 0.35) * 0.6);
    }

    this.pushMesh({
      mesh,
      vel,
      rotVel: new THREE.Vector3(14 + Math.random() * 10, 18 + Math.random() * 12, 9 + Math.random() * 8),
      life: 1.65,
      maxLife: 1.65,
      gravity: 12.5,
      bounce: 0.42,
      bouncesLeft: 3,
      fadeOut: false,
      sharedMat: true,
    });
  }

  public spawnMuzzleSmoke(origin: THREE.Vector3, forward: THREE.Vector3): void {
    const tex = getVfxTextures().smoke;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: 0xd8d5ce,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(origin);
    sprite.scale.setScalar(0.12);
    const vel = forward.clone().multiplyScalar(0.85);
    vel.y += 0.55;
    vel.x += (Math.random() - 0.5) * 0.25;
    vel.z += (Math.random() - 0.5) * 0.25;

    this.pushSprite({
      sprite,
      vel,
      drag: 2.8,
      gravity: -0.35,
      life: 0.48,
      maxLife: 0.48,
      startScale: 0.12,
      endScale: 0.46,
      startOpacity: 0.22,
      rotSpeed: (Math.random() - 0.5) * 1.6,
    });
  }

  public spawnBotMuzzleFlash(pos: THREE.Vector3, playerPos?: THREE.Vector3): void {
    const tex = getVfxTextures().muzzle;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: 0xffd578,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(pos);
    mat.rotation = Math.random() * Math.PI * 2;
    const sc = 0.42 + Math.random() * 0.16;
    sprite.scale.setScalar(sc);

    this.pushSprite({
      sprite,
      vel: new THREE.Vector3(0, 0.1, 0),
      drag: 0,
      gravity: 0,
      life: 0.055,
      maxLife: 0.055,
      startScale: sc,
      endScale: sc * 1.25,
      startOpacity: 0.95,
      rotSpeed: 0,
    });

    if (!playerPos || pos.distanceToSquared(playerPos) < 420) {
      this.botFlashLight.position.copy(pos);
      this.botFlashLight.intensity = 6.5;
      this.botFlashTimer = 0.05;
    }
  }

  public spawnTracer(from: THREE.Vector3, to: THREE.Vector3, color = 0xffe599, isSniper = false): void {
    const dir = to.clone().sub(from);
    const totalDist = Math.max(0.3, dir.length());
    dir.divideScalar(totalDist);

    const streakLen = Math.min(totalDist * 0.85, isSniper ? 11.5 : 5.2);
    const speed = isSniper ? 290 : 215;
    const travelTime = Math.max(0.045, Math.min(0.24, totalDist / speed));

    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(this.tracerGeo, mat);
    mesh.quaternion.setFromUnitVectors(this.tmpUp, dir);
    const thickness = isSniper ? 1.55 : 1.05;
    mesh.scale.set(thickness, streakLen, thickness);
    mesh.position.copy(from).addScaledVector(dir, streakLen * 0.5);

    if (this.tracers.length >= this.MAX_TRACERS) {
      const old = this.tracers.shift()!;
      this.scene.remove(old.mesh);
      (old.mesh.material as THREE.Material).dispose();
    }
    this.scene.add(mesh);
    this.tracers.push({
      mesh,
      start: from.clone(),
      end: to.clone(),
      dir,
      totalDist,
      traveled: streakLen * 0.5,
      speed: totalDist / travelTime,
      streakLen,
      life: travelTime + 0.03,
      maxLife: travelTime + 0.03,
    });

    // Subtle sniper vapor contrail puffs along path
    if (isSniper && totalDist > 6) {
      const tex = getVfxTextures().smoke;
      const steps = Math.min(5, Math.floor(totalDist / 6));
      for (let i = 1; i <= steps; i++) {
        const p = from.clone().addScaledVector(dir, (totalDist * i) / (steps + 1));
        const smMat = new THREE.SpriteMaterial({
          map: tex,
          color: 0xe6e8e4,
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(smMat);
        sp.position.copy(p);
        this.pushSprite({
          sprite: sp,
          vel: new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.25, (Math.random() - 0.5) * 0.25),
          drag: 1.5,
          gravity: -0.12,
          life: 0.65,
          maxLife: 0.65,
          startScale: 0.18,
          endScale: 0.62,
          startOpacity: 0.2,
          rotSpeed: (Math.random() - 0.5) * 0.8,
        });
      }
    }
  }

  /**
   * Surface-specific bullet impact VFX: concrete/sandstone dust + chips, metal sparks + ricochet flash, wood splinters.
   */
  public spawnSurfaceImpact(pos: THREE.Vector3, normal: THREE.Vector3, material: SurfaceMaterial = 'concrete'): void {
    const tex = getVfxTextures();

    if (material === 'metal') {
      // Crisp ricochet flash star
      const flashMat = new THREE.SpriteMaterial({
        map: tex.muzzle,
        color: 0xfff0b8,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const flash = new THREE.Sprite(flashMat);
      flash.position.copy(pos).addScaledVector(normal, 0.04);
      flashMat.rotation = Math.random() * Math.PI * 2;
      this.pushSprite({
        sprite: flash,
        vel: normal.clone().multiplyScalar(0.3),
        drag: 0,
        gravity: 0,
        life: 0.065,
        maxLife: 0.065,
        startScale: 0.28,
        endScale: 0.42,
        startOpacity: 0.95,
        rotSpeed: 0,
      });

      // Hot bouncing metal sparks
      for (let i = 0; i < 8; i++) {
        const spark = new THREE.Mesh(this.sparkGeo, this.matMetalSpark);
        spark.position.copy(pos).addScaledVector(normal, 0.03);
        const vel = normal.clone().multiplyScalar(3.5 + Math.random() * 5.2);
        vel.x += (Math.random() - 0.5) * 6.5;
        vel.y += Math.random() * 3.8;
        vel.z += (Math.random() - 0.5) * 6.5;
        spark.lookAt(spark.position.clone().add(vel));
        this.pushMesh({
          mesh: spark,
          vel,
          rotVel: new THREE.Vector3(0, 0, 0),
          life: 0.24 + Math.random() * 0.22,
          maxLife: 0.46,
          gravity: 14,
          bounce: 0.52,
          bouncesLeft: 2,
          fadeOut: false,
          sharedMat: true,
        });
      }

      // Metallic scorch mark
      this.pushDecal(pos, normal, 0.16, 0.72, 16);
      return;
    }

    if (material === 'wood') {
      // Tumbling wood splinters
      for (let i = 0; i < 7; i++) {
        const chip = new THREE.Mesh(this.splinterGeo, this.matWoodSplinter);
        chip.position.copy(pos).addScaledVector(normal, 0.03);
        chip.scale.set(0.7 + Math.random() * 0.6, 0.7 + Math.random() * 0.5, 0.65 + Math.random() * 0.8);
        const vel = normal.clone().multiplyScalar(2.2 + Math.random() * 3.4);
        vel.x += (Math.random() - 0.5) * 4.2;
        vel.y += 1.0 + Math.random() * 2.8;
        vel.z += (Math.random() - 0.5) * 4.2;
        this.pushMesh({
          mesh: chip,
          vel,
          rotVel: new THREE.Vector3(12, 15, 10),
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          gravity: 13.5,
          bounce: 0.3,
          bouncesLeft: 1,
          fadeOut: false,
          sharedMat: true,
        });
      }

      // Sawdust puff
      for (let i = 0; i < 3; i++) {
        const dustMat = new THREE.SpriteMaterial({
          map: tex.smoke,
          color: 0xc9a97c,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(dustMat);
        sp.position.copy(pos).addScaledVector(normal, 0.06);
        const vel = normal.clone().multiplyScalar(0.8 + Math.random() * 0.9);
        vel.y += 0.5 + Math.random() * 0.5;
        vel.x += (Math.random() - 0.5) * 0.7;
        vel.z += (Math.random() - 0.5) * 0.7;
        this.pushSprite({
          sprite: sp,
          vel,
          drag: 2.2,
          gravity: -0.25,
          life: 0.55 + Math.random() * 0.2,
          maxLife: 0.75,
          startScale: 0.18,
          endScale: 0.68,
          startOpacity: 0.48,
          rotSpeed: (Math.random() - 0.5) * 1.4,
        });
      }

      this.pushDecal(pos, normal, 0.18, 0.76, 16);
      return;
    }

    // Concrete or Sand/Sandstone
    const isSand = material === 'sand';
    const dustHex = isSand ? 0xd8be94 : 0xbcb6aa;
    const chipMat = isSand ? this.matSandGrit : this.matStoneChip;

    // Stone chips / sand grit
    for (let i = 0; i < 6; i++) {
      const chip = new THREE.Mesh(this.chipGeo, chipMat);
      chip.position.copy(pos).addScaledVector(normal, 0.03);
      chip.scale.setScalar(0.55 + Math.random() * 0.65);
      const vel = normal.clone().multiplyScalar(2.4 + Math.random() * 3.6);
      vel.x += (Math.random() - 0.5) * 4.2;
      vel.y += 1.2 + Math.random() * 2.8;
      vel.z += (Math.random() - 0.5) * 4.2;
      this.pushMesh({
        mesh: chip,
        vel,
        rotVel: new THREE.Vector3(10, 12, 8),
        life: 0.42 + Math.random() * 0.25,
        maxLife: 0.67,
        gravity: 14,
        bounce: 0.32,
        bouncesLeft: 1,
        fadeOut: false,
        sharedMat: true,
      });
    }

    // Brief spark glint on concrete impact
    if (!isSand) {
      const glintMat = new THREE.SpriteMaterial({
        map: tex.muzzle,
        color: 0xffd28a,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const glint = new THREE.Sprite(glintMat);
      glint.position.copy(pos).addScaledVector(normal, 0.03);
      this.pushSprite({
        sprite: glint,
        vel: new THREE.Vector3(),
        drag: 0,
        gravity: 0,
        life: 0.045,
        maxLife: 0.045,
        startScale: 0.16,
        endScale: 0.24,
        startOpacity: 0.65,
        rotSpeed: 0,
      });
    }

    // Billowing concrete/sandstone dust puffs
    for (let i = 0; i < 4; i++) {
      const dustMat = new THREE.SpriteMaterial({
        map: tex.smoke,
        color: dustHex,
        transparent: true,
        opacity: isSand ? 0.58 : 0.50,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(dustMat);
      sp.position.copy(pos).addScaledVector(normal, 0.07);
      const vel = normal.clone().multiplyScalar(0.9 + Math.random() * 1.4);
      vel.x += (Math.random() - 0.5) * 1.1;
      vel.y += 0.6 + Math.random() * 0.8;
      vel.z += (Math.random() - 0.5) * 1.1;
      this.pushSprite({
        sprite: sp,
        vel,
        drag: 2.4,
        gravity: -0.3,
        life: 0.65 + Math.random() * 0.35,
        maxLife: 1.0,
        startScale: 0.22,
        endScale: isSand ? 1.05 : 0.88,
        startOpacity: isSand ? 0.58 : 0.50,
        rotSpeed: (Math.random() - 0.5) * 1.2,
      });
    }

    this.pushDecal(pos, normal, isSand ? 0.22 : 0.19, isSand ? 0.52 : 0.82, 18);
  }

  /**
   * Crisp enemy soldier hit VFX: sparks + tactical fabric dust on armor, crimson mist on unarmored/headshot.
   */
  public spawnEnemyHit(pos: THREE.Vector3, normal: THREE.Vector3, headshot: boolean, armored: boolean): void {
    const tex = getVfxTextures();

    if (headshot || !armored) {
      // Crimson mist cloud
      const puffCount = headshot ? 5 : 3;
      for (let i = 0; i < puffCount; i++) {
        const mistMat = new THREE.SpriteMaterial({
          map: tex.smoke,
          color: headshot ? 0xb51d1a : 0x991f1c,
          transparent: true,
          opacity: headshot ? 0.74 : 0.6,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(mistMat);
        sp.position.copy(pos).addScaledVector(normal, 0.05);
        const vel = normal.clone().multiplyScalar(1.2 + Math.random() * 1.8);
        vel.x += (Math.random() - 0.5) * 1.6;
        vel.y += 0.3 + Math.random() * 1.1;
        vel.z += (Math.random() - 0.5) * 1.6;
        this.pushSprite({
          sprite: sp,
          vel,
          drag: 3.0,
          gravity: 1.8,
          life: 0.42 + Math.random() * 0.22,
          maxLife: 0.64,
          startScale: 0.18,
          endScale: headshot ? 0.82 : 0.58,
          startOpacity: headshot ? 0.74 : 0.6,
          rotSpeed: (Math.random() - 0.5) * 2.2,
        });
      }

      // Extra helmet-crack spark on headshot
      if (headshot) {
        for (let i = 0; i < 5; i++) {
          const spark = new THREE.Mesh(this.sparkGeo, this.matMetalSpark);
          spark.position.copy(pos);
          const vel = normal.clone().multiplyScalar(2.6 + Math.random() * 3.5);
          vel.x += (Math.random() - 0.5) * 4.5;
          vel.y += 1.2 + Math.random() * 2.6;
          vel.z += (Math.random() - 0.5) * 4.5;
          this.pushMesh({
            mesh: spark,
            vel,
            rotVel: new THREE.Vector3(6, 6, 6),
            life: 0.22 + Math.random() * 0.12,
            maxLife: 0.34,
            gravity: 12,
            bounce: 0.3,
            bouncesLeft: 1,
            fadeOut: false,
            sharedMat: true,
          });
        }
      }
    } else {
      // Armored Kevlar/vest hit: sparks + tactical fabric dust puff
      for (let i = 0; i < 4; i++) {
        const spark = new THREE.Mesh(this.sparkGeo, this.matMetalSpark);
        spark.position.copy(pos);
        const vel = normal.clone().multiplyScalar(2.4 + Math.random() * 3.2);
        vel.x += (Math.random() - 0.5) * 4.2;
        vel.y += 0.8 + Math.random() * 2.2;
        vel.z += (Math.random() - 0.5) * 4.2;
        this.pushMesh({
          mesh: spark,
          vel,
          rotVel: new THREE.Vector3(4, 4, 4),
          life: 0.18 + Math.random() * 0.14,
          maxLife: 0.32,
          gravity: 13,
          bounce: 0.35,
          bouncesLeft: 1,
          fadeOut: false,
          sharedMat: true,
        });
      }
      for (let i = 0; i < 3; i++) {
        const dustMat = new THREE.SpriteMaterial({
          map: tex.smoke,
          color: 0x9b9588,
          transparent: true,
          opacity: 0.46,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(dustMat);
        sp.position.copy(pos).addScaledVector(normal, 0.05);
        const vel = normal.clone().multiplyScalar(1.0 + Math.random() * 1.2);
        vel.x += (Math.random() - 0.5) * 1.2;
        vel.y += 0.4 + Math.random() * 0.7;
        vel.z += (Math.random() - 0.5) * 1.2;
        this.pushSprite({
          sprite: sp,
          vel,
          drag: 2.6,
          gravity: 0.3,
          life: 0.4 + Math.random() * 0.18,
          maxLife: 0.58,
          startScale: 0.16,
          endScale: 0.52,
          startOpacity: 0.46,
          rotSpeed: (Math.random() - 0.5) * 1.8,
        });
      }
    }
  }

  /**
   * Cinematic elimination feedback: tactical spark shower, rising smoke plume, and crisp ground ring.
   */
  public spawnEliminationBurst(pos: THREE.Vector3, isHostile: boolean): void {
    const tex = getVfxTextures();
    const center = new THREE.Vector3(pos.x, pos.y + 1.05, pos.z);
    const accentColor = isHostile ? 0xff6242 : 0x5cc8ff;

    // Brief energetic flash star at torso height
    const flashMat = new THREE.SpriteMaterial({
      map: tex.muzzle,
      color: accentColor,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const flash = new THREE.Sprite(flashMat);
    flash.position.copy(center);
    this.pushSprite({
      sprite: flash,
      vel: new THREE.Vector3(0, 0.3, 0),
      drag: 0,
      gravity: 0,
      life: 0.16,
      maxLife: 0.16,
      startScale: 0.55,
      endScale: 1.45,
      startOpacity: 0.92,
      rotSpeed: 4.0,
    });

    // Expanding tactical elimination ring at foot level
    this.spawnShockwave(new THREE.Vector3(pos.x, pos.y + 0.08, pos.z), accentColor, 2.6, 0.42);

    // Burst of glowing embers/sparks
    const sparkMat = isHostile ? this.matEmberHot : this.matCyanSpark;
    for (let i = 0; i < 12; i++) {
      const spark = new THREE.Mesh(this.sparkGeo, sparkMat);
      spark.position.copy(center);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 4.5;
      const vel = new THREE.Vector3(Math.cos(a) * spd, 1.8 + Math.random() * 3.8, Math.sin(a) * spd);
      this.pushMesh({
        mesh: spark,
        vel,
        rotVel: new THREE.Vector3(0, 0, 0),
        life: 0.38 + Math.random() * 0.25,
        maxLife: 0.63,
        gravity: 11.5,
        bounce: 0.45,
        bouncesLeft: 2,
        fadeOut: false,
        sharedMat: true,
      });
    }

    // Soft dissipating smoke puffs
    for (let i = 0; i < 4; i++) {
      const smMat = new THREE.SpriteMaterial({
        map: tex.smoke,
        color: isHostile ? 0x523c36 : 0x3b4d5a,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(smMat);
      sp.position.set(center.x + (Math.random() - 0.5) * 0.5, center.y + (Math.random() - 0.5) * 0.4, center.z + (Math.random() - 0.5) * 0.5);
      this.pushSprite({
        sprite: sp,
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.9, 1.1 + Math.random() * 0.8, (Math.random() - 0.5) * 0.9),
        drag: 2.2,
        gravity: -0.35,
        life: 0.72 + Math.random() * 0.28,
        maxLife: 1.0,
        startScale: 0.42,
        endScale: 1.35,
        startOpacity: 0.45,
        rotSpeed: (Math.random() - 0.5) * 1.4,
      });
    }
  }

  public spawnGrenadeTrail(pos: THREE.Vector3): void {
    const tex = getVfxTextures().smoke;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: 0xd0cec8,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.copy(pos);
    this.pushSprite({
      sprite: sp,
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.45, (Math.random() - 0.5) * 0.3),
      drag: 1.8,
      gravity: -0.2,
      life: 0.55,
      maxLife: 0.55,
      startScale: 0.14,
      endScale: 0.52,
      startOpacity: 0.28,
      rotSpeed: (Math.random() - 0.5) * 1.2,
    });
  }

  /**
   * Layered grenade/barrel explosion: dynamic flash light, incandescent core, billowing fireball,
   * expanding shockwave ring, rising dark smoke plumes, flying debris/embers, blast scorch & camera shake.
   */
  public spawnExplosion(pos: THREE.Vector3, playerPos?: THREE.Vector3, scale = 1.0): void {
    const tex = getVfxTextures();

    // 1. Dynamic warm explosion flash light
    this.explosionLight.position.set(pos.x, pos.y + 1.1, pos.z);
    this.explosionLightPeak = 34 * scale;
    this.explosionLightMax = 0.48;
    this.explosionLightTimer = this.explosionLightMax;
    this.explosionLight.intensity = this.explosionLightPeak;

    // 2. Distance-attenuated subtle camera shake
    if (playerPos) {
      const dist = playerPos.distanceTo(pos);
      if (dist < 28) {
        const trauma = Math.max(0.12, (1 - dist / 28) * 0.72 * scale);
        this.addCameraShake(trauma);
      }
    }

    // 3. Incandescent white-yellow core flash
    const coreMat = new THREE.SpriteMaterial({
      map: tex.muzzle,
      color: 0xfff8d6,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const core = new THREE.Sprite(coreMat);
    core.position.set(pos.x, pos.y + 0.65, pos.z);
    this.pushSprite({
      sprite: core,
      vel: new THREE.Vector3(0, 0.8, 0),
      drag: 1.5,
      gravity: 0,
      life: 0.16,
      maxLife: 0.16,
      startScale: 1.6 * scale,
      endScale: 4.8 * scale,
      startOpacity: 1.0,
      rotSpeed: 1.5,
    });

    // 4. Layered billowing fireball clouds (additive warm fire transitioning orange -> deep red)
    const fireColors = [0xffe066, 0xff9224, 0xff5a1f];
    for (let i = 0; i < 10; i++) {
      const fMat = new THREE.SpriteMaterial({
        map: tex.smoke,
        color: fireColors[i % fireColors.length],
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(fMat);
      sp.position.set(
        pos.x + (Math.random() - 0.5) * 0.8 * scale,
        pos.y + 0.35 + Math.random() * 0.6 * scale,
        pos.z + (Math.random() - 0.5) * 0.8 * scale,
      );
      const ang = Math.random() * Math.PI * 2;
      const spd = (1.6 + Math.random() * 4.4) * scale;
      const vel = new THREE.Vector3(Math.cos(ang) * spd, (2.2 + Math.random() * 4.6) * scale, Math.sin(ang) * spd);
      this.pushSprite({
        sprite: sp,
        vel,
        drag: 2.8,
        gravity: -1.4,
        life: 0.36 + Math.random() * 0.22,
        maxLife: 0.58,
        startScale: (0.9 + Math.random() * 0.5) * scale,
        endScale: (3.2 + Math.random() * 1.4) * scale,
        startOpacity: 0.92,
        rotSpeed: (Math.random() - 0.5) * 2.4,
        colorStart: new THREE.Color(fireColors[i % fireColors.length]),
        colorEnd: new THREE.Color(0x992208),
      });
    }

    // 5. Rising dark charcoal smoke plumes & lingering tactical smoke cloud
    for (let i = 0; i < 12; i++) {
      const shade = 0x1e2022 + (i % 3) * 0x0a0a0a;
      const isLingering = i >= 7;
      const sMat = new THREE.SpriteMaterial({
        map: tex.smoke,
        color: shade,
        transparent: true,
        opacity: isLingering ? 0.54 : 0.80,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(sMat);
      sp.position.set(
        pos.x + (Math.random() - 0.5) * 1.3 * scale,
        pos.y + 0.55 + Math.random() * 0.9 * scale,
        pos.z + (Math.random() - 0.5) * 1.3 * scale,
      );
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.9 + Math.random() * 2.4) * scale;
      const vel = new THREE.Vector3(
        Math.cos(ang) * spd,
        (isLingering ? 0.65 + Math.random() * 1.1 : 2.3 + Math.random() * 2.8) * scale,
        Math.sin(ang) * spd,
      );
      const life = isLingering ? 4.2 + Math.random() * 1.8 : 1.9 + Math.random() * 1.1;
      this.pushSprite({
        sprite: sp,
        vel,
        drag: isLingering ? 1.8 : 1.2,
        gravity: isLingering ? -0.28 : -0.95,
        life,
        maxLife: life,
        startScale: (1.25 + Math.random() * 0.55) * scale,
        endScale: (isLingering ? 5.2 + Math.random() * 1.6 : 4.4 + Math.random() * 1.5) * scale,
        startOpacity: isLingering ? 0.54 : 0.80,
        rotSpeed: (Math.random() - 0.5) * 0.75,
      });
    }

    // 6. Flying tumbling debris & hot glowing embers
    for (let i = 0; i < 12; i++) {
      const isEmber = i >= 6;
      const mesh = new THREE.Mesh(
        isEmber ? this.sparkGeo : this.debrisGeo,
        isEmber ? this.matEmberHot : this.matDebrisDark,
      );
      mesh.position.set(pos.x, pos.y + 0.4, pos.z);
      if (!isEmber) mesh.scale.setScalar((0.6 + Math.random() * 0.7) * scale);
      const ang = Math.random() * Math.PI * 2;
      const hSpd = (3.5 + Math.random() * 8.5) * scale;
      const vel = new THREE.Vector3(Math.cos(ang) * hSpd, (4.5 + Math.random() * 7.5) * scale, Math.sin(ang) * hSpd);
      this.pushMesh({
        mesh,
        vel,
        rotVel: new THREE.Vector3(9, 12, 8),
        life: isEmber ? 0.65 + Math.random() * 0.45 : 1.1 + Math.random() * 0.55,
        maxLife: 1.65,
        gravity: isEmber ? 11.5 : 16.5,
        bounce: isEmber ? 0.45 : 0.35,
        bouncesLeft: 2,
        fadeOut: false,
        sharedMat: true,
      });
    }

    // 7. Crisp expanding shockwave ring + blast scorch decal
    this.spawnShockwave(pos, 0xffaa44, 9.2 * scale, 0.38);
    this.pushDecal(
      new THREE.Vector3(pos.x, Math.max(0.01, pos.y), pos.z),
      new THREE.Vector3(0, 1, 0),
      3.4 * scale,
      0.85,
      28,
    );
  }

  public spawnShockwave(pos: THREE.Vector3, color: number, maxScale: number, duration: number): void {
    const tex = getVfxTextures().shockwave;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(this.shockPlaneGeo, mat);
    mesh.position.set(pos.x, pos.y + 0.14, pos.z);
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.setScalar(0.5);
    this.scene.add(mesh);
    this.shockwaves.push({
      mesh,
      life: duration,
      maxLife: duration,
      startScale: 0.5,
      endScale: maxScale,
      startOpacity: 0.9,
    });
  }

  public spawnTelekineticWave(origin: THREE.Vector3, forward: THREE.Vector3): void {
    const tex = getVfxTextures();
    const center = origin.clone().addScaledVector(forward, 2.2);
    this.spawnShockwave(center, 0x38e8ff, 9.5, 0.42);
    this.addCameraShake(0.28);

    // Forward-traveling vertical energy ring
    const ringMat = new THREE.MeshBasicMaterial({
      map: tex.shockwave,
      color: 0x62f2ff,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(this.shockPlaneGeo, ringMat);
    ring.position.copy(origin).addScaledVector(forward, 1.4);
    ring.lookAt(origin.clone().addScaledVector(forward, 12));
    ring.scale.setScalar(0.7);
    this.scene.add(ring);
    this.shockwaves.push({
      mesh: ring,
      life: 0.34,
      maxLife: 0.34,
      startScale: 0.7,
      endScale: 6.4,
      startOpacity: 0.92,
    });

    // Streaking cyan/violet energy wisps
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex.muzzle,
        color: i % 2 === 0 ? 0x38e8ff : 0x9b6bff,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.copy(origin).addScaledVector(forward, 0.9);
      const vel = forward.clone().multiplyScalar(14 + Math.random() * 8);
      vel.x += (Math.random() - 0.5) * 5.5;
      vel.y += (Math.random() - 0.5) * 3.0;
      vel.z += (Math.random() - 0.5) * 5.5;
      this.pushSprite({
        sprite: sp,
        vel,
        drag: 1.6,
        gravity: 0,
        life: 0.36,
        maxLife: 0.36,
        startScale: 0.35,
        endScale: 0.85,
        startOpacity: 0.9,
        rotSpeed: 4,
      });
    }
  }

  public spawnShockwavePulse(origin: THREE.Vector3, forward: THREE.Vector3): void {
    const tex = getVfxTextures();
    const groundCenter = new THREE.Vector3(origin.x + forward.x * 2.4, Math.max(0.15, origin.y - 1.3), origin.z + forward.z * 2.4);

    // Bright radial ground shockwave + secondary electric ring
    this.spawnShockwave(groundCenter, 0x38e8ff, 12.5, 0.48);
    this.spawnShockwave(groundCenter, 0xb8f6ff, 7.8, 0.32);
    this.addCameraShake(0.36);

    // Dynamic cyan-white flash light
    this.abilityLight.color.setHex(0x4ef0ff);
    this.abilityLight.position.copy(origin).addScaledVector(forward, 2.2);
    this.abilityLightPeak = 28;
    this.abilityLightMax = 0.42;
    this.abilityLightTimer = this.abilityLightMax;
    this.abilityLight.intensity = this.abilityLightPeak;

    // Twin forward-expanding vertical shockwave rings
    for (let r = 0; r < 2; r++) {
      const ringMat = new THREE.MeshBasicMaterial({
        map: tex.shockwave,
        color: r === 0 ? 0x6ef6ff : 0x38b6ff,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const ring = new THREE.Mesh(this.shockPlaneGeo, ringMat);
      ring.position.copy(origin).addScaledVector(forward, 1.3 + r * 1.4);
      ring.lookAt(origin.clone().addScaledVector(forward, 16));
      ring.scale.setScalar(0.65);
      this.scene.add(ring);
      this.shockwaves.push({
        mesh: ring,
        life: 0.36 + r * 0.1,
        maxLife: 0.36 + r * 0.1,
        startScale: 0.65,
        endScale: 7.4 + r * 2.2,
        startOpacity: 0.95,
      });
    }

    // Bright cyan/white radial + forward energy particle burst
    for (let i = 0; i < 20; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex.muzzle,
        color: i % 3 === 0 ? 0xe0fcff : i % 2 === 0 ? 0x38e8ff : 0x5c9eff,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.copy(origin).addScaledVector(forward, 0.95);
      const vel = forward.clone().multiplyScalar(15 + Math.random() * 11);
      vel.x += (Math.random() - 0.5) * 7.5;
      vel.y += (Math.random() - 0.4) * 4.0;
      vel.z += (Math.random() - 0.5) * 7.5;
      this.pushSprite({
        sprite: sp,
        vel,
        drag: 1.5,
        gravity: 0,
        life: 0.38 + Math.random() * 0.14,
        maxLife: 0.52,
        startScale: 0.32,
        endScale: 0.95,
        startOpacity: 0.95,
        rotSpeed: (Math.random() - 0.5) * 6,
      });
    }

    // Physical cyan energy spark streaks
    for (let i = 0; i < 12; i++) {
      const spark = new THREE.Mesh(this.sparkGeo, this.matCyanSpark);
      spark.position.copy(origin).addScaledVector(forward, 1.0);
      const vel = forward.clone().multiplyScalar(16 + Math.random() * 10);
      vel.x += (Math.random() - 0.5) * 8.0;
      vel.y += (Math.random() - 0.3) * 4.5;
      vel.z += (Math.random() - 0.5) * 8.0;
      spark.lookAt(spark.position.clone().add(vel));
      this.pushMesh({
        mesh: spark,
        vel,
        rotVel: new THREE.Vector3(0, 0, 0),
        life: 0.28 + Math.random() * 0.18,
        maxLife: 0.46,
        gravity: 4.5,
        bounce: 0.4,
        bouncesLeft: 1,
        fadeOut: false,
        sharedMat: true,
      });
    }
  }

  public spawnDashBurst(pos: THREE.Vector3, dir: THREE.Vector3): void {
    const tex = getVfxTextures();
    this.spawnShockwave(pos, 0x38e8ff, 3.6, 0.28);

    // Quick cyan takeoff light pulse
    this.abilityLight.color.setHex(0x38e8ff);
    this.abilityLight.position.set(pos.x, pos.y + 1.0, pos.z);
    this.abilityLightPeak = 16;
    this.abilityLightMax = 0.26;
    this.abilityLightTimer = this.abilityLightMax;
    this.abilityLight.intensity = this.abilityLightPeak;

    const back = dir.clone().negate();
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex.muzzle,
        color: i % 2 === 0 ? 0x4ef4ff : 0xbefaff,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(
        pos.x + (Math.random() - 0.5) * 0.7,
        pos.y + 0.55 + Math.random() * 0.9,
        pos.z + (Math.random() - 0.5) * 0.7,
      );
      const vel = back.clone().multiplyScalar(3.5 + Math.random() * 4.5);
      vel.x += (Math.random() - 0.5) * 2.2;
      vel.y += (Math.random() - 0.3) * 1.4;
      vel.z += (Math.random() - 0.5) * 2.2;
      this.pushSprite({
        sprite: sp,
        vel,
        drag: 2.8,
        gravity: 0,
        life: 0.32 + Math.random() * 0.14,
        maxLife: 0.46,
        startScale: 0.26,
        endScale: 0.72,
        startOpacity: 0.85,
        rotSpeed: (Math.random() - 0.5) * 5,
      });
    }
  }

  public spawnDashTrail(pos: THREE.Vector3, dir: THREE.Vector3): void {
    const tex = getVfxTextures();
    const back = dir.clone().negate();
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.SpriteMaterial({
        map: i === 0 ? tex.muzzle : tex.smoke,
        color: i === 0 ? 0x7ef8ff : 0x26c8f5,
        transparent: true,
        opacity: i === 0 ? 0.75 : 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(
        pos.x + (Math.random() - 0.5) * 0.55,
        pos.y + 0.45 + Math.random() * 1.0,
        pos.z + (Math.random() - 0.5) * 0.55,
      );
      const vel = back.clone().multiplyScalar(2.0 + Math.random() * 2.4);
      vel.y += 0.35;
      this.pushSprite({
        sprite: sp,
        vel,
        drag: 3.2,
        gravity: -0.2,
        life: 0.34,
        maxLife: 0.34,
        startScale: i === 0 ? 0.22 : 0.38,
        endScale: i === 0 ? 0.08 : 0.95,
        startOpacity: i === 0 ? 0.75 : 0.42,
        rotSpeed: (Math.random() - 0.5) * 2.5,
      });
    }
  }

  /**
   * E — Aegis Barrier: Deploys a translucent, glowing hex-grid energy wall in world space
   * that blocks incoming enemy bullets for ~6 seconds before dissipating.
   */
  public deployAegisBarrier(position: THREE.Vector3, yaw: number, duration = 6.0): void {
    // Replace any existing barrier so only one active wall sits at a time
    while (this.barriers.length > 0) {
      const old = this.barriers.pop()!;
      this.disposeBarrier(old);
    }

    const width = 3.8;
    const height = 2.55;
    const halfWidth = width * 0.5;

    const group = new THREE.Group();
    group.position.copy(position);
    group.rotation.y = yaw;

    // Cloned hex texture so each barrier scrolls smoothly
    const tex = getVfxTextures().hexShield.clone();
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.4, 2.2);
    tex.needsUpdate = true;

    const panelMat = new THREE.MeshBasicMaterial({
      map: tex,
      color: 0x3ee8ff,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), panelMat);
    panel.position.y = height * 0.5;
    group.add(panel);

    // Subtle solid tinted inner backing for high readability against bright sunlit concrete
    const backMat = new THREE.MeshBasicMaterial({
      color: 0x105575,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const backPlane = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.08, height - 0.08), backMat);
    backPlane.position.y = height * 0.5;
    group.add(backPlane);

    // Glowing energy perimeter rails (top, bottom, left, right)
    const frameMat = new THREE.MeshBasicMaterial({
      color: 0x7ef6ff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const hRailGeo = new THREE.BoxGeometry(width + 0.08, 0.075, 0.09);
    const topRail = new THREE.Mesh(hRailGeo, frameMat);
    topRail.position.y = height;
    group.add(topRail);

    const botRail = new THREE.Mesh(hRailGeo, frameMat);
    botRail.position.y = 0.04;
    group.add(botRail);

    const vRailGeo = new THREE.BoxGeometry(0.085, height + 0.06, 0.1);
    const leftRail = new THREE.Mesh(vRailGeo, frameMat);
    leftRail.position.set(-halfWidth, height * 0.5, 0);
    group.add(leftRail);

    const rightRail = new THREE.Mesh(vRailGeo, frameMat);
    rightRail.position.set(halfWidth, height * 0.5, 0);
    group.add(rightRail);

    // Grounded dark tactical emitter base pods at left/right corners
    const podMat = new THREE.MeshStandardMaterial({ color: 0x1d252b, metalness: 0.65, roughness: 0.35 });
    const podGeo = new THREE.BoxGeometry(0.24, 0.22, 0.24);
    const podL = new THREE.Mesh(podGeo, podMat);
    podL.position.set(-halfWidth, 0.11, 0);
    group.add(podL);
    const podR = new THREE.Mesh(podGeo, podMat);
    podR.position.set(halfWidth, 0.11, 0);
    group.add(podR);

    // Cyan barrier glow light
    const light = new THREE.PointLight(0x3ce4ff, 8.5, 11, 1.8);
    light.position.set(0, height * 0.55, 0);
    group.add(light);

    group.scale.set(1, 0.05, 1);
    this.scene.add(group);

    // Orientation basis vectors for fast analytic ray-quad intersection
    const normal = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();

    this.barriers.push({
      group,
      panelMat,
      frameMat,
      light,
      center: position.clone(),
      normal,
      right,
      halfWidth,
      height,
      life: duration,
      maxLife: duration,
      age: 0,
      hitFlash: 0.4,
    });

    this.spawnShockwave(position, 0x3ce4ff, 4.4, 0.32);
  }

  private disposeBarrier(b: { group: THREE.Group; panelMat: THREE.MeshBasicMaterial }): void {
    this.scene.remove(b.group);
    if (b.panelMat.map) b.panelMat.map.dispose();
    b.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
        else (m.material as THREE.Material).dispose();
      }
    });
  }

  public hasActiveBarrier(): boolean {
    return this.barriers.length > 0;
  }

  public getBarrierRemaining(): number {
    return this.barriers.length > 0 ? this.barriers[0].life : 0;
  }

  /**
   * Analytic ray-quad intersection against active Aegis Barrier(s).
   * Returns hit point, facing normal toward the ray origin, and distance.
   */
  public raycastAegisBarrier(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist: number,
  ): { point: THREE.Vector3; normal: THREE.Vector3; distance: number } | null {
    let best: { point: THREE.Vector3; normal: THREE.Vector3; distance: number } | null = null;

    for (const b of this.barriers) {
      const denom = dir.dot(b.normal);
      if (Math.abs(denom) < 1e-5) continue;

      const diff = new THREE.Vector3().subVectors(b.center, origin);
      const t = diff.dot(b.normal) / denom;
      if (t < 0.05 || t > maxDist) continue;
      if (best && t >= best.distance) continue;

      const hitPt = origin.clone().addScaledVector(dir, t);
      const rel = hitPt.clone().sub(b.center);
      const localY = rel.y;
      if (localY < 0 || localY > b.height) continue;

      const localX = rel.dot(b.right);
      if (Math.abs(localX) > b.halfWidth) continue;

      // Normal pointing back toward the shooter
      const hitNormal = denom < 0 ? b.normal.clone() : b.normal.clone().negate();
      b.hitFlash = 1.0;
      best = { point: hitPt, normal: hitNormal, distance: t };
    }

    return best;
  }

  /**
   * Crisp cyan/white impact sparks + shield ripple when an enemy bullet hits the Aegis Barrier.
   */
  public spawnBarrierImpact(pos: THREE.Vector3, normal: THREE.Vector3): void {
    const tex = getVfxTextures();

    // Bright cyan-white flash star on the barrier face
    const flashMat = new THREE.SpriteMaterial({
      map: tex.muzzle,
      color: 0xc2fcff,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const flash = new THREE.Sprite(flashMat);
    flash.position.copy(pos).addScaledVector(normal, 0.05);
    flashMat.rotation = Math.random() * Math.PI * 2;
    this.pushSprite({
      sprite: flash,
      vel: normal.clone().multiplyScalar(0.25),
      drag: 0,
      gravity: 0,
      life: 0.11,
      maxLife: 0.11,
      startScale: 0.35,
      endScale: 0.85,
      startOpacity: 0.98,
      rotSpeed: 3,
    });

    // Expanding mini energy ripple aligned with barrier plane
    const ripMat = new THREE.MeshBasicMaterial({
      map: tex.shockwave,
      color: 0x5cf2ff,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rip = new THREE.Mesh(this.shockPlaneGeo, ripMat);
    rip.position.copy(pos).addScaledVector(normal, 0.04);
    rip.lookAt(pos.clone().add(normal));
    rip.scale.setScalar(0.18);
    this.scene.add(rip);
    this.shockwaves.push({
      mesh: rip,
      life: 0.24,
      maxLife: 0.24,
      startScale: 0.18,
      endScale: 1.35,
      startOpacity: 0.92,
    });

    // Deflected cyan energy sparks
    for (let i = 0; i < 9; i++) {
      const spark = new THREE.Mesh(this.sparkGeo, this.matCyanSpark);
      spark.position.copy(pos).addScaledVector(normal, 0.04);
      const vel = normal.clone().multiplyScalar(3.2 + Math.random() * 5.0);
      vel.x += (Math.random() - 0.5) * 6.0;
      vel.y += 0.6 + Math.random() * 3.5;
      vel.z += (Math.random() - 0.5) * 6.0;
      spark.lookAt(spark.position.clone().add(vel));
      this.pushMesh({
        mesh: spark,
        vel,
        rotVel: new THREE.Vector3(0, 0, 0),
        life: 0.22 + Math.random() * 0.18,
        maxLife: 0.4,
        gravity: 11.5,
        bounce: 0.45,
        bouncesLeft: 1,
        fadeOut: false,
        sharedMat: true,
      });
    }
  }

  public spawnShadowBurst(pos: THREE.Vector3): void {
    const tex = getVfxTextures();
    this.spawnShockwave(pos, 0x8d5bff, 3.8, 0.32);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex.smoke,
        color: i % 2 === 0 ? 0x7b52ff : 0x38c8ff,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(pos.x + (Math.random() - 0.5) * 0.8, pos.y + 0.8 + Math.random() * 0.6, pos.z + (Math.random() - 0.5) * 0.8);
      this.pushSprite({
        sprite: sp,
        vel: new THREE.Vector3((Math.random() - 0.5) * 2.2, 0.9 + Math.random() * 1.1, (Math.random() - 0.5) * 2.2),
        drag: 2.5,
        gravity: -0.4,
        life: 0.45,
        maxLife: 0.45,
        startScale: 0.5,
        endScale: 1.5,
        startOpacity: 0.55,
        rotSpeed: (Math.random() - 0.5) * 2.0,
      });
    }
  }

  public update(dt: number, physics?: PhysicsWorld): void {
    // 1. Update sunlit atmospheric dust motes
    this.dustElapsed += dt;
    const posAttr = this.dustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < this.dustCount; i++) {
      const idx = i * 3;
      const ph = this.dustPhases[i];
      arr[idx] += (0.28 + Math.sin(this.dustElapsed * 0.45 + ph) * 0.12) * dt;
      arr[idx + 1] = this.dustBaseY[i] + Math.sin(this.dustElapsed * 0.7 + ph) * 0.35;
      arr[idx + 2] += Math.cos(this.dustElapsed * 0.38 + ph) * 0.14 * dt;
      if (arr[idx] > 31) arr[idx] = -31;
      else if (arr[idx] < -31) arr[idx] = 31;
      if (arr[idx + 2] > 31) arr[idx + 2] = -31;
      else if (arr[idx + 2] < -31) arr[idx + 2] = 31;
    }
    posAttr.needsUpdate = true;

    // 2. Pooled dynamic world lights
    if (this.explosionLightTimer > 0) {
      this.explosionLightTimer = Math.max(0, this.explosionLightTimer - dt);
      const t = this.explosionLightTimer / this.explosionLightMax;
      this.explosionLight.intensity = this.explosionLightPeak * t * t;
    }
    if (this.botFlashTimer > 0) {
      this.botFlashTimer = Math.max(0, this.botFlashTimer - dt);
      if (this.botFlashTimer <= 0) this.botFlashLight.intensity = 0;
    }
    if (this.abilityLightTimer > 0) {
      this.abilityLightTimer = Math.max(0, this.abilityLightTimer - dt);
      const t = this.abilityLightTimer / this.abilityLightMax;
      this.abilityLight.intensity = this.abilityLightPeak * t * t;
    }

    // 2b. Active deployable Aegis Barriers
    for (let i = this.barriers.length - 1; i >= 0; i--) {
      const b = this.barriers[i];
      b.age += dt;
      b.life -= dt;
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 3.8);

      if (b.life <= 0) {
        // Dissolve burst particles
        const tex = getVfxTextures();
        for (let k = 0; k < 8; k++) {
          const mat = new THREE.SpriteMaterial({
            map: tex.muzzle,
            color: 0x4ef0ff,
            transparent: true,
            opacity: 0.7,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          const sp = new THREE.Sprite(mat);
          sp.position.copy(b.center)
            .addScaledVector(b.right, (Math.random() - 0.5) * b.halfWidth * 1.8)
            .add(new THREE.Vector3(0, 0.3 + Math.random() * (b.height - 0.4), 0));
          this.pushSprite({
            sprite: sp,
            vel: new THREE.Vector3((Math.random() - 0.5) * 1.6, 1.4 + Math.random() * 1.6, (Math.random() - 0.5) * 1.6),
            drag: 2.2,
            gravity: -0.4,
            life: 0.42,
            maxLife: 0.42,
            startScale: 0.25,
            endScale: 0.05,
            startOpacity: 0.7,
            rotSpeed: 3,
          });
        }
        this.disposeBarrier(b);
        this.barriers.splice(i, 1);
        this.onBarrierExpired?.();
        continue;
      }

      // Crisp unfurl scale-in during first 0.16s
      const deployT = Math.min(1, b.age / 0.16);
      const easedY = 1 - Math.pow(1 - deployT, 3);
      b.group.scale.set(1, Math.max(0.05, easedY), 1);

      // Scroll hex texture & pulse glow
      if (b.panelMat.map) {
        b.panelMat.map.offset.y = (b.panelMat.map.offset.y + dt * 0.35) % 1;
      }

      // Flicker telegraph in final 1.2s
      const fadeMul = b.life < 1.2 ? (0.45 + 0.55 * Math.abs(Math.sin(b.life * 16))) * Math.min(1, b.life / 0.4) : 1.0;
      const pulse = 0.05 * Math.sin(b.age * 5.2);
      b.panelMat.opacity = (0.46 + pulse + b.hitFlash * 0.38) * fadeMul;
      b.frameMat.opacity = Math.min(1, (0.88 + b.hitFlash * 0.25) * fadeMul);
      b.light.intensity = (8.5 + b.hitFlash * 10.0) * fadeMul;
    }

    // 3. Billboarded sprite particles (smoke, dust, fire, mist, flashes)
    for (let i = this.sprites.length - 1; i >= 0; i--) {
      const p = this.sprites[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.sprite);
        p.sprite.material.dispose();
        this.sprites.splice(i, 1);
        continue;
      }
      if (p.drag > 0) {
        const damp = Math.max(0, 1 - p.drag * dt);
        p.vel.multiplyScalar(damp);
      }
      p.vel.y -= p.gravity * dt;
      p.sprite.position.addScaledVector(p.vel, dt);

      const prog = 1 - p.life / p.maxLife;
      const sc = p.startScale + (p.endScale - p.startScale) * prog;
      p.sprite.scale.setScalar(Math.max(0.02, sc));
      p.sprite.material.rotation += p.rotSpeed * dt;
      // Smooth ease-out opacity fade
      p.sprite.material.opacity = p.startOpacity * (1 - prog * prog);
      if (p.colorStart && p.colorEnd) {
        p.sprite.material.color.lerpColors(p.colorStart, p.colorEnd, prog);
      }
    }

    // 4. Physical mesh particles (bouncing brass shells, sparks, splinters, stone chips, debris)
    for (let i = this.meshes.length - 1; i >= 0; i--) {
      const p = this.meshes[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        if (!p.sharedMat) (p.mesh.material as THREE.Material).dispose();
        this.meshes.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);

      // Floor / catwalk bounce
      if (p.bounce > 0 && p.vel.y < 0) {
        const floorY = physics
          ? physics.getFloorHeight(p.mesh.position.x, p.mesh.position.z, p.mesh.position.y + 0.15, 0.04, 0.2)
          : 0;
        if (p.mesh.position.y <= floorY + 0.02) {
          p.mesh.position.y = floorY + 0.02;
          if (p.bouncesLeft > 0 && Math.abs(p.vel.y) > 0.7) {
            p.vel.y = -p.vel.y * p.bounce;
            p.vel.x *= 0.62;
            p.vel.z *= 0.62;
            p.rotVel.multiplyScalar(0.55);
            p.bouncesLeft -= 1;
          } else {
            p.vel.set(0, 0, 0);
            p.rotVel.set(0, 0, 0);
          }
        }
      }

      if (p.rotVel.lengthSq() > 0.001) {
        p.mesh.rotation.x += p.rotVel.x * dt;
        p.mesh.rotation.y += p.rotVel.y * dt;
        p.mesh.rotation.z += p.rotVel.z * dt;
      } else if (p.vel.lengthSq() > 0.25) {
        // Align streaking sparks along velocity vector
        this.tmpDir.copy(p.mesh.position).add(p.vel);
        p.mesh.lookAt(this.tmpDir);
      }
    }

    // 5. Fast traveling bullet tracers
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      t.traveled += t.speed * dt;
      if (t.life <= 0 || t.traveled - t.streakLen * 0.5 > t.totalDist) {
        this.scene.remove(t.mesh);
        (t.mesh.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
        continue;
      }
      const head = Math.min(t.totalDist, t.traveled + t.streakLen * 0.5);
      const tail = Math.max(0, t.traveled - t.streakLen * 0.5);
      const segLen = Math.max(0.08, head - tail);
      t.mesh.scale.y = segLen;
      t.mesh.position.copy(t.start).addScaledVector(t.dir, (head + tail) * 0.5);
      (t.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(0.95, (t.life / t.maxLife) * 1.15);
    }

    // 6. Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const prog = 1 - s.life / s.maxLife;
      const eased = 1 - Math.pow(1 - prog, 2.2);
      s.mesh.scale.setScalar(s.startScale + (s.endScale - s.startScale) * eased);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = s.startOpacity * (1 - prog);
    }

    // 7. Surface decals (fade smoothly near end of lifetime)
    for (let i = this.decals.length - 1; i >= 0; i--) {
      const d = this.decals[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        (d.mesh.material as THREE.Material).dispose();
        this.decals.splice(i, 1);
        continue;
      }
      if (d.life < 2.0) {
        (d.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (d.life / 2.0) * 0.75);
      }
    }

    // 8. Volumetric Smoke Clouds
    for (let i = this.smokeClouds.length - 1; i >= 0; i--) {
      const sc = this.smokeClouds[i];
      sc.life -= dt;
      if (sc.life <= 0) {
        this.scene.remove(sc.group);
        sc.group.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
        });
        sc.mats.forEach((m) => m.dispose());
        this.smokeClouds.splice(i, 1);
        continue;
      }
      sc.group.rotation.y += dt * 0.22;
      const age = sc.maxLife - sc.life;
      const grow = Math.min(1, age / 0.35);
      const fade = sc.life < 1.4 ? sc.life / 1.4 : 1.0;
      sc.group.scale.setScalar(0.25 + 0.75 * grow);
      for (const m of sc.mats) {
        (m as THREE.MeshStandardMaterial).opacity = 0.72 * fade;
      }
    }

    // 9. Area-Denial Hazard Zones (Incendiary Fire & Cryo/Snare Traps)
    for (let i = this.hazardZones.length - 1; i >= 0; i--) {
      const hz = this.hazardZones[i];
      hz.life -= dt;
      if (hz.life <= 0) {
        this.scene.remove(hz.group);
        hz.group.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
        });
        hz.mats.forEach((m) => m.dispose());
        this.hazardZones.splice(i, 1);
        continue;
      }
      const fade = hz.life < 1.0 ? hz.life : 1.0;
      hz.group.rotation.y += dt * (hz.kind === 'fire' ? 0.8 : 0.45);
      for (const m of hz.mats) {
        (m as THREE.MeshBasicMaterial).opacity = (hz.kind === 'fire' ? 0.46 : 0.38) * fade;
      }
      hz.particleAccum += dt;
      if (hz.particleAccum >= (hz.kind === 'fire' ? 0.08 : 0.16)) {
        hz.particleAccum = 0;
        const tex = getVfxTextures().smoke;
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * hz.radius * 0.85;
        const spMat = new THREE.SpriteMaterial({
          map: tex,
          color: hz.colorHex,
          transparent: true,
          opacity: hz.kind === 'fire' ? 0.58 : 0.42,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const sp = new THREE.Sprite(spMat);
        sp.position.set(hz.center.x + Math.cos(a) * r, hz.center.y + 0.25, hz.center.z + Math.sin(a) * r);
        this.pushSprite({
          sprite: sp,
          vel: new THREE.Vector3((Math.random() - 0.5) * 0.5, hz.kind === 'fire' ? 2.1 : 0.9, (Math.random() - 0.5) * 0.5),
          drag: 1.5,
          gravity: -0.4,
          life: 0.65,
          maxLife: 0.65,
          startScale: 0.45,
          endScale: hz.kind === 'fire' ? 1.2 : 0.85,
          startOpacity: hz.kind === 'fire' ? 0.58 : 0.42,
          rotSpeed: (Math.random() - 0.5) * 1.8,
        });
      }
    }
  }

  public deploySmokeCloud(pos: THREE.Vector3, colorHex = 0x8ea0b2, radius = 4.2, duration = 11.0): void {
    const group = new THREE.Group();
    group.position.set(pos.x, pos.y + radius * 0.48, pos.z);
    const mats: THREE.Material[] = [];

    const coreMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.96,
      metalness: 0.0,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    mats.push(coreMat);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 0.78, 2), coreMat);
    group.add(core);

    const puffMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex).offsetHSL(0, 0, 0.08),
      roughness: 0.98,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
    });
    mats.push(puffMat);
    const offsets: [number, number, number, number][] = [
      [radius * 0.42, -0.35, 0.2, 0.58],
      [-radius * 0.44, -0.25, -0.25, 0.6],
      [0.15, 0.35, -radius * 0.42, 0.56],
      [-0.2, 0.25, radius * 0.42, 0.54],
      [0, radius * 0.35, 0, 0.55],
    ];
    for (const [ox, oy, oz, sc] of offsets) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * sc, 1), puffMat);
      puff.position.set(ox, oy, oz);
      group.add(puff);
    }

    this.scene.add(group);
    this.smokeClouds.push({
      group,
      center: new THREE.Vector3(pos.x, pos.y + radius * 0.48, pos.z),
      radius,
      life: duration,
      maxLife: duration,
      mats,
    });
    this.spawnShockwave(new THREE.Vector3(pos.x, pos.y + 0.08, pos.z), colorHex, radius * 2.1, 0.48);
  }

  public isLineBlockedBySmoke(from: THREE.Vector3, to: THREE.Vector3): boolean {
    if (this.smokeClouds.length === 0) return false;
    const ab = to.clone().sub(from);
    const lenSq = ab.lengthSq();
    if (lenSq < 0.001) return false;
    for (const sc of this.smokeClouds) {
      const ac = sc.center.clone().sub(from);
      const t = Math.max(0, Math.min(1, ac.dot(ab) / lenSq));
      const closest = from.clone().addScaledVector(ab, t);
      if (closest.distanceToSquared(sc.center) <= sc.radius * sc.radius * 0.82) {
        return true;
      }
    }
    return false;
  }

  public deployHazardZone(
    pos: THREE.Vector3,
    kind: 'fire' | 'trap',
    colorHex: number,
    radius = 4.0,
    duration = 7.0,
  ): void {
    const group = new THREE.Group();
    group.position.set(pos.x, pos.y + 0.05, pos.z);
    const mats: THREE.Material[] = [];

    const discMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    mats.push(discMat);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 28), discMat);
    disc.rotation.x = -Math.PI / 2;
    group.add(disc);

    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    mats.push(ringMat);
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.18, radius, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    group.add(ring);

    this.scene.add(group);
    this.hazardZones.push({
      group,
      center: pos.clone(),
      radius,
      kind,
      colorHex,
      life: duration,
      maxLife: duration,
      tickAccum: 0,
      particleAccum: 0,
      mats,
    });
    this.spawnShockwave(new THREE.Vector3(pos.x, pos.y + 0.08, pos.z), colorHex, radius * 2.2, 0.36);
  }

  public spawnFlashBurst(pos: THREE.Vector3, colorHex = 0xfff099): void {
    const tex = getVfxTextures().muzzle;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: colorHex,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.copy(pos);
    this.pushSprite({
      sprite: sp,
      vel: new THREE.Vector3(0, 0.2, 0),
      drag: 0,
      gravity: 0,
      life: 0.32,
      maxLife: 0.32,
      startScale: 1.4,
      endScale: 4.8,
      startOpacity: 1.0,
      rotSpeed: 6.0,
    });
    this.abilityLight.color.setHex(colorHex);
    this.abilityLight.position.copy(pos);
    this.abilityLightPeak = 38;
    this.abilityLightMax = 0.34;
    this.abilityLightTimer = 0.34;
    this.abilityLight.intensity = 38;
    this.spawnShockwave(pos, colorHex, 8.5, 0.35);
  }

  public spawnReconPulse(pos: THREE.Vector3, colorHex = 0x4ae8ff): void {
    this.spawnShockwave(new THREE.Vector3(pos.x, pos.y + 0.25, pos.z), colorHex, 46, 0.95);
    this.spawnShockwave(new THREE.Vector3(pos.x, pos.y + 1.2, pos.z), colorHex, 34, 0.72);
    this.abilityLight.color.setHex(colorHex);
    this.abilityLight.position.set(pos.x, pos.y + 1.5, pos.z);
    this.abilityLightPeak = 24;
    this.abilityLightMax = 0.55;
    this.abilityLightTimer = 0.55;
    this.abilityLight.intensity = 24;
  }

  public spawnHealAura(pos: THREE.Vector3, colorHex = 0x58e89b): void {
    this.spawnShockwave(new THREE.Vector3(pos.x, pos.y + 0.12, pos.z), colorHex, 5.2, 0.55);
    const tex = getVfxTextures().smoke;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const mat = new THREE.SpriteMaterial({
        map: tex,
        color: colorHex,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(pos.x + Math.cos(a) * 1.1, pos.y + 0.3, pos.z + Math.sin(a) * 1.1);
      this.pushSprite({
        sprite: sp,
        vel: new THREE.Vector3(0, 2.4, 0),
        drag: 1.0,
        gravity: -0.4,
        life: 0.65,
        maxLife: 0.65,
        startScale: 0.35,
        endScale: 0.8,
        startOpacity: 0.65,
        rotSpeed: 2.0,
      });
    }
  }

  public spawnOrbitalBeam(pos: THREE.Vector3, colorHex = 0xff8c2b, playerPos?: THREE.Vector3): void {
    this.spawnExplosion(pos, playerPos, 1.9);
    this.spawnShockwave(new THREE.Vector3(pos.x, pos.y + 0.15, pos.z), colorHex, 18.0, 0.75);
    const colGeo = new THREE.CylinderGeometry(1.8, 2.4, 34, 16, 1, true);
    const colMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.set(pos.x, pos.y + 17, pos.z);
    this.pushMesh({
      mesh: col,
      vel: new THREE.Vector3(0, 0, 0),
      rotVel: new THREE.Vector3(0, 4.5, 0),
      life: 0.75,
      maxLife: 0.75,
      gravity: 0,
      bounce: 0,
      bouncesLeft: 0,
      fadeOut: true,
      sharedMat: false,
    });
  }

  public clear(): void {
    while (this.barriers.length > 0) {
      const b = this.barriers.pop()!;
      this.disposeBarrier(b);
    }
    while (this.smokeClouds.length > 0) {
      const sc = this.smokeClouds.pop()!;
      this.scene.remove(sc.group);
      sc.group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
      });
      sc.mats.forEach((m) => m.dispose());
    }
    while (this.hazardZones.length > 0) {
      const hz = this.hazardZones.pop()!;
      this.scene.remove(hz.group);
      hz.group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
      });
      hz.mats.forEach((m) => m.dispose());
    }
    for (const p of this.sprites) {
      this.scene.remove(p.sprite);
      p.sprite.material.dispose();
    }
    this.sprites = [];
    for (const p of this.meshes) {
      this.scene.remove(p.mesh);
      if (!p.sharedMat) (p.mesh.material as THREE.Material).dispose();
    }
    this.meshes = [];
    for (const t of this.tracers) {
      this.scene.remove(t.mesh);
      (t.mesh.material as THREE.Material).dispose();
    }
    this.tracers = [];
    for (const s of this.shockwaves) {
      this.scene.remove(s.mesh);
      (s.mesh.material as THREE.Material).dispose();
    }
    this.shockwaves = [];
    for (const d of this.decals) {
      this.scene.remove(d.mesh);
      (d.mesh.material as THREE.Material).dispose();
    }
    this.decals = [];
    this.explosionLight.intensity = 0;
    this.explosionLightTimer = 0;
    this.botFlashLight.intensity = 0;
    this.botFlashTimer = 0;
    this.abilityLight.intensity = 0;
    this.abilityLightTimer = 0;
    this.shakeTrauma = 0;
  }
}
