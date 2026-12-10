import * as THREE from 'three';
import { ControlPoint, ExplosiveBarrel, MapDefinition, MapId, PickupItem, SurfaceMaterial } from './types';
import { PhysicsWorld } from './physics';

const MAP_DEFS: Record<MapId, MapDefinition> = {
  foundry: {
    id: 'foundry',
    name: 'Foundry · Industrial Compound',
    skyColor: 0x4a7bb0,
    skyHorizon: 0xd8cbb6,
    fogColor: 0xc9bea9,
    fogNear: 38,
    fogFar: 122,
    sunColor: 0xfff1d4,
    sunIntensity: 3.1,
    hemiSky: 0xdce9f7,
    hemiGround: 0x877d6c,
    hemiIntensity: 1.75,
    playerSpawn: new THREE.Vector3(0, 0, 26),
    playerSpawnYaw: 0,
    alphaSpawns: [
      new THREE.Vector3(-6, 0, 26),
      new THREE.Vector3(6, 0, 26),
      new THREE.Vector3(-13, 0, 24),
      new THREE.Vector3(13, 0, 24),
    ],
    hostileSpawns: [
      new THREE.Vector3(-7, 0, -25),
      new THREE.Vector3(7, 0, -25),
      new THREE.Vector3(-17, 0, -21),
      new THREE.Vector3(17, 0, -21),
      new THREE.Vector3(0, 3.6, -15),
    ],
    patrolPoints: [
      new THREE.Vector3(-16, 0, 0),
      new THREE.Vector3(16, 0, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-16, 3.6, -4),
      new THREE.Vector3(16, 3.6, 4),
      new THREE.Vector3(0, 0, -14),
      new THREE.Vector3(0, 0, 12),
    ],
    coverPositions: [
      new THREE.Vector3(-9, 0, 9),
      new THREE.Vector3(9, 0, 9),
      new THREE.Vector3(-9, 0, -9),
      new THREE.Vector3(9, 0, -9),
      new THREE.Vector3(-21, 0, 2),
      new THREE.Vector3(21, 0, -2),
      new THREE.Vector3(-4, 0, -5),
      new THREE.Vector3(4, 0, 5),
    ],
    controlPoints: [
      { id: 'A', label: 'SITE A · West Smelter', pos: [-20, 0, -2], radius: 5.2 },
      { id: 'B', label: 'SITE B · East Depot', pos: [20, 0, -2], radius: 5.2 },
    ],
    pickups: [
      { type: 'health', pos: [-11, 0, 17] },
      { type: 'armor', pos: [11, 0, 17] },
      { type: 'ammo', pos: [-3.5, 0, 19] },
      { type: 'health', pos: [0, 3.6, -15] },
    ],
  },
  sunstone: {
    id: 'sunstone',
    name: 'Sunstone · Desert Outpost',
    skyColor: 0x3b72b5,
    skyHorizon: 0xe6cda6,
    fogColor: 0xd9c29f,
    fogNear: 36,
    fogFar: 120,
    sunColor: 0xffe4b2,
    sunIntensity: 3.4,
    hemiSky: 0xffe9c8,
    hemiGround: 0x856a47,
    hemiIntensity: 1.5,
    playerSpawn: new THREE.Vector3(0, 0, 26),
    playerSpawnYaw: 0,
    alphaSpawns: [
      new THREE.Vector3(-6, 0, 26),
      new THREE.Vector3(6, 0, 26),
      new THREE.Vector3(-14, 0, 23),
      new THREE.Vector3(14, 0, 23),
    ],
    hostileSpawns: [
      new THREE.Vector3(-8, 0, -25),
      new THREE.Vector3(8, 0, -25),
      new THREE.Vector3(-18, 0, -18),
      new THREE.Vector3(18, 0, -18),
      new THREE.Vector3(0, 0, -25),
    ],
    patrolPoints: [
      new THREE.Vector3(-15, 0, 2),
      new THREE.Vector3(15, 0, -2),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-10, 0, -14),
      new THREE.Vector3(10, 0, 12),
    ],
    coverPositions: [
      new THREE.Vector3(-9, 0, 9),
      new THREE.Vector3(9, 0, 9),
      new THREE.Vector3(-9, 0, -9),
      new THREE.Vector3(9, 0, -9),
      new THREE.Vector3(0, 0, 6),
      new THREE.Vector3(0, 0, -8),
    ],
    controlPoints: [
      { id: 'A', label: 'SITE A · West Bunker', pos: [-18, 0, -2], radius: 5.2 },
      { id: 'B', label: 'SITE B · Oasis Fuel', pos: [18, 0, -2], radius: 5.2 },
    ],
    pickups: [
      { type: 'health', pos: [-12, 0, 16] },
      { type: 'armor', pos: [12, 0, 16] },
      { type: 'ammo', pos: [-3, 0, 18] },
    ],
  },
  frostline: {
    id: 'frostline',
    name: 'Frostline · Arctic Research Base',
    skyColor: 0x4c7ba6,
    skyHorizon: 0xd6e6f2,
    fogColor: 0xc8dae8,
    fogNear: 34,
    fogFar: 114,
    sunColor: 0xf4f8ff,
    sunIntensity: 3.0,
    hemiSky: 0xdcf0ff,
    hemiGround: 0x7c8c9c,
    hemiIntensity: 1.85,
    playerSpawn: new THREE.Vector3(0, 0, 26),
    playerSpawnYaw: 0,
    alphaSpawns: [
      new THREE.Vector3(-6, 0, 26),
      new THREE.Vector3(6, 0, 26),
      new THREE.Vector3(-13, 0, 23),
      new THREE.Vector3(13, 0, 23),
    ],
    hostileSpawns: [
      new THREE.Vector3(-8, 0, -24),
      new THREE.Vector3(8, 0, -24),
      new THREE.Vector3(-17, 0, -18),
      new THREE.Vector3(17, 0, -18),
      new THREE.Vector3(0, 3.6, -18),
    ],
    patrolPoints: [
      new THREE.Vector3(-15, 0, 0),
      new THREE.Vector3(15, 0, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 3.6, -10),
      new THREE.Vector3(0, 0, 12),
    ],
    coverPositions: [
      new THREE.Vector3(-8, 0, 8),
      new THREE.Vector3(8, 0, 8),
      new THREE.Vector3(-8, 0, -8),
      new THREE.Vector3(8, 0, -8),
      new THREE.Vector3(0, 0, 2),
    ],
    controlPoints: [
      { id: 'A', label: 'SITE A · Cryo Lab', pos: [-18, 0, -2], radius: 5.2 },
      { id: 'B', label: 'SITE B · Reactor Core', pos: [18, 0, -2], radius: 5.2 },
    ],
    pickups: [
      { type: 'health', pos: [-10, 0, 17] },
      { type: 'armor', pos: [10, 0, 17] },
      { type: 'ammo', pos: [-3, 0, 18] },
    ],
  },
  citadel: {
    id: 'citadel',
    name: 'Citadel · Neon Urban Plaza',
    skyColor: 0x1c2744,
    skyHorizon: 0x4e5e82,
    fogColor: 0x3b4866,
    fogNear: 32,
    fogFar: 108,
    sunColor: 0xd4e2ff,
    sunIntensity: 2.4,
    hemiSky: 0x8cb4f0,
    hemiGround: 0x3e3a52,
    hemiIntensity: 1.55,
    playerSpawn: new THREE.Vector3(0, 0, 26),
    playerSpawnYaw: 0,
    alphaSpawns: [
      new THREE.Vector3(-5, 0, 26),
      new THREE.Vector3(5, 0, 26),
      new THREE.Vector3(-12, 0, 23),
      new THREE.Vector3(12, 0, 23),
    ],
    hostileSpawns: [
      new THREE.Vector3(-7, 0, -24),
      new THREE.Vector3(7, 0, -24),
      new THREE.Vector3(-17, 0, -18),
      new THREE.Vector3(17, 0, -18),
      new THREE.Vector3(0, 3.6, 0),
    ],
    patrolPoints: [
      new THREE.Vector3(-13, 0, 0),
      new THREE.Vector3(13, 0, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 3.6, 0),
      new THREE.Vector3(0, 0, -14),
    ],
    coverPositions: [
      new THREE.Vector3(-7, 0, 10),
      new THREE.Vector3(7, 0, 10),
      new THREE.Vector3(-7, 0, -10),
      new THREE.Vector3(7, 0, -10),
      new THREE.Vector3(-16, 0, 4),
      new THREE.Vector3(16, 0, -4),
    ],
    controlPoints: [
      { id: 'A', label: 'SITE A · West Plaza', pos: [-16, 0, -2], radius: 5.2 },
      { id: 'B', label: 'SITE B · Neon Transit', pos: [16, 0, -2], radius: 5.2 },
    ],
    pickups: [
      { type: 'health', pos: [-10, 0, 16] },
      { type: 'armor', pos: [10, 0, 16] },
      { type: 'ammo', pos: [-3, 0, 18] },
    ],
  },
  harbor: {
    id: 'harbor',
    name: 'Harbor · Coastal Shipping Yard',
    skyColor: 0x3874ad,
    skyHorizon: 0xc2d8e4,
    fogColor: 0xb6ccd8,
    fogNear: 38,
    fogFar: 124,
    sunColor: 0xfff3dc,
    sunIntensity: 3.2,
    hemiSky: 0xd4ecfa,
    hemiGround: 0x5c6a72,
    hemiIntensity: 1.65,
    playerSpawn: new THREE.Vector3(0, 0, 26),
    playerSpawnYaw: 0,
    alphaSpawns: [
      new THREE.Vector3(-6, 0, 26),
      new THREE.Vector3(6, 0, 26),
      new THREE.Vector3(-14, 0, 23),
      new THREE.Vector3(14, 0, 23),
    ],
    hostileSpawns: [
      new THREE.Vector3(-8, 0, -24),
      new THREE.Vector3(8, 0, -24),
      new THREE.Vector3(-18, 0, -18),
      new THREE.Vector3(18, 0, -18),
      new THREE.Vector3(0, 0, -24),
    ],
    patrolPoints: [
      new THREE.Vector3(-15, 0, -2),
      new THREE.Vector3(15, 0, 2),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-12, 0, 12),
      new THREE.Vector3(12, 0, -12),
    ],
    coverPositions: [
      new THREE.Vector3(-9, 0, 9),
      new THREE.Vector3(9, 0, 9),
      new THREE.Vector3(-9, 0, -9),
      new THREE.Vector3(9, 0, -9),
      new THREE.Vector3(0, 0, 4),
    ],
    controlPoints: [
      { id: 'A', label: 'SITE A · Pier Alpha', pos: [-19, 0, -2], radius: 5.2 },
      { id: 'B', label: 'SITE B · Cargo Dock', pos: [19, 0, -2], radius: 5.2 },
    ],
    pickups: [
      { type: 'health', pos: [-9, 0, 17] },
      { type: 'armor', pos: [9, 0, 17] },
      { type: 'ammo', pos: [-3, 0, 18] },
    ],
  },
};

export class MapBuilder {
  private group = new THREE.Group();
  private texLoader = new THREE.TextureLoader();
  private textures: Record<string, THREE.Texture> = {};
  public currentDef: MapDefinition = MAP_DEFS.foundry;
  public controlPoints: ControlPoint[] = [];
  public pickups: PickupItem[] = [];
  public barrels: ExplosiveBarrel[] = [];

  private buyBarrierGroup: THREE.Group | null = null;
  private chargeGroup: THREE.Group | null = null;
  private chargeCoreMesh: THREE.Mesh | null = null;
  private chargeRingMesh: THREE.Mesh | null = null;
  private chargeLight: THREE.PointLight | null = null;

  private pbrMaps: Record<string, { map: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture }> = {};
  private maxAnisotropy = 4;

  constructor(maxAnisotropy = 4) {
    this.maxAnisotropy = Math.max(1, Math.min(8, maxAnisotropy));
    this.pbrMaps.tarmac = this.loadPbrSet('assets/textures/tarmac_ground', 14, 14, true);
    this.pbrMaps.wall = this.loadPbrSet('assets/textures/concrete_wall_weathered', 10, 2, true);
    this.pbrMaps.metal = this.loadPbrSet('assets/textures/metal_grate', 6, 2, true);
    this.pbrMaps.sand = this.loadPbrSet('assets/textures/sandstone_ground', 14, 14, true);
    this.pbrMaps.container = this.loadPbrSet('assets/textures/shipping_container', 2, 1, true);
    this.pbrMaps.wood = this.loadPbrSet('assets/textures/wood_crate', 1, 1, true);
    this.pbrMaps.sandbags = this.loadPbrSet('assets/textures/sandbags', 2, 1, false);

    for (const [k, v] of Object.entries(this.pbrMaps)) {
      this.textures[k] = v.map;
    }
  }

  private loadRepeating(path: string, rx: number, ry: number, isColor = true): THREE.Texture {
    const tex = this.texLoader.load(path);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.anisotropy = this.maxAnisotropy;
    return tex;
  }

  private loadPbrSet(
    stem: string,
    rx: number,
    ry: number,
    hasPbr: boolean,
  ): { map: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture } {
    const map = this.loadRepeating(`${stem}.png`, rx, ry, true);
    if (!hasPbr) return { map };
    return {
      map,
      normalMap: this.loadRepeating(`${stem}_normal.png`, rx, ry, false),
      roughnessMap: this.loadRepeating(`${stem}_roughness.png`, rx, ry, false),
    };
  }

  public getDefinition(id: MapId): MapDefinition {
    return MAP_DEFS[id] || MAP_DEFS.foundry;
  }

  public build(
    id: MapId,
    scene: THREE.Scene,
    physics: PhysicsWorld,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
  ): MapDefinition {
    if (this.group.parent) {
      scene.remove(this.group);
    }
    this.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
        else m.material.dispose();
      }
    });
    this.group = new THREE.Group();
    physics.clear();
    const def = MAP_DEFS[id] || MAP_DEFS.foundry;
    physics.groundMaterial = def.id === 'sunstone' ? 'sand' : 'concrete';
    this.controlPoints = [];
    this.pickups = [];
    this.barrels = [];
    this.currentDef = def;

    scene.background = new THREE.Color(def.skyColor);
    scene.fog = new THREE.Fog(def.fogColor, def.fogNear, def.fogFar);
    sunLight.color.setHex(def.sunColor);
    sunLight.intensity = def.sunIntensity;
    hemiLight.color.setHex(def.hemiSky);
    hemiLight.groundColor.setHex(def.hemiGround);
    hemiLight.intensity = def.hemiIntensity;

    // Ground plane with full PBR normal + roughness maps
    const groundSet = def.id === 'sunstone' ? this.pbrMaps.sand : this.pbrMaps.tarmac;
    const groundTint =
      def.id === 'frostline' ? 0xdcebf7 : def.id === 'citadel' ? 0x6c758c : def.id === 'harbor' ? 0xb4c0c8 : 0xffffff;
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundSet.map,
      normalMap: groundSet.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: groundSet.roughnessMap,
      color: groundTint,
      roughness: def.id === 'sunstone' ? 0.96 : def.id === 'frostline' ? 0.72 : 0.88,
      metalness: def.id === 'frostline' ? 0.12 : 0.05,
      envMapIntensity: def.id === 'frostline' ? 1.05 : 0.75,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(76, 76), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.group.add(ground);

    // Exterior ground skirt beyond walls so horizon looks seamless
    const skirtMat = new THREE.MeshStandardMaterial({
      color:
        def.id === 'sunstone'
          ? 0xb59c76
          : def.id === 'frostline'
          ? 0xcad8e4
          : def.id === 'citadel'
          ? 0x262d3d
          : def.id === 'harbor'
          ? 0x3b6884
          : 0x5c5b57,
      roughness: def.id === 'harbor' ? 0.45 : 0.96,
      metalness: def.id === 'harbor' ? 0.25 : 0.0,
    });
    const skirt = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), skirtMat);
    skirt.rotation.x = -Math.PI / 2;
    skirt.position.y = -0.05;
    this.group.add(skirt);

    // Core weathered PBR materials
    const wallMat = new THREE.MeshStandardMaterial({
      map: this.pbrMaps.wall.map,
      normalMap: this.pbrMaps.wall.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: this.pbrMaps.wall.roughnessMap,
      color:
        def.id === 'sunstone'
          ? 0xdcc5a0
          : def.id === 'frostline'
          ? 0xd2e2f0
          : def.id === 'citadel'
          ? 0x7a849c
          : def.id === 'harbor'
          ? 0xb8c4cc
          : 0xd2cdc3,
      roughness: 0.9,
      metalness: 0.05,
      envMapIntensity: 0.65,
    });
    const concreteMat = new THREE.MeshStandardMaterial({
      color: def.id === 'sunstone' ? 0xbfa987 : def.id === 'frostline' ? 0xb4c6d6 : def.id === 'citadel' ? 0x5c6478 : 0x8b8982,
      roughness: 0.88,
      metalness: 0.06,
      envMapIntensity: 0.65,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x58626d,
      roughness: 0.42,
      metalness: 0.68,
      envMapIntensity: 1.25,
    });
    const catwalkMat = new THREE.MeshStandardMaterial({
      map: this.pbrMaps.metal.map,
      normalMap: this.pbrMaps.metal.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: this.pbrMaps.metal.roughnessMap,
      color: 0xb4bec8,
      roughness: 0.52,
      metalness: 0.58,
      envMapIntensity: 1.15,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      map: this.pbrMaps.wood.map,
      normalMap: this.pbrMaps.wood.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: this.pbrMaps.wood.roughnessMap,
      color: 0xe6dac8,
      roughness: 0.86,
      metalness: 0.04,
      envMapIntensity: 0.65,
    });
    const sandbagMat = new THREE.MeshStandardMaterial({
      map: this.pbrMaps.sandbags.map,
      color: 0xdfd0b4,
      roughness: 0.95,
      metalness: 0.0,
    });

    const makeContainerMat = (tint: number) =>
      new THREE.MeshStandardMaterial({
        map: this.pbrMaps.container.map,
        normalMap: this.pbrMaps.container.normalMap,
        normalScale: new THREE.Vector2(1.1, 1.1),
        roughnessMap: this.pbrMaps.container.roughnessMap,
        color: tint,
        roughness: 0.62,
        metalness: 0.42,
        envMapIntensity: 1.15,
      });

    const containerRustMat = makeContainerMat(0xc76450);
    const containerOliveMat = makeContainerMat(0x7c8a6c);
    const containerNavyMat = makeContainerMat(0x567696);

    const inferSurfaceMaterial = (mat: THREE.Material): SurfaceMaterial => {
      if (mat === woodMat) return 'wood';
      if (mat === sandbagMat) return 'sand';
      if (
        mat === steelMat ||
        mat === catwalkMat ||
        mat === containerRustMat ||
        mat === containerOliveMat ||
        mat === containerNavyMat
      ) {
        return 'metal';
      }
      return id === 'sunstone' && mat === wallMat ? 'sand' : 'concrete';
    };

    const addBlock = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      isCover = true,
      surfaceMat?: SurfaceMaterial,
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y + h * 0.5, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      physics.addBox({
        minX: x - w * 0.5,
        maxX: x + w * 0.5,
        minY: y,
        maxY: y + h,
        minZ: z - d * 0.5,
        maxZ: z + d * 0.5,
        isCover,
        material: surfaceMat ?? inferSurfaceMaterial(mat),
      });
    };

    const addShippingContainer = (x: number, y: number, z: number, alongZ: boolean, mat: THREE.Material) => {
      const w = alongZ ? 2.5 : 6.2;
      const d = alongZ ? 6.2 : 2.5;
      const h = 2.6;
      addBlock(x, y, z, w, h, d, mat, true, 'metal');
      // Steel corner frame trim on top
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.14, d + 0.08), steelMat);
      trim.position.set(x, y + h - 0.05, z);
      trim.castShadow = true;
      this.group.add(trim);
    };

    const addSandbagBarricade = (x: number, z: number, w: number, d: number, h = 1.15) => {
      addBlock(x, 0, z, w, h, d, sandbagMat, true, 'sand');
      // Top rounded sandbag cap row
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.22, d * 0.82), sandbagMat);
      cap.position.set(x, h + 0.08, z);
      cap.castShadow = true;
      cap.receiveShadow = true;
      this.group.add(cap);
    };

    const addJerseyBarrier = (x: number, z: number, w: number, d: number) => {
      addBlock(x, 0, z, w, 1.05, d, concreteMat, true, 'concrete');
      // Tapered base plinth
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.28, d + 0.18), concreteMat);
      base.position.set(x, 0.14, z);
      base.receiveShadow = true;
      this.group.add(base);
    };

    const addOilDrums = (x: number, z: number) => {
      const colors = [0xa82e24, 0x4b5742, 0x454a4f];
      const offsets: [number, number][] = [
        [0, 0],
        [0.72, 0.25],
        [0.24, 0.74],
      ];
      offsets.forEach(([ox, oz], idx) => {
        const isExplosive = idx === 0;
        const drumGrp = new THREE.Group();
        drumGrp.position.set(x + ox, 0, z + oz);

        const drum = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 1.02, 14),
          new THREE.MeshStandardMaterial({ color: colors[idx % 3], roughness: 0.52, metalness: 0.48 }),
        );
        drum.position.y = 0.51;
        drum.castShadow = true;
        drum.receiveShadow = true;
        drumGrp.add(drum);

        if (isExplosive) {
          // High-visibility hazard stripe on explosive red fuel barrel
          const band = new THREE.Mesh(
            new THREE.CylinderGeometry(0.326, 0.326, 0.14, 14),
            new THREE.MeshStandardMaterial({ color: 0xe6b83a, roughness: 0.5, metalness: 0.2 }),
          );
          band.position.y = 0.56;
          drumGrp.add(band);

          const barrelId = `barrel_${this.barrels.length}`;
          const col = physics.addBox({
            minX: x + ox - 0.35,
            maxX: x + ox + 0.35,
            minY: 0,
            maxY: 1.05,
            minZ: z + oz - 0.35,
            maxZ: z + oz + 0.35,
            isCover: true,
            material: 'metal',
            barrelId,
          });
          this.barrels.push({
            id: barrelId,
            position: new THREE.Vector3(x + ox, 0.5, z + oz),
            hp: 40,
            exploded: false,
            mesh: drumGrp,
            collider: col,
          });
        } else {
          physics.addBox({
            minX: x + ox - 0.34,
            maxX: x + ox + 0.34,
            minY: 0,
            maxY: 1.05,
            minZ: z + oz - 0.34,
            maxZ: z + oz + 0.34,
            isCover: true,
            material: 'metal',
          });
        }
        this.group.add(drumGrp);
      });
    };

    const hazardTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd4a437,
      roughness: 0.55,
      metalness: 0.25,
    });
    const lampEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0xfff5dc,
      emissive: 0xffe6b2,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });

    const addCatwalk = (x: number, y: number, z: number, w: number, d: number, railX = false, railZ = false) => {
      addBlock(x, y, z, w, 0.32, d, catwalkMat, false, 'metal');
      // Guardrail posts, top/mid rails & safety curb trim
      const railH = 0.95;
      if (railZ) {
        const postCount = Math.max(2, Math.round(d / 3.4));
        for (const sx of [-w * 0.5 + 0.08, w * 0.5 - 0.08]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, d), steelMat);
          rail.position.set(x + sx, y + 0.32 + railH, z);
          rail.castShadow = true;
          this.group.add(rail);
          const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, d), steelMat);
          midRail.position.set(x + sx, y + 0.32 + railH * 0.5, z);
          this.group.add(midRail);
          const curb = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, d), hazardTrimMat);
          curb.position.set(x + sx, y + 0.34, z);
          this.group.add(curb);
          for (let i = 0; i <= postCount; i++) {
            const pz = z - d * 0.5 + 0.14 + ((d - 0.28) * i) / postCount;
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.065, railH + 0.06, 0.065), steelMat);
            post.position.set(x + sx, y + 0.32 + railH * 0.5, pz);
            post.castShadow = true;
            this.group.add(post);
          }
        }
      }
      if (railX) {
        const postCount = Math.max(2, Math.round(w / 3.4));
        for (const sz of [-d * 0.5 + 0.08, d * 0.5 - 0.08]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.07), steelMat);
          rail.position.set(x, y + 0.32 + railH, z + sz);
          rail.castShadow = true;
          this.group.add(rail);
          const midRail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.05), steelMat);
          midRail.position.set(x, y + 0.32 + railH * 0.5, z + sz);
          this.group.add(midRail);
          const curb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, 0.09), hazardTrimMat);
          curb.position.set(x, y + 0.34, z + sz);
          this.group.add(curb);
          for (let i = 0; i <= postCount; i++) {
            const px = x - w * 0.5 + 0.14 + ((w - 0.28) * i) / postCount;
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.065, railH + 0.06, 0.065), steelMat);
            post.position.set(px, y + 0.32 + railH * 0.5, z + sz);
            post.castShadow = true;
            this.group.add(post);
          }
        }
      }
    };

    const addRamp = (
      x: number,
      z: number,
      w: number,
      d: number,
      lowY: number,
      highY: number,
      axis: 'x' | 'z',
      dir: 1 | -1,
    ) => {
      const run = axis === 'x' ? w : d;
      const rise = highY - lowY;
      const len = Math.hypot(run, rise);
      const angle = Math.atan2(rise, run);

      const geom = axis === 'x' ? new THREE.BoxGeometry(len, 0.25, d) : new THREE.BoxGeometry(w, 0.25, len);
      const mesh = new THREE.Mesh(geom, catwalkMat);
      mesh.position.set(x, (lowY + highY) * 0.5 - 0.12, z);
      if (axis === 'x') mesh.rotation.z = dir === 1 ? angle : -angle;
      else mesh.rotation.x = dir === 1 ? -angle : angle;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);

      physics.addRamp({
        minX: x - w * 0.5,
        maxX: x + w * 0.5,
        minZ: z - d * 0.5,
        maxZ: z + d * 0.5,
        lowY,
        highY,
        axis,
        dir,
      });
    };

    // Perimeter Compound Walls (weathered concrete with vertical buttresses & conduits)
    const wallH = def.id === 'foundry' || def.id === 'harbor' ? 6.8 : 6.2;
    addBlock(0, 0, -34.5, 70, wallH, 1.5, wallMat, false);
    addBlock(0, 0, 34.5, 70, wallH, 1.5, wallMat, false);
    addBlock(-34.5, 0, 0, 1.5, wallH, 70, wallMat, false);
    addBlock(34.5, 0, 0, 1.5, wallH, 70, wallMat, false);

    // Concrete wall buttresses along perimeter
    for (let i = -28; i <= 28; i += 14) {
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, wallH + 0.3, 1.9), concreteMat);
      b1.position.set(i, (wallH + 0.3) * 0.5, -34.2);
      b1.castShadow = true;
      this.group.add(b1);
      const b2 = b1.clone();
      b2.position.set(i, (wallH + 0.3) * 0.5, 34.2);
      this.group.add(b2);
      const b3 = new THREE.Mesh(new THREE.BoxGeometry(1.9, wallH + 0.3, 0.9), concreteMat);
      b3.position.set(-34.2, (wallH + 0.3) * 0.5, i);
      b3.castShadow = true;
      this.group.add(b3);
      const b4 = b3.clone();
      b4.position.set(34.2, (wallH + 0.3) * 0.5, i);
      this.group.add(b4);
    }

    // Perimeter industrial floodlight towers at all four corners
    const towerCorners: [number, number][] = [
      [-32.4, -32.4],
      [32.4, -32.4],
      [-32.4, 32.4],
      [32.4, 32.4],
    ];
    for (const [tx, tz] of towerCorners) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 13.5, 8), steelMat);
      mast.position.set(tx, 6.75, tz);
      mast.castShadow = true;
      this.group.add(mast);

      const yawToCenter = Math.atan2(-tx, -tz);
      const headGrp = new THREE.Group();
      headGrp.position.set(tx, 13.2, tz);
      headGrp.rotation.y = yawToCenter;

      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 0.26), steelMat);
      headGrp.add(bar);
      for (const lx of [-0.7, 0, 0.7]) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.16), lampEmissiveMat);
        lamp.position.set(lx, -0.05, 0.14);
        lamp.rotation.x = 0.35;
        headGrp.add(lamp);
      }
      this.group.add(headGrp);
    }

    // Distant exterior industrial compound skyline (outside walls for authentic atmosphere)
    const skylineMat = new THREE.MeshStandardMaterial({
      color:
        def.id === 'sunstone'
          ? 0x9e896e
          : def.id === 'frostline'
          ? 0x96aec2
          : def.id === 'citadel'
          ? 0x2a334a
          : 0x5c6670,
      roughness: 0.95,
    });
    const distantBuildings: [number, number, number, number, number][] = [
      [-55, -52, 22, 16, 14],
      [-20, -60, 28, 13, 16],
      [25, -56, 24, 19, 15],
      [58, -44, 18, 14, 20],
      [-58, 12, 16, 15, 24],
      [58, 14, 16, 18, 22],
      [-45, 58, 26, 14, 14],
      [35, 58, 22, 16, 14],
    ];
    for (const [bx, bz, bw, bh, bd] of distantBuildings) {
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), skylineMat);
      bldg.position.set(bx, bh * 0.5, bz);
      this.group.add(bldg);
    }
    // Distant industrial radio tower with red aviation warning beacon
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.4, 34, 6), steelMat);
    tower.position.set(48, 17, -50);
    this.group.add(tower);
    const avBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff3b30 }),
    );
    avBeacon.position.set(48, 34.4, -50);
    this.group.add(avBeacon);

    if (def.id === 'foundry') {
      // Foundry — Open-Air Industrial Compound with catwalks, overhead gantries & shipping containers
      addCatwalk(-15.5, 3.25, 0, 4.6, 32, false, true);
      addCatwalk(15.5, 3.25, 0, 4.6, 32, false, true);
      addCatwalk(0, 3.25, -15, 26.5, 4.2, true, false);
      addCatwalk(0, 3.25, 13.5, 26.5, 4.2, true, false);

      for (const gz of [-14, 0]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(68, 0.55, 0.55), steelMat);
        beam.position.set(0, 12.6, gz);
        beam.castShadow = true;
        this.group.add(beam);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(18, 0.62, 0.62), hazardTrimMat);
        stripe.position.set(gz < 0 ? -8 : 10, 12.6, gz);
        this.group.add(stripe);
      }

      addRamp(-15.5, 20.5, 4.2, 9, 0, 3.57, 'z', -1);
      addRamp(15.5, 20.5, 4.2, 9, 0, 3.57, 'z', -1);
      addRamp(-15.5, -20.5, 4.2, 9, 0, 3.57, 'z', 1);
      addRamp(15.5, -20.5, 4.2, 9, 0, 3.57, 'z', 1);

      for (const px of [-17.5, -13.5, 13.5, 17.5]) {
        for (const pz of [-15, 0, 13.5]) {
          addBlock(px, 0, pz, 0.5, 3.3, 0.5, steelMat, true);
        }
      }

      addShippingContainer(-9.5, 0, 8.5, false, containerRustMat);
      addShippingContainer(9.5, 0, 8.5, false, containerOliveMat);
      addShippingContainer(-9.5, 0, -8.5, false, containerNavyMat);
      addShippingContainer(9.5, 0, -8.5, false, containerRustMat);
      addShippingContainer(-25.5, 0, -7, true, containerOliveMat);
      addShippingContainer(25.5, 0, 7, true, containerNavyMat);

      addBlock(-5.5, 0, 15.5, 2.0, 1.5, 2.0, woodMat, true);
      addBlock(-5.5, 1.5, 15.5, 1.2, 1.0, 1.2, woodMat, true);
      addBlock(5.5, 0, 15.5, 2.0, 1.5, 2.0, woodMat, true);
      addBlock(-23, 0, 10, 2.4, 1.8, 2.4, woodMat, true);
      addBlock(23, 0, -10, 2.4, 1.8, 2.4, woodMat, true);
      addBlock(0, 0, -21, 2.6, 1.6, 2.0, woodMat, true);

      addSandbagBarricade(-4.8, -2.0, 1.1, 4.4);
      addSandbagBarricade(4.8, -2.0, 1.1, 4.4);
      addJerseyBarrier(-3.5, 4.5, 3.6, 0.8);
      addJerseyBarrier(3.5, -8.5, 3.6, 0.8);

      addOilDrums(-11.5, 3.0);
      addOilDrums(10.5, -3.5);
      addOilDrums(-21, -14);
      addOilDrums(21, 14);
    } else if (def.id === 'sunstone') {
      // Sunstone — Desert Outpost with sandstone bunkers, watch-terrace & sandbag lanes
      addBlock(-18, 0, -12, 9, 5.2, 8, wallMat, true);
      addBlock(18, 0, -12, 9, 5.2, 8, wallMat, true);
      addBlock(-19, 0, 10, 7, 4.4, 8, wallMat, true);
      addBlock(19, 0, 10, 7, 4.4, 8, wallMat, true);
      addCatwalk(0, 2.2, -14, 10, 6, true, false);
      addRamp(-8.5, -14, 7, 4.5, 0, 2.55, 'x', 1);
      addRamp(8.5, -14, 7, 4.5, 0, 2.55, 'x', -1);

      addShippingContainer(-8.5, 0, 6.5, false, containerOliveMat);
      addShippingContainer(8.5, 0, 6.5, false, containerRustMat);
      addBlock(-6.5, 0, -5, 2.4, 1.6, 2.4, woodMat, true);
      addBlock(6.5, 0, -5, 2.4, 1.6, 2.4, woodMat, true);
      addSandbagBarricade(0, -1, 4.2, 1.1);
      addOilDrums(-12, 0);
      addOilDrums(12, 0);
    } else if (def.id === 'frostline') {
      // Frostline — Arctic Research Base with cryo-lab modules, ice-blue reactor silos & elevated comms deck
      const cryoAccentMat = new THREE.MeshStandardMaterial({
        color: 0x5ce8ff,
        emissive: 0x2ec8f0,
        emissiveIntensity: 1.4,
        roughness: 0.25,
        metalness: 0.5,
      });
      const labMat = new THREE.MeshStandardMaterial({
        color: 0xdce6f0,
        roughness: 0.52,
        metalness: 0.22,
        envMapIntensity: 1.0,
      });

      // North & South Research Lab Bunkers
      addBlock(-14, 0, -13, 8, 4.6, 7, labMat, true, 'concrete');
      addBlock(14, 0, -13, 8, 4.6, 7, labMat, true, 'concrete');
      addBlock(-22, 0, 8, 6, 4.2, 8, labMat, true, 'concrete');
      addBlock(22, 0, 8, 6, 4.2, 8, labMat, true, 'concrete');

      // Glowing Cryo Silos flanking Mid
      for (const sx of [-7.5, 7.5]) {
        const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 5.2, 14), steelMat);
        silo.position.set(sx, 2.6, -2);
        silo.castShadow = true;
        this.group.add(silo);
        const coreRing = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.45, 14), cryoAccentMat);
        coreRing.position.set(sx, 3.2, -2);
        this.group.add(coreRing);
        physics.addBox({
          minX: sx - 1.2,
          maxX: sx + 1.2,
          minY: 0,
          maxY: 5.2,
          minZ: -3.2,
          maxZ: -0.8,
          isCover: true,
          material: 'metal',
        });
      }

      // Elevated Arctic Comms Bridge across Mid-North
      addCatwalk(0, 3.25, -10, 22, 4.4, true, false);
      addRamp(-14.5, -10, 7, 4.2, 0, 3.57, 'x', 1);
      addRamp(14.5, -10, 7, 4.2, 0, 3.57, 'x', -1);

      addShippingContainer(-10, 0, 9.5, false, containerNavyMat);
      addShippingContainer(10, 0, 9.5, false, containerNavyMat);
      addJerseyBarrier(-4.2, 4.5, 3.8, 0.85);
      addJerseyBarrier(4.2, 4.5, 3.8, 0.85);
      addBlock(-12, 0, 2, 2.0, 1.5, 2.0, woodMat, true);
      addBlock(12, 0, 2, 2.0, 1.5, 2.0, woodMat, true);
      addOilDrums(0, 11);
      addOilDrums(-16, -2);
      addOilDrums(16, -2);
    } else if (def.id === 'citadel') {
      // Citadel — Neon Urban Plaza with twilight skyline, glowing cyan/magenta architectural trim & overpass skybridge
      const neonCyan = new THREE.MeshStandardMaterial({
        color: 0x5ce8ff,
        emissive: 0x38d9ff,
        emissiveIntensity: 2.2,
        roughness: 0.2,
      });
      const neonMagenta = new THREE.MeshStandardMaterial({
        color: 0xff5ca8,
        emissive: 0xff3b94,
        emissiveIntensity: 2.0,
        roughness: 0.2,
      });

      addBlock(-21, 0, -14, 10, 9.5, 10, wallMat, true);
      addBlock(21, 0, -14, 10, 9.5, 10, wallMat, true);
      addBlock(-21, 0, 12, 10, 8.5, 10, wallMat, true);
      addBlock(21, 0, 12, 10, 8.5, 10, wallMat, true);

      // Glowing neon architectural trim strips on urban towers
      for (const [nx, nz, mat] of [
        [-15.9, -14, neonCyan],
        [15.9, -14, neonMagenta],
        [-15.9, 12, neonMagenta],
        [15.9, 12, neonCyan],
      ] as [number, number, THREE.Material][]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7.2, 0.45), mat);
        strip.position.set(nx, 4.2, nz);
        this.group.add(strip);
      }

      addCatwalk(0, 3.25, 0, 28, 4.8, true, false);
      addRamp(-18, 0, 8, 4.4, 0, 3.6, 'x', 1);
      addRamp(18, 0, 8, 4.4, 0, 3.6, 'x', -1);

      const bridgeGlow = new THREE.Mesh(new THREE.BoxGeometry(27.5, 0.14, 0.18), neonCyan);
      bridgeGlow.position.set(0, 3.22, 2.45);
      this.group.add(bridgeGlow);
      const bridgeGlow2 = bridgeGlow.clone();
      bridgeGlow2.position.z = -2.45;
      this.group.add(bridgeGlow2);

      addShippingContainer(-8, 0, 9.5, false, containerNavyMat);
      addShippingContainer(8, 0, -9.5, false, containerRustMat);
      addJerseyBarrier(8, 9.5, 4.5, 0.9);
      addJerseyBarrier(-8, -9.5, 4.5, 0.9);
      addBlock(-12, 0, 3, 2.0, 1.5, 2.0, woodMat, true);
      addBlock(12, 0, -3, 2.0, 1.5, 2.0, woodMat, true);
      addOilDrums(-5, 14);
      addOilDrums(5, -14);
    } else {
      // Harbor — Coastal Shipping Yard with 2-tier stacked containers, dockside cranes & three-lane cargo corridors
      addShippingContainer(-10, 0, 10, true, containerRustMat);
      addShippingContainer(10, 0, 10, true, containerNavyMat);
      addShippingContainer(-10, 0, -10, true, containerOliveMat);
      addShippingContainer(10, 0, -10, true, containerRustMat);
      // 2nd-tier stacked shipping containers for vertical coastal shipyard silhouette
      addShippingContainer(-10, 2.6, -10, true, containerNavyMat);
      addShippingContainer(10, 2.6, 10, true, containerOliveMat);

      addShippingContainer(-23, 0, -10, false, containerRustMat);
      addShippingContainer(23, 0, 10, false, containerNavyMat);
      addShippingContainer(0, 0, -16, false, containerOliveMat);

      // Dockside elevated crane walkways on West & East flanks
      addCatwalk(-23.5, 3.25, 4, 4.2, 20, false, true);
      addCatwalk(23.5, 3.25, -4, 4.2, 20, false, true);
      addRamp(-23.5, 18.5, 4.0, 9, 0, 3.57, 'z', -1);
      addRamp(23.5, -18.5, 4.0, 9, 0, 3.57, 'z', 1);

      // High harbor gantry crane beam
      const craneBeam = new THREE.Mesh(new THREE.BoxGeometry(66, 0.65, 0.8), hazardTrimMat);
      craneBeam.position.set(0, 12.2, -4);
      craneBeam.castShadow = true;
      this.group.add(craneBeam);

      addBlock(-4.5, 0, 4, 2.2, 1.6, 2.2, woodMat, true);
      addBlock(4.5, 0, -4, 2.2, 1.6, 2.2, woodMat, true);
      addJerseyBarrier(0, 8, 4.2, 0.85);
      addJerseyBarrier(0, -8, 4.2, 0.85);
      addSandbagBarricade(-16, 2, 1.1, 4.2);
      addSandbagBarricade(16, -2, 1.1, 4.2);
      addOilDrums(-5, -13);
      addOilDrums(5, 13);
    }

    // Marked Tactical Sites (Site A & Site B) with stenciled floor markings & subtle beacons
    for (const cpDef of def.controlPoints) {
      const pos = new THREE.Vector3(...cpDef.pos);

      // Painted tactical site floor decal with hazard brackets and bold "SITE A" / "SITE B" stencil
      const decalTex = this.createSiteDecalTexture(cpDef.id);
      const decalGeo = new THREE.PlaneGeometry(cpDef.radius * 2, cpDef.radius * 2);
      const decalMat = new THREE.MeshBasicMaterial({
        map: decalTex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      const decalMesh = new THREE.Mesh(decalGeo, decalMat);
      decalMesh.rotation.x = -Math.PI / 2;
      decalMesh.position.set(pos.x, pos.y + 0.025, pos.z);
      this.group.add(decalMesh);

      // Subtle painted tactical zone border ring on the ground
      const ringGeo = new THREE.RingGeometry(cpDef.radius - 0.16, cpDef.radius, 40);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xe6be56,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.52,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(pos.x, pos.y + 0.032, pos.z);
      this.group.add(ringMesh);

      // Subtle translucent tactical beacon column so players can orient toward Site A & Site B
      const pillarGeo = new THREE.CylinderGeometry(0.18, 0.36, 7.2, 16, 1, true);
      const pillarMat = new THREE.MeshBasicMaterial({
        color: 0xe8c45e,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const pillarMesh = new THREE.Mesh(pillarGeo, pillarMat);
      pillarMesh.position.set(pos.x, pos.y + 3.6, pos.z);
      this.group.add(pillarMesh);

      // Rugged military radio/comms crate + whip antenna + LED status beacon
      const stationGrp = new THREE.Group();
      stationGrp.position.set(pos.x, pos.y, pos.z);
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.55, 0.65),
        new THREE.MeshStandardMaterial({ color: 0x3b4235, roughness: 0.72, metalness: 0.25 }),
      );
      crate.position.y = 0.28;
      crate.castShadow = true;
      crate.receiveShadow = true;
      stationGrp.add(crate);

      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 2.2, 8), steelMat);
      antenna.position.set(0.32, 1.45, -0.18);
      stationGrp.add(antenna);

      const beaconMat = new THREE.MeshStandardMaterial({
        color: 0xe6c86e,
        emissive: 0xe6c86e,
        emissiveIntensity: 1.6,
        roughness: 0.3,
      });
      const beaconMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.14, 12), beaconMat);
      beaconMesh.position.set(-0.22, 0.62, 0);
      stationGrp.add(beaconMesh);
      this.group.add(stationGrp);

      this.controlPoints.push({
        id: cpDef.id,
        label: cpDef.label,
        position: pos,
        radius: cpDef.radius,
        owner: 'neutral',
        progress: 0,
        ringMesh,
        beaconMesh,
        pillarMesh,
      });
    }

    // Translucent Buy Phase Spawn Barrier walls (z = +16 for Alpha, z = -16 for Hostile)
    this.buyBarrierGroup = new THREE.Group();
    const barrierMat = new THREE.MeshBasicMaterial({
      color: 0x4ae6ff,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const alphaBarrier = new THREE.Mesh(new THREE.PlaneGeometry(66, 5.5), barrierMat);
    alphaBarrier.position.set(0, 2.75, 16);
    const hostileBarrier = new THREE.Mesh(new THREE.PlaneGeometry(66, 5.5), barrierMat);
    hostileBarrier.position.set(0, 2.75, -16);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0x7ef8ff, transparent: true, opacity: 0.7 });
    const alphaLine = new THREE.Mesh(new THREE.BoxGeometry(66, 0.06, 0.08), lineMat);
    alphaLine.position.set(0, 0.04, 16);
    this.buyBarrierGroup.add(alphaBarrier, hostileBarrier, alphaLine);
    this.buyBarrierGroup.visible = false;
    this.group.add(this.buyBarrierGroup);

    // 3D Energy Charge Device (placed on Site A or B when armed)
    this.chargeGroup = new THREE.Group();
    const baseMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: 0x22282d, roughness: 0.45, metalness: 0.72 }),
    );
    baseMesh.position.y = 0.09;
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xff5a36,
      emissive: 0xff4522,
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.3,
    });
    this.chargeCoreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), coreMat);
    this.chargeCoreMesh.position.y = 0.46;

    const ringPulseMat = new THREE.MeshBasicMaterial({
      color: 0xff5a36,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.chargeRingMesh = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 28), ringPulseMat);
    this.chargeRingMesh.rotation.x = -Math.PI / 2;
    this.chargeRingMesh.position.y = 0.06;

    this.chargeLight = new THREE.PointLight(0xff4a2a, 5.5, 11, 1.8);
    this.chargeLight.position.set(0, 0.7, 0);

    this.chargeGroup.add(baseMesh, this.chargeCoreMesh, this.chargeRingMesh, this.chargeLight);
    this.chargeGroup.visible = false;
    this.group.add(this.chargeGroup);

    // Grounded Military Supply Cases
    def.pickups.forEach((pk, idx) => {
      const prop = new THREE.Group();
      prop.position.set(pk.pos[0], pk.pos[1], pk.pos[2]);

      if (pk.type === 'health') {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.52, 0.22, 0.38),
          new THREE.MeshStandardMaterial({ color: 0xd9dfd9, roughness: 0.55, metalness: 0.1 }),
        );
        box.position.y = 0.11;
        box.castShadow = true;
        box.receiveShadow = true;
        const crossMat = new THREE.MeshBasicMaterial({ color: 0xc92828 });
        const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.055), crossMat);
        c1.position.y = 0.225;
        const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.02, 0.18), crossMat);
        c2.position.y = 0.225;
        prop.add(box, c1, c2);
      } else if (pk.type === 'armor') {
        const caseMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.56, 0.24, 0.44),
          new THREE.MeshStandardMaterial({ color: 0x2a3440, roughness: 0.58, metalness: 0.35 }),
        );
        caseMesh.position.y = 0.12;
        caseMesh.castShadow = true;
        caseMesh.receiveShadow = true;
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.57, 0.05, 0.14),
          new THREE.MeshStandardMaterial({ color: 0x4b87b8, roughness: 0.5 }),
        );
        stripe.position.y = 0.23;
        prop.add(caseMesh, stripe);
      } else {
        const tin = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.28, 0.26),
          new THREE.MeshStandardMaterial({ color: 0x434d36, roughness: 0.65, metalness: 0.38 }),
        );
        tin.position.y = 0.14;
        tin.castShadow = true;
        tin.receiveShadow = true;
        const stencil = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.06, 0.27),
          new THREE.MeshStandardMaterial({ color: 0xd4a938, roughness: 0.6 }),
        );
        stencil.position.y = 0.15;
        prop.add(tin, stencil);
      }

      this.group.add(prop);

      this.pickups.push({
        id: `pk_${idx}`,
        type: pk.type,
        position: new THREE.Vector3(pk.pos[0], pk.pos[1], pk.pos[2]),
        active: true,
        respawnTimer: 0,
        mesh: prop,
      });
    });

    scene.add(this.group);
    return def;
  }

  private createSiteDecalTexture(siteId: string): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 512);

    // Subtle tactical zone fill
    ctx.fillStyle = 'rgba(218, 178, 76, 0.10)';
    ctx.beginPath();
    ctx.arc(256, 256, 232, 0, Math.PI * 2);
    ctx.fill();

    // Dashed inner tactical ring
    ctx.strokeStyle = 'rgba(242, 206, 102, 0.72)';
    ctx.lineWidth = 8;
    ctx.setLineDash([28, 18]);
    ctx.beginPath();
    ctx.arc(256, 256, 214, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Corner chevron brackets
    ctx.strokeStyle = 'rgba(248, 218, 118, 0.92)';
    ctx.lineWidth = 10;
    const pad = 74;
    const len = 54;
    const corners: [number, number, number, number][] = [
      [pad, pad, 1, 1],
      [512 - pad, pad, -1, 1],
      [pad, 512 - pad, 1, -1],
      [512 - pad, 512 - pad, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * len, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * len);
      ctx.stroke();
    }

    // Stenciled "SITE A" / "SITE B" label
    ctx.fillStyle = 'rgba(248, 224, 140, 0.88)';
    ctx.font = 'bold 54px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SITE', 256, 198);
    ctx.font = 'bold 148px monospace';
    ctx.fillText(siteId, 256, 304);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  public setBuyBarrierVisible(visible: boolean): void {
    if (this.buyBarrierGroup) {
      this.buyBarrierGroup.visible = visible;
    }
  }

  public setEnergyChargeVisual(armed: boolean, pos?: THREE.Vector3, urgency = 0, time = 0): void {
    if (!this.chargeGroup) return;
    this.chargeGroup.visible = armed;
    if (!armed || !pos) return;
    this.chargeGroup.position.copy(pos);
    const pulseRate = 3.2 + urgency * 12.0;
    const pulse = 0.5 + 0.5 * Math.sin(time * pulseRate);
    if (this.chargeCoreMesh) {
      this.chargeCoreMesh.rotation.y = time * (2.2 + urgency * 5.0);
      this.chargeCoreMesh.position.y = 0.48 + Math.sin(time * 4.0) * 0.05;
      const mat = this.chargeCoreMesh.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 1.4 + pulse * 2.8;
    }
    if (this.chargeRingMesh) {
      const expand = (time * (0.9 + urgency * 1.8)) % 1;
      const s = 1 + expand * 5.2;
      this.chargeRingMesh.scale.setScalar(s);
      (this.chargeRingMesh.material as THREE.MeshBasicMaterial).opacity = (1 - expand) * 0.65;
    }
    if (this.chargeLight) {
      this.chargeLight.intensity = 3.5 + pulse * 6.5;
    }
  }

  public updateVisuals(time: number, dt: number, armedSiteId?: string | null): void {
    for (const cp of this.controlPoints) {
      const isArmedHere = armedSiteId === cp.id;
      const color = isArmedHere
        ? 0xff4538
        : cp.owner === 'alpha'
        ? 0x3fa9e0
        : cp.owner === 'hostile'
        ? 0xd9453d
        : 0xe6be56;
      if (cp.ringMesh) {
        (cp.ringMesh.material as THREE.MeshBasicMaterial).color.setHex(color);
      }
      if (cp.beaconMesh) {
        const mat = cp.beaconMesh.material as THREE.MeshStandardMaterial;
        mat.color.setHex(color);
        mat.emissive.setHex(color);
        mat.emissiveIntensity = isArmedHere ? 2.2 + Math.sin(time * 12) * 1.0 : 1.5;
      }
      if (cp.pillarMesh) {
        const pMat = cp.pillarMesh.material as THREE.MeshBasicMaterial;
        pMat.color.setHex(color);
        pMat.opacity = isArmedHere ? 0.22 + Math.sin(time * 10) * 0.08 : 0.12;
      }
    }

    for (const pk of this.pickups) {
      if (!pk.active) {
        pk.respawnTimer -= dt;
        if (pk.respawnTimer <= 0) {
          pk.active = true;
          if (pk.mesh) pk.mesh.visible = true;
        }
      }
    }
  }
}
