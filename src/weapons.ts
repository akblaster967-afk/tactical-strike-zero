import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WeaponCategory, WeaponId, WeaponSkinId, WeaponSpec } from './types';
import { createViewmodelMuzzleFlash } from './vfx';

export interface WeaponSkinSpec {
  id: WeaponSkinId;
  name: string;
  metalColor: number;
  polymerColor: number;
  accentColor: number;
  metalness: number;
  roughness: number;
  swatch: string;
}

export const WEAPON_SKINS: WeaponSkinSpec[] = [
  {
    id: 'factory',
    name: 'Standard Issue',
    metalColor: 0x3b424a,
    polymerColor: 0x262a2e,
    accentColor: 0x5c646c,
    metalness: 0.7,
    roughness: 0.36,
    swatch: '#525a64',
  },
  {
    id: 'obsidian',
    name: 'Obsidian Carbon',
    metalColor: 0x181a1f,
    polymerColor: 0x101216,
    accentColor: 0xc8322c,
    metalness: 0.78,
    roughness: 0.28,
    swatch: '#1c1f26',
  },
  {
    id: 'arctic',
    name: 'Arctic Frost',
    metalColor: 0xd2dce6,
    polymerColor: 0x5c6d7e,
    accentColor: 0x76c4f0,
    metalness: 0.55,
    roughness: 0.34,
    swatch: '#cdd8e4',
  },
  {
    id: 'cobalt',
    name: 'Cobalt Pulse',
    metalColor: 0x234c78,
    polymerColor: 0x1a2838,
    accentColor: 0x4ae0ff,
    metalness: 0.84,
    roughness: 0.26,
    swatch: '#2a6cb0',
  },
  {
    id: 'auric',
    name: 'Auric Sovereign',
    metalColor: 0xc89b3c,
    polymerColor: 0x26201a,
    accentColor: 0xf4d478,
    metalness: 0.9,
    roughness: 0.24,
    swatch: '#d4a843',
  },
  {
    id: 'hazard',
    name: 'Hazard Industrial',
    metalColor: 0xd98a26,
    polymerColor: 0x242628,
    accentColor: 0xf0c248,
    metalness: 0.62,
    roughness: 0.38,
    swatch: '#d98a26',
  },
];

export const WEAPON_LIST: WeaponSpec[] = [
  // 0: MELEE
  {
    id: 'knife',
    slot: 0,
    name: 'K-9 TACTICAL KNIFE',
    shortName: 'K-9 KNIFE',
    category: 'melee',
    cost: 0,
    modelFile: 'procedural:knife',
    sfx: 'knife_swing',
    damage: 55,
    altDamage: 115,
    headshotMult: 1.5,
    falloffStart: 3.0,
    falloffEnd: 3.2,
    minDamageMult: 1.0,
    penetrationPower: 0,
    fireRate: 2.6,
    magSize: 0,
    maxReserve: 0,
    reloadTime: 0.1,
    spread: 0,
    recoilPitch: 0,
    recoilYaw: 0,
    sprayPattern: [[0, 0]],
    pellets: 1,
    automatic: false,
    range: 2.9,
    moveSpeedMult: 1.14,
    alertRadius: 6,
    muzzleZ: -0.25,
  },
  // 1: SIDEARMS
  {
    id: 'pistol',
    slot: 1,
    name: 'M9-X CLASSIC SIDEARM',
    shortName: 'M9-X',
    category: 'sidearm',
    cost: 0,
    modelFile: 'assets/models/weapon_pistol.glb',
    sfx: 'pistol',
    damage: 28,
    headshotMult: 2.4,
    falloffStart: 22,
    falloffEnd: 52,
    minDamageMult: 0.65,
    penetrationPower: 1,
    fireRate: 6.2,
    magSize: 15,
    maxReserve: 75,
    reloadTime: 1.25,
    spread: 0.011,
    recoilPitch: 0.017,
    recoilYaw: 0.005,
    sprayPattern: [
      [0.014, 0.0],
      [0.017, 0.003],
      [0.020, -0.004],
      [0.022, 0.005],
      [0.024, -0.005],
    ],
    pellets: 1,
    automatic: false,
    range: 75,
    moveSpeedMult: 1.03,
    alertRadius: 34,
    muzzleZ: -0.24,
  },
  {
    id: 'revolver',
    slot: 2,
    name: 'REX-44 HEAVY REVOLVER',
    shortName: 'REX-44',
    category: 'sidearm',
    cost: 800,
    modelFile: 'assets/models/weapon_pistol.glb',
    sfx: 'revolver',
    damage: 58,
    headshotMult: 2.6,
    falloffStart: 28,
    falloffEnd: 65,
    minDamageMult: 0.72,
    penetrationPower: 3,
    fireRate: 2.2,
    magSize: 6,
    maxReserve: 30,
    reloadTime: 1.85,
    spread: 0.006,
    recoilPitch: 0.044,
    recoilYaw: 0.007,
    sprayPattern: [
      [0.040, 0.0],
      [0.046, 0.006],
      [0.048, -0.006],
    ],
    pellets: 1,
    automatic: false,
    range: 95,
    adsFov: 64,
    moveSpeedMult: 1.0,
    alertRadius: 46,
    muzzleZ: -0.34,
  },
  // 3-4: SMGs
  {
    id: 'smg',
    slot: 3,
    name: 'VIPER-7 COMPACT SMG',
    shortName: 'VIPER-7',
    category: 'smg',
    cost: 1400,
    modelFile: 'assets/models/weapon_smg.glb',
    sfx: 'smg',
    damage: 21,
    headshotMult: 2.1,
    falloffStart: 18,
    falloffEnd: 46,
    minDamageMult: 0.58,
    penetrationPower: 1,
    fireRate: 13.8,
    magSize: 35,
    maxReserve: 175,
    reloadTime: 1.4,
    spread: 0.022,
    recoilPitch: 0.011,
    recoilYaw: 0.008,
    sprayPattern: [
      [0.009, 0.0],
      [0.011, 0.003],
      [0.012, 0.005],
      [0.013, 0.006],
      [0.011, -0.004],
      [0.009, -0.008],
      [0.007, -0.009],
      [0.006, 0.007],
      [0.006, 0.010],
      [0.005, -0.008],
    ],
    pellets: 1,
    automatic: true,
    range: 68,
    adsFov: 64,
    moveSpeedMult: 1.02,
    alertRadius: 34,
    muzzleZ: -0.39,
  },
  {
    id: 'smg_suppressed',
    slot: 4,
    name: 'WRAITH-9 SUPPRESSED SMG',
    shortName: 'WRAITH-9',
    category: 'smg',
    cost: 1800,
    modelFile: 'assets/models/weapon_smg.glb',
    sfx: 'smg_suppressed',
    damage: 25,
    headshotMult: 2.25,
    falloffStart: 22,
    falloffEnd: 52,
    minDamageMult: 0.65,
    penetrationPower: 1,
    fireRate: 11.4,
    magSize: 30,
    maxReserve: 150,
    reloadTime: 1.45,
    spread: 0.015,
    recoilPitch: 0.009,
    recoilYaw: 0.005,
    sprayPattern: [
      [0.007, 0.0],
      [0.009, 0.002],
      [0.010, 0.003],
      [0.010, -0.003],
      [0.008, -0.005],
      [0.006, 0.005],
      [0.005, 0.006],
      [0.005, -0.006],
    ],
    pellets: 1,
    automatic: true,
    range: 76,
    adsFov: 60,
    moveSpeedMult: 1.01,
    alertRadius: 15, // Suppressed!
    muzzleZ: -0.49,
  },
  // 5-6: SHOTGUNS
  {
    id: 'shotgun',
    slot: 5,
    name: 'BREACHER-12 PUMP SHOTGUN',
    shortName: 'BREACHER-12',
    category: 'shotgun',
    cost: 1850,
    modelFile: 'assets/models/weapon_shotgun.glb',
    sfx: 'shotgun',
    damage: 22,
    headshotMult: 1.75,
    falloffStart: 10,
    falloffEnd: 26,
    minDamageMult: 0.35,
    penetrationPower: 1,
    fireRate: 1.35,
    magSize: 6,
    maxReserve: 36,
    reloadTime: 1.9,
    spread: 0.062,
    recoilPitch: 0.048,
    recoilYaw: 0.012,
    sprayPattern: [
      [0.046, 0.0],
      [0.050, 0.008],
      [0.050, -0.008],
    ],
    pellets: 7,
    automatic: false,
    range: 36,
    moveSpeedMult: 0.97,
    alertRadius: 46,
    muzzleZ: -0.60,
  },
  {
    id: 'auto_shotgun',
    slot: 6,
    name: 'CYCLONE-12 AUTO SHOTGUN',
    shortName: 'CYCLONE-12',
    category: 'shotgun',
    cost: 2300,
    modelFile: 'assets/models/weapon_shotgun.glb',
    sfx: 'auto_shotgun',
    damage: 16,
    headshotMult: 1.6,
    falloffStart: 8,
    falloffEnd: 22,
    minDamageMult: 0.35,
    penetrationPower: 1,
    fireRate: 3.4,
    magSize: 10,
    maxReserve: 50,
    reloadTime: 2.15,
    spread: 0.074,
    recoilPitch: 0.036,
    recoilYaw: 0.014,
    sprayPattern: [
      [0.032, 0.0],
      [0.036, 0.010],
      [0.038, -0.012],
      [0.034, 0.014],
    ],
    pellets: 6,
    automatic: true,
    range: 32,
    moveSpeedMult: 0.94,
    alertRadius: 46,
    muzzleZ: -0.62,
  },
  // 7-8: ASSAULT RIFLES
  {
    id: 'rifle',
    slot: 7,
    name: 'VX-47 HEAVY ASSAULT RIFLE',
    shortName: 'VX-47',
    category: 'rifle',
    cost: 2900,
    modelFile: 'assets/models/weapon_rifle.glb',
    sfx: 'rifle',
    damage: 38,
    headshotMult: 2.6,
    falloffStart: 36,
    falloffEnd: 85,
    minDamageMult: 0.82,
    penetrationPower: 2,
    fireRate: 9.2,
    magSize: 30,
    maxReserve: 150,
    reloadTime: 1.65,
    spread: 0.012,
    recoilPitch: 0.014,
    recoilYaw: 0.008,
    // Classic learnable tactical T-shaped spray pattern
    sprayPattern: [
      [0.012, 0.0],
      [0.015, 0.001],
      [0.018, 0.002],
      [0.019, -0.002],
      [0.016, 0.005],
      [0.013, 0.009],
      [0.008, 0.012],
      [0.005, 0.011],
      [0.004, -0.010],
      [0.004, -0.013],
      [0.003, -0.012],
      [0.003, 0.010],
      [0.003, 0.012],
    ],
    pellets: 1,
    automatic: true,
    range: 105,
    adsFov: 58,
    moveSpeedMult: 0.96,
    alertRadius: 42,
    muzzleZ: -0.60,
  },
  {
    id: 'precision_rifle',
    slot: 8,
    name: 'PULSE-55 PRECISION RIFLE',
    shortName: 'PULSE-55',
    category: 'rifle',
    cost: 2700,
    modelFile: 'assets/models/weapon_rifle.glb',
    sfx: 'precision_rifle',
    damage: 33,
    headshotMult: 2.5,
    falloffStart: 42,
    falloffEnd: 95,
    minDamageMult: 0.86,
    penetrationPower: 2,
    fireRate: 12.0, // Rapid 3-round burst cadence
    burstCount: 3,
    magSize: 24,
    maxReserve: 120,
    reloadTime: 1.55,
    spread: 0.007,
    recoilPitch: 0.010,
    recoilYaw: 0.003,
    sprayPattern: [
      [0.008, 0.0],
      [0.010, 0.0015],
      [0.012, -0.0015],
    ],
    pellets: 1,
    automatic: false,
    range: 115,
    adsFov: 50,
    moveSpeedMult: 0.97,
    alertRadius: 38,
    muzzleZ: -0.64,
  },
  // 9-10: SNIPER RIFLES
  {
    id: 'sniper',
    slot: 9,
    name: 'KESTREL-90 BOLT SNIPER',
    shortName: 'KESTREL-90',
    category: 'sniper',
    cost: 4700,
    modelFile: 'assets/models/weapon_sniper.glb',
    sfx: 'sniper',
    damage: 125,
    headshotMult: 2.6,
    falloffStart: 120,
    falloffEnd: 150,
    minDamageMult: 1.0,
    penetrationPower: 3,
    fireRate: 0.95,
    magSize: 5,
    maxReserve: 25,
    reloadTime: 2.15,
    spread: 0.0015,
    recoilPitch: 0.058,
    recoilYaw: 0.010,
    sprayPattern: [[0.056, 0.0]],
    pellets: 1,
    automatic: false,
    range: 150,
    zoomFov: 24,
    moveSpeedMult: 0.90,
    alertRadius: 56,
    muzzleZ: -0.78,
  },
  {
    id: 'marksman',
    slot: 10,
    name: 'TALON-76 MARKSMAN DMR',
    shortName: 'TALON-76',
    category: 'sniper',
    cost: 3400,
    modelFile: 'assets/models/weapon_sniper.glb',
    sfx: 'marksman',
    damage: 64,
    headshotMult: 2.4,
    falloffStart: 75,
    falloffEnd: 135,
    minDamageMult: 0.9,
    penetrationPower: 3,
    fireRate: 3.2,
    magSize: 12,
    maxReserve: 60,
    reloadTime: 1.9,
    spread: 0.0035,
    recoilPitch: 0.032,
    recoilYaw: 0.006,
    sprayPattern: [
      [0.028, 0.0],
      [0.032, 0.004],
      [0.034, -0.004],
      [0.034, 0.005],
    ],
    pellets: 1,
    automatic: false,
    range: 135,
    zoomFov: 38,
    moveSpeedMult: 0.93,
    alertRadius: 48,
    muzzleZ: -0.74,
  },
  // 11: MACHINE GUNS
  {
    id: 'lmg',
    slot: 11,
    name: 'TITAN-240 LIGHT MACHINE GUN',
    shortName: 'TITAN-240',
    category: 'lmg',
    cost: 3600,
    modelFile: 'assets/models/weapon_rifle.glb',
    sfx: 'lmg',
    damage: 32,
    headshotMult: 2.1,
    falloffStart: 32,
    falloffEnd: 80,
    minDamageMult: 0.78,
    penetrationPower: 3,
    fireRate: 11.2,
    magSize: 80,
    maxReserve: 240,
    reloadTime: 2.75,
    spread: 0.020,
    recoilPitch: 0.013,
    recoilYaw: 0.010,
    sprayPattern: [
      [0.015, 0.0],
      [0.016, 0.004],
      [0.014, -0.005],
      [0.012, 0.008],
      [0.010, -0.009],
      [0.008, 0.009],
      [0.006, -0.008],
      [0.005, 0.007],
      [0.005, -0.007],
    ],
    pellets: 1,
    automatic: true,
    range: 100,
    adsFov: 60,
    moveSpeedMult: 0.87,
    alertRadius: 50,
    muzzleZ: -0.68,
  },
];

export interface WeaponAmmoState {
  mag: number;
  reserve: number;
}

export interface ActiveGrenade {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  fuse: number;
}

interface WeaponRigParts {
  slide?: { obj: THREE.Object3D; baseZ: number };
  chargeHandle?: { obj: THREE.Object3D; baseZ: number };
  pump?: { obj: THREE.Object3D; baseZ: number };
  leftHand?: { obj: THREE.Object3D; baseZ: number };
  boltStem?: { obj: THREE.Object3D; basePos: THREE.Vector3; baseRotZ: number };
  boltKnob?: { obj: THREE.Object3D; basePos: THREE.Vector3 };
  mags: { obj: THREE.Object3D; baseY: number; baseZ: number }[];
  skinMetals: THREE.MeshStandardMaterial[];
  skinPolymers: THREE.MeshStandardMaterial[];
  skinAccents: THREE.MeshStandardMaterial[];
}

function createBrushedMetalBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 114 + Math.floor(Math.sin(y * 0.7) * 8 + (Math.random() - 0.5) * 24);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createPolymerGripBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const bright = ((x + y) / 4) % 2 === 0 ? 168 : 92;
      ctx.fillStyle = `rgb(${bright},${bright},${bright})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex;
}

function isPrimaryCategory(cat: WeaponCategory): boolean {
  return cat !== 'melee' && cat !== 'sidearm';
}

export class WeaponSystem {
  public currentIndex = 7; // Default VX-47 in non-economy modes
  public ammo: WeaponAmmoState[] = [];
  public ownedWeapons = new Set<WeaponId>(WEAPON_LIST.map((w) => w.id));
  public activeSkin: WeaponSkinId = 'factory';
  public fireCooldown = 0;
  public reloadTimer = 0;
  public currentReloadDuration = 1.5;
  public switchTimer = 0;
  public isScoped = false; // Full sniper scope overlay
  public isAds = false; // 3D optic ADS zoom
  public adsBlend = 0; // 0..1 smooth transition
  public grenadesLeft = 2;
  public activeGrenades: ActiveGrenade[] = [];
  public crosshairRecoil = 0;

  // Predictable spray pattern & burst tracking
  public sprayShotIndex = 0;
  private sprayResetTimer = 0;
  public burstShotsQueued = 0;
  private burstIntervalTimer = 0;

  // Melee slash / heavy stab animation state
  private meleeAnimTimer = 0;
  private meleeAnimDuration = 0.34;
  private meleeIsHeavy = false;

  // Weapon Inspect state (Y or I key)
  public inspectTimer = 0;
  private readonly inspectDuration = 2.55;

  public viewmodelRoot = new THREE.Group();
  private models = new Map<WeaponId, THREE.Group>();
  private rigs = new Map<WeaponId, WeaponRigParts>();
  private muzzleFlashMesh: THREE.Group;
  private muzzleFlashTimer = 0;
  private recoilKickZ = 0;
  private recoilKickPitch = 0;
  private recoilKickRoll = 0;
  private actionCycleTimer = 0;
  private actionCycleDuration = 0.25;
  private bobPhase = 0;
  private swayX = 0;
  private swayY = 0;
  private strafeRoll = 0;
  private sprintBlend = 0;
  private wasGrounded = true;
  private landDip = 0;

  private metalBumpTex: THREE.CanvasTexture;
  private polymerBumpTex: THREE.CanvasTexture;

  constructor(camera: THREE.PerspectiveCamera) {
    this.viewmodelRoot.position.set(0.22, -0.21, -0.34);
    camera.add(this.viewmodelRoot);

    this.metalBumpTex = createBrushedMetalBumpTexture();
    this.polymerBumpTex = createPolymerGripBumpTexture();

    this.muzzleFlashMesh = this.createMuzzleFlashMesh();
    this.muzzleFlashMesh.visible = false;
    this.viewmodelRoot.add(this.muzzleFlashMesh);

    this.resetAmmo();
    this.loadModels();
  }

  private createMuzzleFlashMesh(): THREE.Group {
    return createViewmodelMuzzleFlash();
  }

  public unlockAllWeapons(): void {
    this.ownedWeapons = new Set<WeaponId>(WEAPON_LIST.map((w) => w.id));
  }

  public resetEconomyLoadout(): void {
    this.ownedWeapons = new Set<WeaponId>(['knife', 'pistol']);
    this.ammo = WEAPON_LIST.map((w) => ({ mag: w.magSize, reserve: w.maxReserve }));
    this.currentIndex = WEAPON_LIST.findIndex((w) => w.id === 'pistol');
    this.resetTransientState();
    this.grenadesLeft = 1;
    this.updateVisibleModel();
  }

  public resetForNextRound(survived: boolean): void {
    if (!survived) {
      this.ownedWeapons = new Set<WeaponId>(['knife', 'pistol']);
      this.currentIndex = WEAPON_LIST.findIndex((w) => w.id === 'pistol');
    } else {
      this.ownedWeapons.add('knife');
      this.ownedWeapons.add('pistol');
    }
    this.ammo = WEAPON_LIST.map((w) => ({ mag: w.magSize, reserve: w.maxReserve }));
    this.resetTransientState();
    this.grenadesLeft = Math.max(1, this.grenadesLeft);
    this.updateVisibleModel();
  }

  private resetTransientState(): void {
    this.fireCooldown = 0;
    this.reloadTimer = 0;
    this.switchTimer = 0;
    this.inspectTimer = 0;
    this.meleeAnimTimer = 0;
    this.burstShotsQueued = 0;
    this.sprayShotIndex = 0;
    this.sprayResetTimer = 0;
    this.isScoped = false;
    this.isAds = false;
    this.adsBlend = 0;
    this.crosshairRecoil = 0;
  }

  public grantAndEquipWeapon(id: WeaponId): void {
    this.ownedWeapons.add(id);
    const idx = WEAPON_LIST.findIndex((w) => w.id === id);
    if (idx >= 0) {
      this.ammo[idx] = { mag: WEAPON_LIST[idx].magSize, reserve: WEAPON_LIST[idx].maxReserve };
      this.currentIndex = idx;
      this.resetTransientState();
      this.switchTimer = 0.28;
      this.updateVisibleModel();
    }
  }

  public equipWeaponById(id: WeaponId): boolean {
    if (!this.ownedWeapons.has(id)) return false;
    const idx = WEAPON_LIST.findIndex((w) => w.id === id);
    if (idx < 0) return false;
    return this.switchWeapon(idx);
  }

  public isOwned(id: WeaponId): boolean {
    return this.ownedWeapons.has(id);
  }

  public resetAmmo(): void {
    this.ammo = WEAPON_LIST.map((w) => ({ mag: w.magSize, reserve: w.maxReserve }));
    this.currentIndex = this.ownedWeapons.has('rifle')
      ? WEAPON_LIST.findIndex((w) => w.id === 'rifle')
      : WEAPON_LIST.findIndex((w) => w.id === 'pistol');
    this.resetTransientState();
    this.grenadesLeft = 3;
    this.updateVisibleModel();
  }

  public refillAmmo(): void {
    WEAPON_LIST.forEach((w, idx) => {
      this.ammo[idx].reserve = Math.min(w.maxReserve, this.ammo[idx].reserve + w.magSize * 2);
    });
    this.grenadesLeft = Math.min(3, this.grenadesLeft + 1);
  }

  public setWeaponSkin(skinId: WeaponSkinId): void {
    this.activeSkin = skinId;
    const skin = WEAPON_SKINS.find((s) => s.id === skinId) || WEAPON_SKINS[0];
    for (const rig of this.rigs.values()) {
      for (const m of rig.skinMetals) {
        m.color.setHex(skin.metalColor);
        m.metalness = skin.metalness;
        m.roughness = skin.roughness;
        m.needsUpdate = true;
      }
      for (const p of rig.skinPolymers) {
        p.color.setHex(skin.polymerColor);
        p.needsUpdate = true;
      }
      for (const a of rig.skinAccents) {
        a.color.setHex(skin.accentColor);
        a.needsUpdate = true;
      }
    }
  }

  public startInspect(): boolean {
    if (this.reloadTimer > 0 || this.switchTimer > 0 || this.isScoped || this.meleeAnimTimer > 0) return false;
    this.inspectTimer = this.inspectDuration;
    return true;
  }

  public cancelInspect(): void {
    this.inspectTimer = 0;
  }

  public isInspecting(): boolean {
    return this.inspectTimer > 0;
  }

  public getTargetZoomFov(): number | undefined {
    const spec = this.getSpec();
    if (this.isScoped && spec.zoomFov !== undefined) return spec.zoomFov;
    if (this.isAds && spec.adsFov !== undefined) return spec.adsFov;
    return undefined;
  }

  public getDamageAtDistance(spec: WeaponSpec, distance: number, headshot: boolean): number {
    let mult = 1.0;
    if (distance > spec.falloffStart && spec.falloffEnd > spec.falloffStart) {
      const t = Math.min(1, (distance - spec.falloffStart) / (spec.falloffEnd - spec.falloffStart));
      mult = 1 - t * (1 - spec.minDamageMult);
    }
    const base = spec.damage * mult;
    return headshot ? base * spec.headshotMult : base;
  }

  private buildKnifeViewmodel(): { group: THREE.Group; rig: WeaponRigParts } {
    const group = new THREE.Group();
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xbac4ce,
      metalness: 0.88,
      roughness: 0.24,
      bumpMap: this.metalBumpTex,
      bumpScale: 0.002,
      envMapIntensity: 1.15,
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0xe6eef6,
      metalness: 0.94,
      roughness: 0.14,
      envMapIntensity: 1.35,
    });
    const handleMat = new THREE.MeshStandardMaterial({
      color: 0x22262b,
      metalness: 0.12,
      roughness: 0.72,
      bumpMap: this.polymerBumpTex,
      bumpScale: 0.005,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xd4a843,
      metalness: 0.75,
      roughness: 0.32,
    });
    const gloveMat = new THREE.MeshStandardMaterial({
      color: 0x26292d,
      roughness: 0.78,
      metalness: 0.08,
      bumpMap: this.polymerBumpTex,
      bumpScale: 0.004,
    });
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0x303840,
      roughness: 0.85,
      metalness: 0.05,
    });

    const knifePivot = new THREE.Group();
    knifePivot.position.set(-0.02, -0.02, -0.04);
    knifePivot.rotation.set(0.24, 0.32, 0.18);

    // Handle + pommel + tactical guard
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.032, 0.13), handleMat);
    handle.position.set(0, 0, 0.04);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.018, 0.014), accentMat);
    guard.position.set(0, 0.002, -0.028);
    const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.034, 0.022), accentMat);
    pommel.position.set(0, 0, 0.11);

    // Tanto blade spine + gleaming bevel edge
    const bladeBody = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.028, 0.185), bladeMat);
    bladeBody.position.set(0, 0.004, -0.125);
    const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.055, 4), edgeMat);
    bladeTip.rotation.x = -Math.PI * 0.5;
    bladeTip.rotation.z = Math.PI * 0.25;
    bladeTip.scale.set(0.32, 1.0, 1.0);
    bladeTip.position.set(0, 0.004, -0.242);
    const bladeEdge = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.009, 0.185), edgeMat);
    bladeEdge.position.set(0, -0.011, -0.125);

    // Gloved right hand & forearm
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.068, 0.088), gloveMat);
    hand.position.set(0.008, -0.01, 0.045);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.32, 10), sleeveMat);
    arm.rotation.x = Math.PI * 0.44;
    arm.position.set(0.055, -0.095, 0.21);

    knifePivot.add(handle, guard, pommel, bladeBody, bladeTip, bladeEdge, hand, arm);
    group.add(knifePivot);

    const rig: WeaponRigParts = {
      mags: [],
      skinMetals: [bladeMat],
      skinPolymers: [handleMat],
      skinAccents: [accentMat],
    };
    return { group, rig };
  }

  private addVariantAttachments(id: WeaponId, sceneRoot: THREE.Object3D, rig: WeaponRigParts): void {
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x3b424a,
      metalness: 0.72,
      roughness: 0.34,
      bumpMap: this.metalBumpTex,
      bumpScale: 0.003,
      envMapIntensity: 0.92,
    });
    const polyMat = new THREE.MeshStandardMaterial({
      color: 0x24282e,
      metalness: 0.14,
      roughness: 0.65,
      bumpMap: this.polymerBumpTex,
      bumpScale: 0.004,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xd4a843,
      metalness: 0.72,
      roughness: 0.32,
    });

    rig.skinMetals.push(metalMat);
    rig.skinPolymers.push(polyMat);
    rig.skinAccents.push(accentMat);

    if (id === 'revolver') {
      // Elongated heavy vented barrel + revolving 6-chamber cylinder
      const extBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.036, 0.14), metalMat);
      extBarrel.position.set(0, 0.022, -0.25);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.068, 12), accentMat);
      cyl.rotation.x = Math.PI * 0.5;
      cyl.position.set(0, 0.012, -0.08);
      sceneRoot.add(extBarrel, cyl);
    } else if (id === 'smg_suppressed') {
      // Extended matte tactical suppressor + cyan-accented reflex hood
      const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 12), polyMat);
      sup.rotation.x = Math.PI * 0.5;
      sup.position.set(0, 0.016, -0.39);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.028, 12), accentMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(0, 0.016, -0.29);
      sceneRoot.add(sup, collar);
    } else if (id === 'auto_shotgun') {
      // High-capacity tactical drum mag + perforated heat shield
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.056, 16), polyMat);
      drum.rotation.x = Math.PI * 0.5;
      drum.position.set(0, -0.052, -0.14);
      const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.036, 0.34), metalMat);
      shroud.position.set(0, 0.024, -0.34);
      sceneRoot.add(drum, shroud);
    } else if (id === 'precision_rifle') {
      // Tactical magnified optic housing + extended precision barrel tip
      const opticTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.14, 12), metalMat);
      opticTube.rotation.x = Math.PI * 0.5;
      opticTube.position.set(0, 0.084, -0.04);
      const muzzleComp = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.08, 10), accentMat);
      muzzleComp.rotation.x = Math.PI * 0.5;
      muzzleComp.position.set(0, 0.016, -0.60);
      sceneRoot.add(opticTube, muzzleComp);
    } else if (id === 'marksman') {
      // Shorter DMR rail shroud + side tactical rangefinder box
      const rangefinder = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.026, 0.085), accentMat);
      rangefinder.position.set(-0.034, 0.032, -0.26);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.016, 0.28), metalMat);
      rail.position.set(0, 0.046, -0.28);
      sceneRoot.add(rangefinder, rail);
    } else if (id === 'lmg') {
      // Heavy 80-round ammo box drum + vented cooling barrel shroud + folding bipod
      const ammoBox = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.125, 0.095), polyMat);
      ammoBox.position.set(0.018, -0.095, -0.10);
      const ammoStripe = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.022, 0.098), accentMat);
      ammoStripe.position.set(0.018, -0.075, -0.10);
      const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.34, 12), metalMat);
      shroud.rotation.x = Math.PI * 0.5;
      shroud.position.set(0, 0.016, -0.44);
      const bipodL = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), metalMat);
      bipodL.rotation.x = Math.PI * 0.5;
      bipodL.position.set(-0.032, -0.026, -0.46);
      const bipodR = bipodL.clone();
      bipodR.position.x = 0.032;
      sceneRoot.add(ammoBox, ammoStripe, shroud, bipodL, bipodR);
    }
  }

  private enhanceWeaponMaterialsAndRig(id: WeaponId, root: THREE.Object3D): WeaponRigParts {
    const rig: WeaponRigParts = {
      mags: [],
      skinMetals: [],
      skinPolymers: [],
      skinAccents: [],
    };

    root.traverse((obj) => {
      if (obj.name === 'Slide') {
        rig.slide = { obj, baseZ: obj.position.z };
      } else if (obj.name === 'ChargeHandle') {
        rig.chargeHandle = { obj, baseZ: obj.position.z };
      } else if (obj.name === 'PumpForend') {
        rig.pump = { obj, baseZ: obj.position.z };
      } else if (obj.name === 'FP_HandL') {
        rig.leftHand = { obj, baseZ: obj.position.z };
      } else if (obj.name === 'BoltStem') {
        rig.boltStem = { obj, basePos: obj.position.clone(), baseRotZ: obj.rotation.z };
      } else if (obj.name === 'BoltKnob') {
        rig.boltKnob = { obj, basePos: obj.position.clone() };
      } else if (
        obj.name === 'MagUpper' ||
        obj.name === 'MagLower' ||
        obj.name === 'BoxMag' ||
        obj.name === 'ExtMag'
      ) {
        rig.mags.push({ obj, baseY: obj.position.y, baseZ: obj.position.z });
      }

      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const origMat = mesh.material as THREE.MeshStandardMaterial;
        if (!origMat || !origMat.isMeshStandardMaterial) return;
        const mat = origMat.clone();
        mesh.material = mat;

        const name = (mat.name || '').toLowerCase();
        mat.envMapIntensity = 0.85;

        if (name.includes('dot') || name.includes('reticle') || name.includes('tritium')) {
          mat.emissiveIntensity = Math.max(mat.emissiveIntensity || 1.2, 2.2);
          mat.roughness = 0.2;
        } else if (name.includes('lens')) {
          mat.metalness = 0.92;
          mat.roughness = 0.08;
          mat.envMapIntensity = 1.6;
        } else if (name.includes('brass')) {
          mat.metalness = 0.94;
          mat.roughness = 0.24;
          mat.bumpMap = this.metalBumpTex;
          mat.bumpScale = 0.002;
        } else if (name.includes('glove') || name.includes('sleeve')) {
          mat.metalness = 0.08;
          mat.roughness = 0.78;
          mat.bumpMap = this.polymerBumpTex;
          mat.bumpScale = 0.004;
        } else if (
          name.includes('metal') ||
          name.includes('steel') ||
          name.includes('slide') ||
          name.includes('barrel') ||
          name.includes('body')
        ) {
          mat.metalness = Math.max(mat.metalness, 0.68);
          mat.roughness = Math.max(0.32, Math.min(mat.roughness, 0.42));
          mat.bumpMap = this.metalBumpTex;
          mat.bumpScale = 0.003;
          mat.envMapIntensity = 0.92;
          rig.skinMetals.push(mat);
        } else if (
          name.includes('poly') ||
          name.includes('frame') ||
          name.includes('tan') ||
          name.includes('olive')
        ) {
          mat.metalness = Math.min(mat.metalness, 0.14);
          mat.roughness = Math.max(mat.roughness, 0.62);
          mat.bumpMap = this.polymerBumpTex;
          mat.bumpScale = 0.004;
          rig.skinPolymers.push(mat);
        }
        mat.needsUpdate = true;
      }
    });

    this.addVariantAttachments(id, root, rig);
    this.rigs.set(id, rig);
    return rig;
  }

  private async loadModels(): Promise<void> {
    const loader = new GLTFLoader();
    // Cache base GLB promises so variant weapons reuse the same fetched file
    const glbCache = new Map<string, Promise<THREE.Group>>();
    const loadGlb = (file: string): Promise<THREE.Group> => {
      if (!glbCache.has(file)) {
        glbCache.set(
          file,
          loader.loadAsync(file).then((g) => g.scene),
        );
      }
      return glbCache.get(file)!;
    };

    await Promise.all(
      WEAPON_LIST.map(async (w) => {
        if (w.modelFile === 'procedural:knife') {
          const { group, rig } = this.buildKnifeViewmodel();
          group.visible = w.slot === this.currentIndex;
          this.rigs.set(w.id, rig);
          this.models.set(w.id, group);
          this.viewmodelRoot.add(group);
          return;
        }

        try {
          const baseScene = await loadGlb(w.modelFile);
          const clone = baseScene.clone(true);
          const group = new THREE.Group();
          group.add(clone);
          this.enhanceWeaponMaterialsAndRig(w.id, clone);
          group.visible = w.slot === this.currentIndex;
          this.models.set(w.id, group);
          this.viewmodelRoot.add(group);
        } catch {
          const fallback = new THREE.Group();
          const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.06, 0.09, 0.44),
            new THREE.MeshStandardMaterial({ color: 0x2a3038, metalness: 0.75, roughness: 0.35 }),
          );
          fallback.add(mesh);
          fallback.visible = w.slot === this.currentIndex;
          this.models.set(w.id, fallback);
          this.viewmodelRoot.add(fallback);
        }
      }),
    );

    if (this.activeSkin !== 'factory') {
      this.setWeaponSkin(this.activeSkin);
    }
    this.updateVisibleModel();
  }

  private updateVisibleModel(): void {
    const spec = this.getSpec();
    for (const [id, grp] of this.models.entries()) {
      grp.visible = id === spec.id && !this.isScoped;
    }
    this.muzzleFlashMesh.position.set(0, 0.022, spec.muzzleZ);
  }

  public getSpec(): WeaponSpec {
    return WEAPON_LIST[this.currentIndex];
  }

  public getAmmo(): WeaponAmmoState {
    return this.ammo[this.currentIndex];
  }

  public switchWeapon(index: number): boolean {
    if (index < 0 || index >= WEAPON_LIST.length || index === this.currentIndex) return false;
    const target = WEAPON_LIST[index];
    if (!this.ownedWeapons.has(target.id)) return false;
    this.currentIndex = index;
    this.resetTransientState();
    this.switchTimer = target.category === 'melee' ? 0.18 : 0.28;
    this.actionCycleTimer = 0;
    this.updateVisibleModel();
    return true;
  }

  /**
   * Tactical number key switching:
   * 1 = Primary (cycles owned primaries), 2 = Sidearm (cycles owned sidearms),
   * 3 = Tactical Knife, 4 = Heavy/Special cycle, 5 = Next owned weapon
   */
  public switchCategorySlot(keySlot: number): boolean {
    if (keySlot === 3) {
      return this.equipWeaponById('knife');
    }
    if (keySlot === 2) {
      const sidearms = WEAPON_LIST
        .map((w, idx) => (w.category === 'sidearm' && this.ownedWeapons.has(w.id) ? idx : -1))
        .filter((idx) => idx >= 0);
      if (sidearms.length === 0) return false;
      const curPos = sidearms.indexOf(this.currentIndex);
      const nextIdx = curPos >= 0 ? sidearms[(curPos + 1) % sidearms.length] : sidearms[sidearms.length - 1];
      return this.switchWeapon(nextIdx);
    }
    if (keySlot === 1) {
      const primaries = WEAPON_LIST
        .map((w, idx) => (isPrimaryCategory(w.category) && this.ownedWeapons.has(w.id) ? idx : -1))
        .filter((idx) => idx >= 0);
      if (primaries.length === 0) return false;
      const curPos = primaries.indexOf(this.currentIndex);
      const nextIdx = curPos >= 0 ? primaries[(curPos + 1) % primaries.length] : primaries[primaries.length - 1];
      return this.switchWeapon(nextIdx);
    }
    return this.cycleOwnedWeapon(1);
  }

  public cycleOwnedWeapon(delta: number): boolean {
    const ownedIndices = WEAPON_LIST
      .map((w, idx) => (this.ownedWeapons.has(w.id) ? idx : -1))
      .filter((idx) => idx >= 0);
    if (ownedIndices.length <= 1) return false;
    const curPos = ownedIndices.indexOf(this.currentIndex);
    const nextPos = (curPos + delta + ownedIndices.length) % ownedIndices.length;
    return this.switchWeapon(ownedIndices[nextPos]);
  }

  public setAiming(aimDown: boolean): void {
    const spec = this.getSpec();
    if (spec.category === 'melee' || this.reloadTimer > 0) {
      this.isScoped = false;
      this.isAds = false;
      this.updateVisibleModel();
      return;
    }
    const nextScoped = aimDown && spec.zoomFov !== undefined;
    const nextAds = aimDown && spec.zoomFov === undefined && spec.adsFov !== undefined;
    if (nextScoped || nextAds) this.inspectTimer = 0;
    this.isScoped = nextScoped;
    this.isAds = nextAds;
    this.updateVisibleModel();
  }

  public startReload(reloadSpeedMult = 1.0): boolean {
    const spec = this.getSpec();
    if (spec.category === 'melee' || this.reloadTimer > 0) return false;
    const st = this.getAmmo();
    if (st.mag >= spec.magSize || st.reserve <= 0) return false;
    this.inspectTimer = 0;
    this.burstShotsQueued = 0;
    this.currentReloadDuration = spec.reloadTime / Math.max(0.5, reloadSpeedMult);
    this.reloadTimer = this.currentReloadDuration;
    this.isScoped = false;
    this.isAds = false;
    this.updateVisibleModel();
    return true;
  }

  public tryMelee(heavy: boolean): { attacked: boolean; spec: WeaponSpec; damage: number } {
    const spec = this.getSpec();
    if (spec.category !== 'melee' || this.fireCooldown > 0 || this.switchTimer > 0) {
      return { attacked: false, spec, damage: 0 };
    }
    this.inspectTimer = 0;
    this.meleeIsHeavy = heavy;
    this.meleeAnimDuration = heavy ? 0.44 : 0.28;
    this.meleeAnimTimer = this.meleeAnimDuration;
    this.fireCooldown = heavy ? 0.68 : 0.36;
    return {
      attacked: true,
      spec,
      damage: heavy ? spec.altDamage ?? 115 : spec.damage,
    };
  }

  public tryFire(fireRateMult = 1.0): { fired: boolean; spec: WeaponSpec; recoilPitch: number; recoilYaw: number } {
    const spec = this.getSpec();
    if (spec.category === 'melee' || this.fireCooldown > 0 || this.reloadTimer > 0 || this.switchTimer > 0) {
      return { fired: false, spec, recoilPitch: 0, recoilYaw: 0 };
    }
    const st = this.getAmmo();
    if (st.mag <= 0) {
      return { fired: false, spec, recoilPitch: 0, recoilYaw: 0 };
    }

    this.inspectTimer = 0;
    st.mag -= 1;

    // Predictable spray pattern lookup
    const pat = spec.sprayPattern;
    const patEntry = pat[Math.min(this.sprayShotIndex, pat.length - 1)] || [spec.recoilPitch, 0];
    const adsScale = this.isAds || this.isScoped ? 0.74 : 1.0;
    const jitter = (Math.random() - 0.5) * spec.recoilYaw * 0.45;
    const recoilPitch = patEntry[0] * adsScale;
    const recoilYaw = (patEntry[1] + jitter) * adsScale;

    this.sprayShotIndex += 1;
    this.sprayResetTimer = 0.42;

    // Burst fire queue (e.g. PULSE-55 3-round burst)
    if (spec.burstCount && spec.burstCount > 1 && this.burstShotsQueued === 0) {
      this.burstShotsQueued = Math.min(spec.burstCount - 1, st.mag);
      this.burstIntervalTimer = 0.068;
      this.fireCooldown = 0.34 / Math.max(0.5, fireRateMult);
    } else if (this.burstShotsQueued > 0) {
      // Inside a burst follow-up shot
    } else {
      this.fireCooldown = 1 / (spec.fireRate * Math.max(0.5, fireRateMult));
    }

    const heavyKick = spec.category === 'shotgun' || spec.category === 'sniper' || spec.id === 'revolver';
    this.recoilKickZ = Math.min(0.125, this.recoilKickZ + (heavyKick ? 0.082 : 0.048));
    this.recoilKickPitch = Math.min(0.28, this.recoilKickPitch + spec.recoilPitch * 4.2);
    this.recoilKickRoll = (Math.random() - 0.5) * 0.065;
    this.crosshairRecoil = Math.min(1.0, this.crosshairRecoil + (heavyKick ? 0.62 : 0.24));

    if (spec.id === 'shotgun') {
      this.actionCycleDuration = 0.48;
      this.actionCycleTimer = 0.48;
    } else if (spec.id === 'sniper') {
      this.actionCycleDuration = 0.62;
      this.actionCycleTimer = 0.62;
    } else {
      this.actionCycleDuration = 0.095;
      this.actionCycleTimer = 0.095;
    }

    if (!this.isScoped && spec.id !== 'smg_suppressed') {
      this.muzzleFlashTimer = 0.052;
      this.muzzleFlashMesh.visible = true;
      this.muzzleFlashMesh.rotation.z = Math.random() * Math.PI * 2;
      const s = spec.id === 'pistol' ? 0.68 : heavyKick ? 1.42 : 1.08;
      this.muzzleFlashMesh.scale.setScalar(s * (0.85 + Math.random() * 0.32));
    } else if (!this.isScoped && spec.id === 'smg_suppressed') {
      // Subtle suppressed flash puff
      this.muzzleFlashTimer = 0.028;
      this.muzzleFlashMesh.visible = true;
      this.muzzleFlashMesh.rotation.z = Math.random() * Math.PI * 2;
      this.muzzleFlashMesh.scale.setScalar(0.32);
    }

    return { fired: true, spec, recoilPitch, recoilYaw };
  }

  /**
   * Advances queued burst-fire shots (returns true when a burst follow-up shot should fire).
   */
  public pollBurstShot(dt: number): boolean {
    if (this.burstShotsQueued <= 0) return false;
    this.burstIntervalTimer -= dt;
    if (this.burstIntervalTimer <= 0) {
      this.burstShotsQueued -= 1;
      this.burstIntervalTimer = 0.068;
      return true;
    }
    return false;
  }

  public throwGrenade(scene: THREE.Scene, origin: THREE.Vector3, forward: THREE.Vector3): boolean {
    if (this.grenadesLeft <= 0) return false;
    this.grenadesLeft -= 1;

    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.11, 0),
      new THREE.MeshStandardMaterial({
        color: 0x3b4a32,
        roughness: 0.55,
        metalness: 0.4,
      }),
    );
    const pos = origin.clone().addScaledVector(forward, 0.7);
    mesh.position.copy(pos);
    scene.add(mesh);

    const vel = forward.clone().multiplyScalar(17.5);
    vel.y += 4.2;

    this.activeGrenades.push({ mesh, pos, vel, fuse: 1.55 });
    return true;
  }

  private updateMechanicalParts(spec: WeaponSpec, reloadProg: number): void {
    const rig = this.rigs.get(spec.id);
    if (!rig) return;

    const cycleFrac = this.actionCycleTimer > 0
      ? 1 - this.actionCycleTimer / Math.max(0.01, this.actionCycleDuration)
      : 0;
    const isReloading = this.reloadTimer > 0;

    if (rig.slide) {
      let slideBack = 0;
      if (this.actionCycleTimer > 0) {
        slideBack = Math.sin(cycleFrac * Math.PI) * 0.055;
      } else if (isReloading && reloadProg > 0.74 && reloadProg < 0.94) {
        const rackT = (reloadProg - 0.74) / 0.2;
        slideBack = Math.sin(rackT * Math.PI) * 0.052;
      }
      rig.slide.obj.position.z = rig.slide.baseZ + slideBack;
    }

    if (rig.chargeHandle) {
      let pull = 0;
      if (this.actionCycleTimer > 0) {
        pull = Math.sin(cycleFrac * Math.PI) * 0.042;
      } else if (isReloading && reloadProg > 0.72 && reloadProg < 0.92) {
        const rackT = (reloadProg - 0.72) / 0.2;
        pull = Math.sin(rackT * Math.PI) * 0.068;
      }
      rig.chargeHandle.obj.position.z = rig.chargeHandle.baseZ + pull;
    }

    if (rig.pump) {
      let pumpOffset = 0;
      if (this.actionCycleTimer > 0 && cycleFrac > 0.22 && cycleFrac < 0.85) {
        const pt = (cycleFrac - 0.22) / 0.63;
        pumpOffset = Math.sin(pt * Math.PI) * 0.095;
      }
      rig.pump.obj.position.z = rig.pump.baseZ + pumpOffset;
      if (rig.leftHand) {
        rig.leftHand.obj.position.z = rig.leftHand.baseZ + pumpOffset;
      }
    }

    if (rig.boltStem && rig.boltKnob) {
      let boltPull = 0;
      let boltLift = 0;
      if (this.actionCycleTimer > 0 && cycleFrac > 0.2 && cycleFrac < 0.88) {
        const bt = (cycleFrac - 0.2) / 0.68;
        boltLift = Math.sin(bt * Math.PI) * 0.025;
        boltPull = Math.sin(bt * Math.PI) * 0.075;
      }
      rig.boltStem.obj.position.set(
        rig.boltStem.basePos.x,
        rig.boltStem.basePos.y + boltLift,
        rig.boltStem.basePos.z + boltPull,
      );
      rig.boltKnob.obj.position.set(
        rig.boltKnob.basePos.x,
        rig.boltKnob.basePos.y + boltLift * 1.15,
        rig.boltKnob.basePos.z + boltPull,
      );
    }

    if (rig.mags.length > 0) {
      let magDrop = 0;
      if (isReloading) {
        if (reloadProg >= 0.16 && reloadProg < 0.42) {
          const t = (reloadProg - 0.16) / 0.26;
          magDrop = t * t * 0.22;
        } else if (reloadProg >= 0.42 && reloadProg < 0.54) {
          magDrop = 0.22;
        } else if (reloadProg >= 0.54 && reloadProg < 0.72) {
          const t = 1 - (reloadProg - 0.54) / 0.18;
          magDrop = t * t * 0.22;
        }
      }
      for (const m of rig.mags) {
        m.obj.position.y = m.baseY - magDrop;
      }
    }
  }

  public update(
    dt: number,
    moveSpeed: number,
    grounded: boolean,
    isReloadingCompleteCb?: () => void,
    motion?: { lookDeltaX?: number; lookDeltaY?: number; strafeInput?: number; sprinting?: boolean },
  ): void {
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.switchTimer > 0) this.switchTimer = Math.max(0, this.switchTimer - dt);
    if (this.actionCycleTimer > 0) this.actionCycleTimer = Math.max(0, this.actionCycleTimer - dt);
    if (this.inspectTimer > 0) this.inspectTimer = Math.max(0, this.inspectTimer - dt);
    if (this.meleeAnimTimer > 0) this.meleeAnimTimer = Math.max(0, this.meleeAnimTimer - dt);
    if (this.crosshairRecoil > 0) this.crosshairRecoil = Math.max(0, this.crosshairRecoil - dt * 2.8);

    if (this.sprayResetTimer > 0) {
      this.sprayResetTimer -= dt;
      if (this.sprayResetTimer <= 0) {
        this.sprayShotIndex = 0;
      }
    }

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) this.muzzleFlashMesh.visible = false;
    }

    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloadTimer = 0;
        const spec = this.getSpec();
        const st = this.getAmmo();
        const need = spec.magSize - st.mag;
        const take = Math.min(need, st.reserve);
        st.mag += take;
        st.reserve -= take;
        isReloadingCompleteCb?.();
      }
    }

    // Smooth 3D optic ADS blend
    this.adsBlend = THREE.MathUtils.lerp(this.adsBlend, this.isAds ? 1 : 0, Math.min(1, dt * 15));

    // Landing dip feedback
    if (grounded && !this.wasGrounded) {
      this.landDip = 0.032;
    }
    this.wasGrounded = grounded;
    this.landDip = THREE.MathUtils.lerp(this.landDip, 0, Math.min(1, dt * 11));

    // Mouse-look sway & strafe roll (dampened during ADS)
    const swayMult = 1 - this.adsBlend * 0.65;
    const targetSwayX = THREE.MathUtils.clamp(-(motion?.lookDeltaX ?? 0) * 0.0011 * swayMult, -0.024, 0.024);
    const targetSwayY = THREE.MathUtils.clamp((motion?.lookDeltaY ?? 0) * 0.0009 * swayMult, -0.018, 0.018);
    this.swayX = THREE.MathUtils.lerp(this.swayX, targetSwayX, Math.min(1, dt * 12));
    this.swayY = THREE.MathUtils.lerp(this.swayY, targetSwayY, Math.min(1, dt * 12));

    const targetStrafeRoll = -(motion?.strafeInput ?? 0) * 0.048 * swayMult;
    this.strafeRoll = THREE.MathUtils.lerp(this.strafeRoll, targetStrafeRoll, Math.min(1, dt * 10));

    const wantSprint =
      Boolean(motion?.sprinting) &&
      this.reloadTimer <= 0 &&
      this.inspectTimer <= 0 &&
      this.meleeAnimTimer <= 0 &&
      !this.isScoped &&
      !this.isAds;
    this.sprintBlend = THREE.MathUtils.lerp(this.sprintBlend, wantSprint ? 1 : 0, Math.min(1, dt * 9));

    if (grounded && moveSpeed > 0.4) {
      this.bobPhase += dt * (5.6 + moveSpeed * 0.72);
    }
    const moveFactor = Math.min(1, moveSpeed / 6.5) * (1 - this.adsBlend * 0.7);
    const bobX = grounded ? Math.cos(this.bobPhase) * 0.011 * moveFactor : 0;
    const bobY = grounded ? Math.abs(Math.sin(this.bobPhase)) * 0.013 * moveFactor : 0;

    this.recoilKickZ = THREE.MathUtils.lerp(this.recoilKickZ, 0, Math.min(1, dt * 16));
    this.recoilKickPitch = THREE.MathUtils.lerp(this.recoilKickPitch, 0, Math.min(1, dt * 14));
    this.recoilKickRoll = THREE.MathUtils.lerp(this.recoilKickRoll, 0, Math.min(1, dt * 15));

    const swFrac = this.switchTimer / 0.28;
    const swEase = swFrac * swFrac;
    const switchDrop = swEase * 0.28;
    const switchPitch = -swEase * 0.52;
    const switchRoll = swEase * 0.45;

    // Choreographed multi-stage reload animation
    const reloadProg = this.reloadTimer > 0 ? 1 - this.reloadTimer / Math.max(0.1, this.currentReloadDuration) : 0;
    let reloadX = 0;
    let reloadY = 0;
    let reloadZ = 0;
    let reloadPitch = 0;
    let reloadYaw = 0;
    let reloadRoll = 0;
    if (this.reloadTimer > 0) {
      const envelope = Math.sin(reloadProg * Math.PI);
      const seatBump = reloadProg > 0.66 && reloadProg < 0.78 ? Math.sin(((reloadProg - 0.66) / 0.12) * Math.PI) : 0;
      const rackKick = reloadProg > 0.78 && reloadProg < 0.92 ? Math.sin(((reloadProg - 0.78) / 0.14) * Math.PI) : 0;
      reloadX = -envelope * 0.045;
      reloadY = -envelope * 0.085 + seatBump * 0.028;
      reloadZ = rackKick * 0.032;
      reloadPitch = -envelope * 0.36 + seatBump * 0.12 + rackKick * 0.08;
      reloadYaw = envelope * 0.46;
      reloadRoll = -envelope * 0.64 - rackKick * 0.12;
    }

    // Melee slash / heavy stab choreography
    let meleeX = 0;
    let meleeY = 0;
    let meleeZ = 0;
    let meleePitch = 0;
    let meleeYaw = 0;
    let meleeRoll = 0;
    if (this.meleeAnimTimer > 0) {
      const p = 1 - this.meleeAnimTimer / Math.max(0.05, this.meleeAnimDuration);
      const env = Math.sin(p * Math.PI);
      if (this.meleeIsHeavy) {
        // Heavy lunging stab forward
        meleeX = -0.14 * env;
        meleeY = 0.04 * env;
        meleeZ = -0.24 * env;
        meleePitch = -0.45 * env;
        meleeYaw = 0.28 * env;
        meleeRoll = -0.55 * env;
      } else {
        // Fast horizontal tactical slash
        meleeX = -0.24 * env;
        meleeY = -0.02 * env;
        meleeZ = -0.12 * env;
        meleePitch = -0.18 * env;
        meleeYaw = 0.92 * env;
        meleeRoll = 0.75 * env;
      }
    }

    // Smooth 4-phase Weapon Inspect choreography (Y / I key)
    let inspX = 0;
    let inspY = 0;
    let inspZ = 0;
    let inspPitch = 0;
    let inspYaw = 0;
    let inspRoll = 0;
    if (this.inspectTimer > 0) {
      const p = 1 - this.inspectTimer / this.inspectDuration;
      const smooth = (t: number) => t * t * (3 - 2 * t);
      if (p < 0.24) {
        const t = smooth(p / 0.24);
        inspX = -0.105 * t;
        inspY = 0.048 * t;
        inspZ = -0.04 * t;
        inspPitch = 0.16 * t;
        inspYaw = 0.78 * t;
        inspRoll = 0.32 * t;
      } else if (p < 0.52) {
        const t = smooth((p - 0.24) / 0.28);
        inspX = -0.105 + 0.015 * t;
        inspY = 0.048 + Math.sin(t * Math.PI) * 0.018;
        inspZ = -0.04;
        inspPitch = 0.16 - 0.24 * t;
        inspYaw = 0.78 + 0.14 * t;
        inspRoll = 0.32 - 0.18 * t;
      } else if (p < 0.80) {
        const t = smooth((p - 0.52) / 0.28);
        inspX = -0.09 + 0.03 * t;
        inspY = 0.048 - 0.015 * t;
        inspZ = -0.04 + 0.015 * t;
        inspPitch = -0.08 + 0.22 * t;
        inspYaw = 0.92 - 1.56 * t;
        inspRoll = 0.14 - 0.72 * t;
      } else {
        const t = 1 - smooth((p - 0.80) / 0.20);
        inspX = -0.06 * t;
        inspY = 0.033 * t;
        inspZ = -0.025 * t;
        inspPitch = 0.14 * t;
        inspYaw = -0.64 * t;
        inspRoll = -0.58 * t;
      }
    }

    // Tactical sprint cant
    const spX = -0.035 * this.sprintBlend;
    const spY = -0.042 * this.sprintBlend;
    const spPitch = -0.18 * this.sprintBlend;
    const spYaw = 0.34 * this.sprintBlend;
    const spRoll = 0.14 * this.sprintBlend;

    // Hip-fire to centered 3D optic ADS interpolation
    const baseX = THREE.MathUtils.lerp(0.21, 0.0, this.adsBlend);
    const baseY = THREE.MathUtils.lerp(-0.21, -0.145, this.adsBlend);
    const baseZ = THREE.MathUtils.lerp(-0.33, -0.24, this.adsBlend);

    this.viewmodelRoot.position.set(
      baseX + bobX + this.swayX + reloadX + inspX + spX + meleeX,
      baseY - bobY - this.landDip + this.swayY - switchDrop + reloadY + inspY + spY + meleeY,
      baseZ + this.recoilKickZ + reloadZ + inspZ + meleeZ,
    );
    this.viewmodelRoot.rotation.set(
      this.recoilKickPitch + switchPitch + reloadPitch + inspPitch + spPitch + meleePitch + this.swayY * 1.4,
      reloadYaw + inspYaw + spYaw + meleeYaw - this.swayX * 1.8,
      this.strafeRoll + this.recoilKickRoll + switchRoll + reloadRoll + inspRoll + spRoll + meleeRoll,
    );

    this.updateMechanicalParts(this.getSpec(), reloadProg);
  }
}
