import * as THREE from 'three';

export type GameScreen = 'title' | 'select' | 'playing' | 'paused' | 'gameover';
export type MapId = 'foundry' | 'sunstone' | 'frostline' | 'citadel' | 'harbor';
export type GameMode = 'competitive' | 'unrated' | 'tdm' | 'deathmatch' | 'practice';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Team = 'alpha' | 'hostile';
export type OperativeRole = 'duelist' | 'sentinel' | 'controller' | 'initiator';
export type OperativeId =
  | 'stryker'
  | 'pyre'
  | 'zephyr'
  | 'bastion'
  | 'cipher'
  | 'warden'
  | 'vesper'
  | 'mirage'
  | 'nautilus'
  | 'hawk'
  | 'volt'
  | 'bloom';

export type AbilityEffectType =
  | 'dash'
  | 'updraft'
  | 'teleport'
  | 'flash'
  | 'smoke'
  | 'wall'
  | 'molotov'
  | 'recon'
  | 'trap'
  | 'heal'
  | 'stim'
  | 'shockwave'
  | 'ult_overcharge'
  | 'ult_barrage'
  | 'ult_fortress'
  | 'ult_neural';

export interface AbilityDef {
  id: string;
  name: string;
  desc: string;
  cost: number;
  maxCharges: number;
  cooldown: number;
  effect: AbilityEffectType;
  colorHex: number;
}

export interface OperativeDef {
  id: OperativeId;
  name: string;
  role: OperativeRole;
  title: string;
  accentHex: number;
  accentCss: string;
  callout: string;
  abilities: {
    q: AbilityDef;
    e: AbilityDef;
    f: AbilityDef;
    x: AbilityDef;
  };
}

export type WeaponId =
  | 'knife'
  | 'pistol'
  | 'revolver'
  | 'smg'
  | 'smg_suppressed'
  | 'shotgun'
  | 'auto_shotgun'
  | 'rifle'
  | 'precision_rifle'
  | 'sniper'
  | 'marksman'
  | 'lmg';

export type WeaponCategory = 'melee' | 'sidearm' | 'smg' | 'shotgun' | 'rifle' | 'sniper' | 'lmg';
export type WeaponSkinId = 'factory' | 'obsidian' | 'arctic' | 'cobalt' | 'auric' | 'hazard';
export type SurfaceMaterial = 'concrete' | 'metal' | 'wood' | 'sand';
export type RoundPhase = 'buy' | 'combat' | 'round_end';
export type SquadRole = 'attack' | 'defend';

export interface CrosshairSettings {
  color: string;
  size: number; // 4..16 px
  gap: number; // 2..12 px
  dot: boolean;
}

export interface RankTierInfo {
  name: string;
  minRp: number;
  nextRp: number;
  color: string;
}

export interface MatchHistoryEntry {
  mode: GameMode;
  map: string;
  operative: string;
  victory: boolean;
  scoreText: string;
  kills: number;
  deaths: number;
  rpDelta: number;
}

export interface PlayerProfile {
  rp: number;
  wins: number;
  losses: number;
  kills: number;
  deaths: number;
  matchesPlayed: number;
  history: MatchHistoryEntry[];
}

export interface EnergyChargeState {
  armed: boolean;
  siteId: string | null;
  position: THREE.Vector3;
  detonateTimer: number;
  detonateMax: number;
  armingProgress: number; // 0..1
  defusingProgress: number; // 0..1
  isArming: boolean;
  isDefusing: boolean;
  armingSiteId: string | null;
}

export interface ExplosiveBarrel {
  id: string;
  position: THREE.Vector3;
  hp: number;
  exploded: boolean;
  mesh: THREE.Object3D;
  collider: AABB;
}

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface GameSettings {
  sensitivity: number;
  fov: number;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  graphicsQuality: GraphicsQuality;
  weaponSkin: WeaponSkinId;
  crosshair: CrosshairSettings;
}

export interface WeaponSpec {
  id: WeaponId;
  slot: number;
  name: string;
  shortName: string;
  category: WeaponCategory;
  cost: number;
  modelFile: string;
  sfx: string;
  damage: number;
  altDamage?: number; // Melee heavy stab
  headshotMult: number;
  falloffStart: number; // meters before damage drops
  falloffEnd: number; // meters at minimum damage
  minDamageMult: number; // 0.35..1.0
  penetrationPower: number; // 0 = none, 1 = wood/sand, 2 = thick wood/sand, 3 = wood/sand/thin metal
  fireRate: number; // shots per second
  burstCount?: number; // e.g. 3 for burst rifle
  magSize: number;
  maxReserve: number;
  reloadTime: number;
  spread: number; // radians
  recoilPitch: number;
  recoilYaw: number;
  sprayPattern: [number, number][]; // [pitchKick, yawKick] per consecutive shot
  pellets: number;
  automatic: boolean;
  range: number;
  zoomFov?: number; // Full sniper scope overlay FOV
  adsFov?: number; // 3D optic ADS FOV zoom
  moveSpeedMult: number; // e.g. 1.14 for knife, 0.88 for LMG
  alertRadius: number; // Bot audio alert distance (lower for suppressed)
  muzzleZ: number;
}

export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  isCover?: boolean;
  isFloor?: boolean;
  material?: SurfaceMaterial;
  barrelId?: string;
  disabled?: boolean;
}

export interface RampVolume {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  lowY: number;
  highY: number;
  axis: 'x' | 'z';
  dir: 1 | -1; // +1 means highY is at max, -1 means highY is at min
}

export interface ControlPoint {
  id: string;
  label: string;
  position: THREE.Vector3;
  radius: number;
  owner: Team | 'neutral';
  progress: number; // -100 (hostile) to +100 (alpha)
  ringMesh?: THREE.Mesh;
  beaconMesh?: THREE.Mesh;
  pillarMesh?: THREE.Mesh;
}

export interface PickupItem {
  id: string;
  type: 'health' | 'armor' | 'ammo';
  position: THREE.Vector3;
  active: boolean;
  respawnTimer: number;
  mesh?: THREE.Object3D;
}

export interface MapDefinition {
  id: MapId;
  name: string;
  skyColor: number;
  skyHorizon: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  playerSpawn: THREE.Vector3;
  playerSpawnYaw: number;
  alphaSpawns: THREE.Vector3[];
  hostileSpawns: THREE.Vector3[];
  patrolPoints: THREE.Vector3[];
  coverPositions: THREE.Vector3[];
  controlPoints: { id: string; label: string; pos: [number, number, number]; radius: number }[];
  pickups: { type: 'health' | 'armor' | 'ammo'; pos: [number, number, number] }[];
}

export interface ScoreRow {
  name: string;
  team: Team;
  kills: number;
  deaths: number;
  alive: boolean;
  isPlayer: boolean;
}

export interface MinimapEntity {
  x: number;
  z: number;
  team: Team;
  isPlayer?: boolean;
  yaw?: number;
}

export interface GameHandleState {
  screen: GameScreen;
  score: number;
  alphaScore: number;
  hostileScore: number;
  lives: number;
  map: MapId;
  mode: GameMode;
  difficulty: Difficulty;
  wave: number;
  round: number;
  roundPhase: RoundPhase;
  roundTimer: number;
  playerRole: SquadRole;
  operative: OperativeId;
  credits: number;
  ultPoints: number;
  ultMax: number;
  ultActive: boolean;
  buyMenuOpen: boolean;
  timeRemaining: number;
  charge: {
    armed: boolean;
    siteId: string | null;
    detonateTimer: number;
    armingProgress: number;
    defusingProgress: number;
  };
  player: {
    x: number;
    y: number;
    z: number;
    hp: number;
    armor: number;
    weapon: WeaponId;
    ammo: number;
    reserve: number;
    adrenalineActive: boolean;
    shieldActive: boolean;
    dashActive: boolean;
    dashCooldown: number;
    dashCharges: number;
    barrierActive: boolean;
    barrierCooldown: number;
    barrierCharges: number;
    shockwaveCooldown: number;
    shockwaveCharges: number;
    ultActive: boolean;
    ultTimer: number;
    inspecting: boolean;
    adsActive: boolean;
    weaponSkin: WeaponSkinId;
    kills: number;
    deaths: number;
  };
  controlPoints: { id: string; owner: string; progress: number }[];
  botsAlive: number;
  alphaAlive: number;
  hostileAlive: number;
}

export interface GameHandle {
  state: GameHandleState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMatch(map?: MapId, mode?: GameMode, diff?: Difficulty): void;
  moveToObjective(index: number): void;
  triggerPower(power: 'dash' | 'barrier' | 'shockwave' | 'ultimate' | 'blast' | 'shadow' | 'shield' | 'adrenaline' | 'grenade'): void;
  inspectWeapon(): void;
  setWeaponSkin(skin: WeaponSkinId): void;
  equipWeapon(id: WeaponId): boolean;
  selectOperative(id: OperativeId): void;
  openOperativeSelect(): void;
  toggleBuyMenu(open?: boolean): void;
  buyItem(itemId: string): boolean;
  skipBuyPhase(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
      };
      gamepad?: {
        setControls(controls: unknown): void;
      };
    };
  }
}
