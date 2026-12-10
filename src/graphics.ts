import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GraphicsQuality, SurfaceMaterial } from './types';
import { PhysicsWorld } from './physics';
import { VfxManager, createHexShieldMaterial } from './vfx';

export class GraphicsSystem {
  public renderer: THREE.WebGLRenderer;
  public composer: EffectComposer;
  public bloomPass: UnrealBloomPass;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public sunLight: THREE.DirectionalLight;
  public fillLight: THREE.DirectionalLight;
  public hemiLight: THREE.HemisphereLight;
  public muzzleLight: THREE.PointLight;
  public shieldMesh: THREE.Mesh;
  public vfx: VfxManager;

  private skyDome: THREE.Mesh;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private quality: GraphicsQuality = 'high';
  private muzzleFlashTimer = 0;
  private muzzleFlashMax = 0.064;
  private muzzleFlashPeak = 15.0;
  private sunOffset = new THREE.Vector3(24, 48, 34);

  constructor(canvas: HTMLCanvasElement, fov: number) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8bb0d1);
    this.scene.fog = new THREE.Fog(0xc7bda9, 34, 118);

    this.camera = new THREE.PerspectiveCamera(fov, window.innerWidth / window.innerHeight, 0.06, 220);
    this.scene.add(this.camera);

    // PMREM generator for realistic outdoor sky/sun/ground PBR reflections (IBL)
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();

    // Post-processing pipeline: RenderPass + crisp selective Bloom + ACES OutputPass
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(w * 0.25)), Math.max(1, Math.floor(h * 0.25))),
      0.24, // selective glow on muzzle flashes, tritium sights, tracers, sparks, explosions & abilities
      0.28,
      0.94, // high threshold so sunlit concrete & metallic weapon highlights never wash out
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // Procedural Sky Dome
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(170, 28, 18),
      new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }),
    );
    this.scene.add(this.skyDome);

    // Physical outdoor lighting with crisp real-time shadows & atmospheric sky-bounce fill
    this.hemiLight = new THREE.HemisphereLight(0xdce8f7, 0x6c6254, 1.35);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 3.2);
    this.sunLight.position.copy(this.sunOffset);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 135;
    const d = 34;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.032;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Cool sky-bounce fill directional light opposite the sun so shadow faces have architectural depth
    this.fillLight = new THREE.DirectionalLight(0x9fc4ec, 0.62);
    this.fillLight.position.set(-28, 22, -30);
    this.fillLight.castShadow = false;
    this.scene.add(this.fillLight);

    // Balanced 3-point viewmodel lighting so first-person weapons & gloves show crisp PBR bevels
    const vmKey = new THREE.PointLight(0xf2f6ff, 0.78, 3.8);
    vmKey.position.set(0.34, 0.38, -0.22);
    this.camera.add(vmKey);

    const vmRim = new THREE.PointLight(0xffd29a, 0.62, 3.6);
    vmRim.position.set(-0.40, 0.16, -0.22);
    this.camera.add(vmRim);

    const vmUnder = new THREE.PointLight(0x88b4d8, 0.28, 3.0);
    vmUnder.position.set(0.05, -0.36, -0.28);
    this.camera.add(vmUnder);

    this.muzzleLight = new THREE.PointLight(0xffaa3b, 0, 18, 1.65);
    this.muzzleLight.position.set(0.22, -0.10, -0.95);
    this.camera.add(this.muzzleLight);

    // Supernatural Energy Shield curved barrier with procedural hex energy grid
    const shieldGeo = new THREE.CylinderGeometry(1.15, 1.15, 1.45, 24, 1, true, -Math.PI * 0.35, Math.PI * 0.7);
    this.shieldMesh = new THREE.Mesh(shieldGeo, createHexShieldMaterial());
    this.shieldMesh.position.set(0, -0.1, -0.3);
    this.shieldMesh.rotation.y = Math.PI;
    this.shieldMesh.visible = false;
    this.camera.add(this.shieldMesh);

    this.vfx = new VfxManager(this.scene);
    this.setSkyTheme(0x4a7bb0, 0xd8cbb6, 0xfff3d4);

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  public getMaxAnisotropy(): number {
    return Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
  }

  public applyQuality(quality: GraphicsQuality): void {
    this.quality = quality;
    const maxDpr = quality === 'high' ? 2.5 : quality === 'medium' ? 1.75 : 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));

    const shadowSize = quality === 'high' ? 4096 : quality === 'medium' ? 2048 : 1024;
    if (this.sunLight.shadow.mapSize.width !== shadowSize) {
      this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }

    this.bloomPass.strength = quality === 'high' ? 0.26 : quality === 'medium' ? 0.18 : 0.06;
    this.vfx.setDustDensity(quality === 'high' ? 1.0 : quality === 'medium' ? 0.65 : 0.35);
    this.resize();
  }

  public setSkyTheme(zenithHex: number, horizonHex: number, sunHex: number): void {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const toCss = (hex: number) => `#${hex.toString(16).padStart(6, '0')}`;
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, toCss(zenithHex));
    grad.addColorStop(0.32, toCss(zenithHex));
    grad.addColorStop(0.49, toCss(horizonHex));
    grad.addColorStop(0.56, toCss(horizonHex));
    grad.addColorStop(0.70, '#5a5348');
    grad.addColorStop(1.0, '#36332e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle atmospheric horizon haze glow
    const horizGlow = ctx.createLinearGradient(0, 190, 0, 290);
    horizGlow.addColorStop(0, 'rgba(255, 244, 220, 0)');
    horizGlow.addColorStop(0.5, 'rgba(255, 240, 208, 0.24)');
    horizGlow.addColorStop(1, 'rgba(255, 240, 208, 0)');
    ctx.fillStyle = horizGlow;
    ctx.fillRect(0, 190, 1024, 100);

    // Layered soft cumulus cloud banks
    for (let i = 0; i < 36; i++) {
      const cx = (i * 119 + 41) % 1024;
      const cy = 112 + ((i * 37) % 110);
      const rw = 42 + (i % 6) * 24;
      const rh = 7 + (i % 4) * 5;
      const alpha = 0.08 + (i % 3) * 0.045;
      const cg = ctx.createRadialGradient(cx, cy - rh * 0.2, rw * 0.1, cx, cy, rw);
      cg.addColorStop(0, `rgba(255, 252, 246, ${alpha * 1.4})`);
      cg.addColorStop(0.55, `rgba(242, 238, 230, ${alpha})`);
      cg.addColorStop(1, 'rgba(220, 224, 230, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing sun disc + wide atmospheric corona
    const sunX = 680;
    const sunY = 158;
    const coronaGrad = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
    coronaGrad.addColorStop(0, toCss(sunHex));
    coronaGrad.addColorStop(0.14, 'rgba(255, 245, 214, 0.85)');
    coronaGrad.addColorStop(0.38, 'rgba(255, 228, 175, 0.32)');
    coronaGrad.addColorStop(1, 'rgba(255, 220, 160, 0)');
    ctx.fillStyle = coronaGrad;
    ctx.fillRect(sunX - 135, sunY - 135, 270, 270);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.mapping = THREE.EquirectangularReflectionMapping;

    const mat = this.skyDome.material as THREE.MeshBasicMaterial;
    if (mat.map) mat.map.dispose();
    mat.map = tex;
    mat.needsUpdate = true;

    // Generate prefiltered PMREM environment map from the equirectangular sky for realistic PBR IBL
    if (this.envRT) {
      this.envRT.dispose();
    }
    this.envRT = this.pmrem.fromEquirectangular(tex);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.85;

    // Sync cool fill bounce light color with sky zenith
    this.fillLight.color.setHex(zenithHex).lerp(new THREE.Color(0xffffff), 0.35);

    this.vfx?.setAtmosphereTheme(sunHex, 0.34);
  }

  public resize(): void {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    const bloomScale = this.quality === 'high' ? 0.5 : this.quality === 'medium' ? 0.35 : 0.25;
    this.bloomPass.resolution.set(
      Math.max(1, Math.floor(w * bloomScale)),
      Math.max(1, Math.floor(h * bloomScale)),
    );
  }

  public triggerMuzzleFlash(intensityScale = 1.0, colorHex = 0xffae42): void {
    this.muzzleFlashMax = 0.064;
    this.muzzleFlashTimer = this.muzzleFlashMax;
    this.muzzleFlashPeak = 15.0 * intensityScale;
    this.muzzleLight.color.setHex(colorHex);
    this.muzzleLight.intensity = this.muzzleFlashPeak;
  }

  public spawnShellCasing(origin: THREE.Vector3, rightDir: THREE.Vector3, upDir: THREE.Vector3, forwardDir?: THREE.Vector3): void {
    this.vfx.spawnShellCasing(origin, rightDir, upDir, forwardDir);
  }

  public spawnMuzzleSmoke(origin: THREE.Vector3, forward: THREE.Vector3): void {
    this.vfx.spawnMuzzleSmoke(origin, forward);
  }

  public spawnBotMuzzleFlash(pos: THREE.Vector3, playerPos?: THREE.Vector3): void {
    this.vfx.spawnBotMuzzleFlash(pos, playerPos);
  }

  public spawnTracer(from: THREE.Vector3, to: THREE.Vector3, color = 0xffe599, isSniper = false): void {
    this.vfx.spawnTracer(from, to, color, isSniper);
  }

  public spawnSurfaceImpact(pos: THREE.Vector3, normal: THREE.Vector3, material: SurfaceMaterial = 'concrete'): void {
    this.vfx.spawnSurfaceImpact(pos, normal, material);
  }

  public spawnEnemyHit(pos: THREE.Vector3, normal: THREE.Vector3, headshot: boolean, armored: boolean): void {
    this.vfx.spawnEnemyHit(pos, normal, headshot, armored);
  }

  public spawnEliminationBurst(pos: THREE.Vector3, isHostile: boolean): void {
    this.vfx.spawnEliminationBurst(pos, isHostile);
  }

  public spawnGrenadeTrail(pos: THREE.Vector3): void {
    this.vfx.spawnGrenadeTrail(pos);
  }

  public spawnExplosion(pos: THREE.Vector3, playerPos?: THREE.Vector3, scale = 1.0): void {
    this.vfx.spawnExplosion(pos, playerPos, scale);
  }

  public spawnShockwave(pos: THREE.Vector3, color: number, maxScale: number, duration: number): void {
    this.vfx.spawnShockwave(pos, color, maxScale, duration);
  }

  public spawnTelekineticWave(origin: THREE.Vector3, forward: THREE.Vector3): void {
    this.vfx.spawnTelekineticWave(origin, forward);
  }

  public spawnShockwavePulse(origin: THREE.Vector3, forward: THREE.Vector3): void {
    this.vfx.spawnShockwavePulse(origin, forward);
  }

  public spawnDashBurst(pos: THREE.Vector3, dir: THREE.Vector3): void {
    this.vfx.spawnDashBurst(pos, dir);
  }

  public spawnDashTrail(pos: THREE.Vector3, dir: THREE.Vector3): void {
    this.vfx.spawnDashTrail(pos, dir);
  }

  public deployAegisBarrier(position: THREE.Vector3, yaw: number, duration = 6.0): void {
    this.vfx.deployAegisBarrier(position, yaw, duration);
  }

  public raycastAegisBarrier(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist: number,
  ): { point: THREE.Vector3; normal: THREE.Vector3; distance: number } | null {
    return this.vfx.raycastAegisBarrier(origin, dir, maxDist);
  }

  public spawnBarrierImpact(pos: THREE.Vector3, normal: THREE.Vector3): void {
    this.vfx.spawnBarrierImpact(pos, normal);
  }

  public hasActiveBarrier(): boolean {
    return this.vfx.hasActiveBarrier();
  }

  public getBarrierRemaining(): number {
    return this.vfx.getBarrierRemaining();
  }

  public spawnShadowBurst(pos: THREE.Vector3): void {
    this.vfx.spawnShadowBurst(pos);
  }

  public deploySmokeCloud(pos: THREE.Vector3, colorHex = 0x8ea0b2, radius = 4.2, duration = 11.0): void {
    this.vfx.deploySmokeCloud(pos, colorHex, radius, duration);
  }

  public isLineBlockedBySmoke(from: THREE.Vector3, to: THREE.Vector3): boolean {
    return this.vfx.isLineBlockedBySmoke(from, to);
  }

  public deployHazardZone(pos: THREE.Vector3, kind: 'fire' | 'trap', colorHex: number, radius = 4.0, duration = 7.0): void {
    this.vfx.deployHazardZone(pos, kind, colorHex, radius, duration);
  }

  public spawnFlashBurst(pos: THREE.Vector3, colorHex = 0xfff099): void {
    this.vfx.spawnFlashBurst(pos, colorHex);
  }

  public spawnReconPulse(pos: THREE.Vector3, colorHex = 0x4ae8ff): void {
    this.vfx.spawnReconPulse(pos, colorHex);
  }

  public spawnHealAura(pos: THREE.Vector3, colorHex = 0x58e89b): void {
    this.vfx.spawnHealAura(pos, colorHex);
  }

  public spawnOrbitalBeam(pos: THREE.Vector3, colorHex = 0xff8c2b, playerPos?: THREE.Vector3): void {
    this.vfx.spawnOrbitalBeam(pos, colorHex, playerPos);
  }

  public addCameraShake(trauma: number): void {
    this.vfx.addCameraShake(trauma);
  }

  public getCameraShakeOffset(dt: number): { pitch: number; yaw: number; roll: number } {
    return this.vfx.getCameraShakeOffset(dt);
  }

  public updateVfx(dt: number, playerPos?: THREE.Vector3, physics?: PhysicsWorld): void {
    if (playerPos) {
      this.skyDome.position.set(playerPos.x, 0, playerPos.z);

      // Snap directional shadow target to 1m grid near player for crisp non-shimmering shadows
      const sx = Math.round(playerPos.x);
      const sz = Math.round(playerPos.z);
      this.sunLight.target.position.set(sx, 0, sz);
      this.sunLight.position.set(sx + this.sunOffset.x, this.sunOffset.y, sz + this.sunOffset.z);
    }

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
      const t = this.muzzleFlashTimer / this.muzzleFlashMax;
      this.muzzleLight.intensity = this.muzzleFlashPeak * t * t;
    }

    if (this.shieldMesh.visible) {
      const mat = this.shieldMesh.material as THREE.MeshBasicMaterial;
      if (mat.map) {
        mat.map.offset.y = (mat.map.offset.y + dt * 0.45) % 1;
      }
    }

    this.vfx.update(dt, physics);
  }

  public clearVfx(): void {
    this.vfx.clear();
    this.muzzleFlashTimer = 0;
    this.muzzleLight.intensity = 0;
  }

  public render(): void {
    this.composer.render();
  }
}
