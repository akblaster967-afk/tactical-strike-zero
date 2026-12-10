import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ControlPoint, Difficulty, EnergyChargeState, GameMode, MapDefinition, OperativeId, RoundPhase, SquadRole, SurfaceMaterial, Team } from './types';
import { PhysicsWorld } from './physics';
import { OPERATIVE_LIST } from './operatives';

type BotBehaviorState = 'patrol' | 'engage' | 'suppress' | 'seek_cover' | 'capture';

export interface BotEntity {
  id: string;
  name: string;
  operativeId: OperativeId;
  accentHex: number;
  team: Team;
  weaponName: string;
  mesh: THREE.Group;
  allyMarker: THREE.Mesh | null;
  outlineMesh: THREE.Mesh | null;
  legL: THREE.Object3D | null;
  legR: THREE.Object3D | null;
  torso: THREE.Object3D | null;
  arms: THREE.Object3D | null;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  kills: number;
  deaths: number;
  state: BotBehaviorState;
  targetPos: THREE.Vector3;
  fireCooldown: number;
  burstLeft: number;
  burstPause: number;
  thinkTimer: number;
  stunTimer: number;
  slowTimer: number;
  flinchTimer: number;
  crouchFactor: number;
  peekTimer: number;
  peeking: boolean;
  animPhase: number;
  spottedTimer: number;
  plantTimer: number;
  defuseTimer: number;
}

const BOT_WEAPONS = ['VX-47', 'VIPER-7', 'PULSE-55', 'BREACHER-12', 'WRAITH-9', 'TALON-76'];

const DIFF_CONFIG: Record<Difficulty, { hp: number; accuracy: number; fireRate: number; damage: number; sight: number }> = {
  easy: { hp: 85, accuracy: 0.14, fireRate: 0.45, damage: 7, sight: 36 },
  medium: { hp: 100, accuracy: 0.085, fireRate: 0.28, damage: 10, sight: 44 },
  hard: { hp: 120, accuracy: 0.048, fireRate: 0.19, damage: 13, sight: 54 },
};

export class BotManager {
  public bots: BotEntity[] = [];
  private templateModel: THREE.Group | null = null;
  private modelReady = false;
  private scene: THREE.Scene;
  private ultimateHighlight = false;

  public onBotFire?: (
    from: THREE.Vector3,
    to: THREE.Vector3,
    team: Team,
    hitNormal?: THREE.Vector3,
    hitMaterial?: SurfaceMaterial,
  ) => void;
  public onBarrierHit?: (point: THREE.Vector3, normal: THREE.Vector3) => void;
  public onPlayerHit?: (damage: number, attackerName: string, attackerPos: THREE.Vector3, weaponName: string) => void;
  public onKill?: (
    killerName: string,
    killerTeam: Team,
    victimName: string,
    victimTeam: Team,
    weaponName: string,
    headshot?: boolean,
    victimPos?: THREE.Vector3,
  ) => void;
  public onBotArmedCharge?: (siteId: string, pos: THREE.Vector3, botName: string) => void;
  public onBotDefusedCharge?: (botName: string) => void;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.loadBotModel();
  }

  public setUltimateHighlight(active: boolean): void {
    this.ultimateHighlight = active;
    for (const bot of this.bots) {
      if (bot.outlineMesh) {
        bot.outlineMesh.visible = active && bot.alive && bot.team === 'hostile';
      }
    }
  }

  private async loadBotModel(): Promise<void> {
    const loader = new GLTFLoader();
    try {
      const gltf = await loader.loadAsync('assets/models/bot_trooper.glb');
      const box = new THREE.Box3().setFromObject(gltf.scene);
      gltf.scene.position.y -= box.min.y;
      gltf.scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      this.templateModel = gltf.scene;
      this.modelReady = true;
      for (const b of this.bots) {
        this.attachVisuals(b);
      }
    } catch {
      this.modelReady = false;
    }
  }

  private attachVisuals(bot: BotEntity): void {
    for (let i = bot.mesh.children.length - 1; i >= 0; i--) {
      const child = bot.mesh.children[i];
      if (child !== bot.allyMarker && child !== bot.outlineMesh) bot.mesh.remove(child);
    }
    bot.legL = null;
    bot.legR = null;
    bot.torso = null;
    bot.arms = null;

    const isHostile = bot.team === 'hostile';
    const uniformHex = isHostile ? 0x5c533c : 0x2c3c4c;
    const vestHex = isHostile ? 0x2c2922 : 0x1b2128;
    const helmetHex = isHostile ? 0x423d32 : 0x212932;
    const accentHex = bot.accentHex || (isHostile ? 0x992822 : 0x2a7ea8);
    const visorHex = bot.accentHex || (isHostile ? 0x6b3518 : 0x1c4a5e);

    if (this.modelReady && this.templateModel) {
      const clone = this.templateModel.clone(true);
      clone.traverse((obj) => {
        if (obj.name === 'Leg_L') bot.legL = obj;
        else if (obj.name === 'Leg_R') bot.legR = obj;
        else if (obj.name === 'Torso') bot.torso = obj;
        else if (obj.name === 'Arms_Rifle') bot.arms = obj;

        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          const origMat = m.material as THREE.MeshStandardMaterial;
          const mat = origMat.clone();
          if (origMat.name.includes('Uniform')) {
            mat.color.setHex(uniformHex);
          } else if (origMat.name.includes('Vest')) {
            mat.color.setHex(vestHex);
          } else if (origMat.name.includes('Helmet')) {
            mat.color.setHex(helmetHex);
          } else if (origMat.name.includes('Accent')) {
            mat.color.setHex(accentHex);
          } else if (origMat.name.includes('Visor')) {
            mat.color.setHex(visorHex);
            mat.emissive.setHex(visorHex);
            mat.emissiveIntensity = 0.55;
          }
          m.material = mat;
        }
      });
      bot.mesh.add(clone);
    } else {
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.28, 1.12, 6, 12),
        new THREE.MeshStandardMaterial({ color: uniformHex, metalness: 0.1, roughness: 0.8 }),
      );
      body.position.y = 0.9;
      body.castShadow = true;
      bot.mesh.add(body);
    }
  }

  public clear(): void {
    for (const b of this.bots) {
      this.scene.remove(b.mesh);
    }
    this.bots = [];
  }

  public revealHostiles(duration: number): void {
    for (const b of this.bots) {
      if (b.alive && b.team === 'hostile') {
        b.spottedTimer = Math.max(b.spottedTimer, duration);
      }
    }
  }

  public spawnRoster(
    mode: GameMode,
    difficulty: Difficulty,
    mapDef: MapDefinition,
    wave = 1,
    playerOperativeId: OperativeId = 'stryker',
  ): void {
    this.clear();
    const cfg = DIFF_CONFIG[difficulty];

    const isRoundMode = mode === 'competitive' || mode === 'unrated';
    const alphaCount = isRoundMode || mode === 'tdm' ? 4 : 0;
    const hostileCount = mode === 'deathmatch' ? 7 : mode === 'practice' ? 6 : 5;

    const alphaPool = OPERATIVE_LIST.filter((o) => o.id !== playerOperativeId);
    const hostilePool = [...OPERATIVE_LIST].reverse();

    for (let i = 0; i < alphaCount; i++) {
      const op = alphaPool[i % alphaPool.length];
      const sp = mapDef.alphaSpawns[i % mapDef.alphaSpawns.length].clone();
      sp.x += i >= mapDef.alphaSpawns.length ? (i % 2 === 0 ? -1.5 : 1.5) : 0;
      this.createBot(
        `alpha_${i}`,
        op.name,
        op.id,
        op.accentHex,
        'alpha',
        sp,
        cfg.hp,
        BOT_WEAPONS[i % BOT_WEAPONS.length],
      );
    }

    // Practice Range target dummies placed at clear varying distances (12m, 18m, 26m, 34m, 42m, 50m)
    const rangePositions: [number, number, number][] = [
      [-6, 0, 14],
      [6, 0, 14],
      [0, 0, 8],
      [-10, 0, 0],
      [10, 0, -6],
      [0, 0, -18],
    ];

    for (let i = 0; i < hostileCount; i++) {
      const op = hostilePool[i % hostilePool.length];
      let sp: THREE.Vector3;
      if (mode === 'practice') {
        const rp = rangePositions[i % rangePositions.length];
        sp = new THREE.Vector3(rp[0], rp[1], rp[2]);
      } else {
        sp = mapDef.hostileSpawns[i % mapDef.hostileSpawns.length].clone();
        const offset = new THREE.Vector3((i % 2 === 0 ? -1 : 1) * 1.3, 0, (i % 3) * 0.7);
        sp.add(offset);
      }
      this.createBot(
        `hostile_${i}`,
        mode === 'practice' ? `TARGET-0${i + 1}` : `SYN·${op.name}`,
        op.id,
        mode === 'practice' ? 0xffb84d : op.accentHex,
        'hostile',
        sp,
        mode === 'practice' ? 100 : cfg.hp,
        BOT_WEAPONS[i % BOT_WEAPONS.length],
      );
    }
  }

  public resetForRound(mapDef: MapDefinition, difficulty: Difficulty): void {
    const cfg = DIFF_CONFIG[difficulty];
    let aIdx = 0;
    let hIdx = 0;
    for (const bot of this.bots) {
      if (bot.team === 'alpha') {
        const sp = mapDef.alphaSpawns[aIdx % mapDef.alphaSpawns.length].clone();
        bot.pos.copy(sp);
        bot.yaw = 0;
        aIdx++;
      } else {
        const sp = mapDef.hostileSpawns[hIdx % mapDef.hostileSpawns.length].clone();
        sp.x += (hIdx % 2 === 0 ? -1 : 1) * 1.1;
        bot.pos.copy(sp);
        bot.yaw = Math.PI;
        hIdx++;
      }
      bot.vel.set(0, 0, 0);
      bot.hp = cfg.hp;
      bot.maxHp = cfg.hp;
      bot.alive = true;
      bot.respawnTimer = 0;
      bot.state = 'patrol';
      bot.targetPos.copy(bot.pos);
      bot.stunTimer = 0;
      bot.slowTimer = 0;
      bot.flinchTimer = 0;
      bot.crouchFactor = 0;
      bot.spottedTimer = 0;
      bot.plantTimer = 0;
      bot.defuseTimer = 0;
      bot.mesh.visible = true;
      bot.mesh.position.copy(bot.pos);
      bot.mesh.rotation.y = bot.yaw;
      if (bot.outlineMesh) {
        bot.outlineMesh.visible = this.ultimateHighlight && bot.team === 'hostile';
      }
    }
  }

  private createBot(
    id: string,
    name: string,
    operativeId: OperativeId,
    accentHex: number,
    team: Team,
    spawn: THREE.Vector3,
    maxHp: number,
    weaponName: string,
  ): void {
    const group = new THREE.Group();
    group.position.copy(spawn);

    let allyMarker: THREE.Mesh | null = null;
    if (team === 'alpha') {
      const markerGeo = new THREE.ConeGeometry(0.08, 0.14, 3);
      markerGeo.rotateX(Math.PI);
      allyMarker = new THREE.Mesh(
        markerGeo,
        new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.85 }),
      );
      allyMarker.position.set(0, 2.02, 0);
      group.add(allyMarker);
    }

    // Apex Overcharge / Recon enemy silhouette/outline highlight shell (hostiles only)
    let outlineMesh: THREE.Mesh | null = null;
    if (team === 'hostile') {
      const shellGeo = new THREE.CapsuleGeometry(0.42, 1.12, 6, 12);
      const shellMat = new THREE.MeshBasicMaterial({
        color: 0xff4238,
        transparent: true,
        opacity: 0.34,
        side: THREE.BackSide,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });
      outlineMesh = new THREE.Mesh(shellGeo, shellMat);
      outlineMesh.position.y = 0.94;
      outlineMesh.visible = this.ultimateHighlight;
      outlineMesh.renderOrder = 20;
      group.add(outlineMesh);
    }

    const bot: BotEntity = {
      id,
      name,
      operativeId,
      accentHex,
      team,
      weaponName,
      mesh: group,
      allyMarker,
      outlineMesh,
      legL: null,
      legR: null,
      torso: null,
      arms: null,
      pos: spawn.clone(),
      vel: new THREE.Vector3(),
      yaw: team === 'hostile' ? Math.PI : 0,
      hp: maxHp,
      maxHp,
      alive: true,
      respawnTimer: 0,
      kills: 0,
      deaths: 0,
      state: 'patrol',
      targetPos: spawn.clone(),
      fireCooldown: 0.45 + Math.random() * 0.55,
      burstLeft: 4,
      burstPause: 0,
      thinkTimer: Math.random() * 0.35,
      stunTimer: 0,
      slowTimer: 0,
      flinchTimer: 0,
      crouchFactor: 0,
      peekTimer: 1.2 + Math.random() * 1.2,
      peeking: true,
      animPhase: Math.random() * Math.PI * 2,
      spottedTimer: 0,
      plantTimer: 0,
      defuseTimer: 0,
    };

    this.attachVisuals(bot);
    this.scene.add(group);
    this.bots.push(bot);
  }

  public alertBots(soundPos: THREE.Vector3, radius: number, sourceTeam: Team): void {
    const rSq = radius * radius;
    for (const bot of this.bots) {
      if (!bot.alive || bot.team === sourceTeam) continue;
      if (bot.pos.distanceToSquared(soundPos) <= rSq) {
        if (bot.state === 'patrol' || bot.state === 'capture') {
          bot.state = 'engage';
          bot.targetPos.copy(soundPos);
          bot.thinkTimer = 0.15;
        }
      }
    }
  }

  public damageBot(
    bot: BotEntity,
    damage: number,
    killerName: string,
    killerTeam: Team,
    weaponName: string,
    knockback?: THREE.Vector3,
    headshot = false,
  ): boolean {
    if (!bot.alive) return false;
    bot.hp -= damage;
    bot.flinchTimer = 0.18;
    bot.spottedTimer = Math.max(bot.spottedTimer, 3.0);

    if (knockback) {
      bot.vel.add(knockback);
      bot.stunTimer = 0.65;
    }

    if (bot.hp > 0 && bot.hp < bot.maxHp * 0.55) {
      bot.state = 'seek_cover';
      bot.thinkTimer = 0;
    }

    if (bot.hp <= 0) {
      bot.alive = false;
      bot.deaths += 1;
      bot.respawnTimer = 4.2;
      bot.mesh.visible = false;
      if (bot.outlineMesh) bot.outlineMesh.visible = false;
      this.onKill?.(killerName, killerTeam, bot.name, bot.team, weaponName, headshot, bot.pos.clone());
      return true;
    }
    return false;
  }

  public raycastHostileBots(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist: number,
  ): { bot: BotEntity; distance: number; point: THREE.Vector3; headshot: boolean } | null {
    let best: { bot: BotEntity; distance: number; point: THREE.Vector3; headshot: boolean } | null = null;

    for (const bot of this.bots) {
      if (!bot.alive || bot.team !== 'hostile') continue;
      const toBot = new THREE.Vector3(bot.pos.x - origin.x, 0, bot.pos.z - origin.z);
      const horizDir = new THREE.Vector3(dir.x, 0, dir.z);
      if (horizDir.lengthSq() < 1e-6) continue;

      const t = (toBot.x * dir.x + toBot.z * dir.z) / (dir.x * dir.x + dir.z * dir.z);
      if (t < 0.2 || t > maxDist) continue;
      if (best && t >= best.distance) continue;

      const p = origin.clone().addScaledVector(dir, t);
      const dx = p.x - bot.pos.x;
      const dz = p.z - bot.pos.z;
      const rSq = dx * dx + dz * dz;
      const crouchOffset = bot.crouchFactor * 0.38;
      const localY = p.y - bot.pos.y;
      const topY = 1.84 - crouchOffset;

      if (rSq <= 0.48 * 0.48 && localY >= 0.0 && localY <= topY) {
        best = {
          bot,
          distance: t,
          point: p,
          headshot: localY >= topY - 0.36,
        };
      }
    }

    return best;
  }

  public update(
    dt: number,
    physics: PhysicsWorld,
    mapDef: MapDefinition,
    controlPoints: ControlPoint[],
    mode: GameMode,
    difficulty: Difficulty,
    playerPos: THREE.Vector3,
    playerAlive: boolean,
    roundPhase: RoundPhase,
    playerRole: SquadRole,
    charge: EnergyChargeState,
    barrierRaycast?: (origin: THREE.Vector3, dir: THREE.Vector3, maxDist: number) => { point: THREE.Vector3; normal: THREE.Vector3; distance: number } | null,
    isSmokeBlocked?: (from: THREE.Vector3, to: THREE.Vector3) => boolean,
  ): void {
    const cfg = DIFF_CONFIG[difficulty];
    const isRoundMode = mode === 'competitive' || mode === 'unrated';
    const isBuyPhase = isRoundMode && roundPhase === 'buy';
    const isRoundEnd = isRoundMode && roundPhase === 'round_end';

    for (const bot of this.bots) {
      if (!bot.alive) {
        // Instant/fast respawns in TDM, Deathmatch, and Practice Range (no mid-round respawn in Competitive/Unrated)
        if (!isRoundMode) {
          bot.respawnTimer -= dt * (mode === 'practice' ? 2.5 : 1.35);
          if (bot.respawnTimer <= 0) {
            if (mode !== 'practice') {
              const spawns = bot.team === 'alpha' ? mapDef.alphaSpawns : mapDef.hostileSpawns;
              const sp = spawns[Math.floor(Math.random() * spawns.length)];
              bot.pos.copy(sp);
            }
            bot.vel.set(0, 0, 0);
            bot.hp = bot.maxHp;
            bot.alive = true;
            bot.state = 'patrol';
            bot.crouchFactor = 0;
            bot.flinchTimer = 0;
            bot.slowTimer = 0;
            bot.mesh.visible = true;
            if (bot.outlineMesh) bot.outlineMesh.visible = this.ultimateHighlight && bot.team === 'hostile';
          }
        }
        continue;
      }

      if (bot.spottedTimer > 0) bot.spottedTimer = Math.max(0, bot.spottedTimer - dt);
      if (bot.stunTimer > 0) bot.stunTimer = Math.max(0, bot.stunTimer - dt);
      if (bot.slowTimer > 0) bot.slowTimer = Math.max(0, bot.slowTimer - dt);
      if (bot.flinchTimer > 0) bot.flinchTimer = Math.max(0, bot.flinchTimer - dt);

      if (bot.outlineMesh) {
        bot.outlineMesh.visible = (this.ultimateHighlight || bot.spottedTimer > 2.8) && bot.team === 'hostile';
      }

      // Practice Range target dummies: stationary/gentle-strafe & non-firing
      if (mode === 'practice') {
        const idx = parseInt(bot.id.split('_')[1] || '0', 10);
        bot.yaw = Math.atan2(-(playerPos.x - bot.pos.x), -(playerPos.z - bot.pos.z));
        if (idx % 2 === 1) {
          bot.animPhase += dt * 1.8;
          bot.mesh.position.set(bot.pos.x + Math.sin(bot.animPhase) * 2.2, bot.pos.y, bot.pos.z);
        } else {
          bot.mesh.position.copy(bot.pos);
        }
        bot.mesh.rotation.y = bot.yaw;
        continue;
      }

      // During Buy Phase or Round End, bots idle cleanly in spawn
      if (isBuyPhase || isRoundEnd) {
        bot.vel.x = THREE.MathUtils.lerp(bot.vel.x, 0, Math.min(1, dt * 8));
        bot.vel.z = THREE.MathUtils.lerp(bot.vel.z, 0, Math.min(1, dt * 8));
        bot.vel.y -= 20.5 * dt;
        physics.moveEntity(bot.pos, bot.vel, dt, 0.42, 1.82);
        bot.mesh.position.set(bot.pos.x, bot.pos.y, bot.pos.z);
        bot.mesh.rotation.y = bot.yaw;
        continue;
      }

      bot.thinkTimer -= dt;
      bot.fireCooldown -= dt;
      if (bot.burstPause > 0) bot.burstPause -= dt;

      bot.peekTimer -= dt;
      if (bot.peekTimer <= 0) {
        bot.peeking = !bot.peeking;
        bot.peekTimer = bot.peeking ? 1.6 + Math.random() * 1.4 : 0.7 + Math.random() * 0.7;
      }

      const eyeY = 1.54 - bot.crouchFactor * 0.38;
      const eye = new THREE.Vector3(bot.pos.x, bot.pos.y + eyeY, bot.pos.z);
      let enemyPos: THREE.Vector3 | null = null;
      let enemyBot: BotEntity | null = null;
      let enemyDist = cfg.sight;

      if (bot.team === 'hostile' && playerAlive) {
        const pEye = new THREE.Vector3(playerPos.x, playerPos.y + 1.45, playerPos.z);
        const d = eye.distanceTo(pEye);
        const smoked = isSmokeBlocked ? isSmokeBlocked(eye, pEye) : false;
        if (d < enemyDist && !smoked && physics.hasLineOfSight(eye, pEye)) {
          enemyDist = d;
          enemyPos = pEye;
          bot.spottedTimer = Math.max(bot.spottedTimer, 2.2);
        }
      }

      for (const other of this.bots) {
        if (!other.alive || other.id === bot.id) continue;
        if (mode !== 'deathmatch' && other.team === bot.team) continue;
        const oEye = new THREE.Vector3(other.pos.x, other.pos.y + 1.45, other.pos.z);
        const d = eye.distanceTo(oEye);
        const smoked = isSmokeBlocked ? isSmokeBlocked(eye, oEye) : false;
        if (d < enemyDist && !smoked && physics.hasLineOfSight(eye, oEye)) {
          enemyDist = d;
          enemyPos = oEye;
          enemyBot = other;
          if (bot.team === 'alpha' && other.team === 'hostile') {
            other.spottedTimer = Math.max(other.spottedTimer, 2.2);
          }
        }
      }

      const botIsAttacker = (bot.team === 'alpha' && playerRole === 'attack') || (bot.team === 'hostile' && playerRole === 'defend');

      // Periodic tactical state decision
      if (bot.thinkTimer <= 0) {
        bot.thinkTimer = 0.42 + Math.random() * 0.35;

        if (bot.state === 'seek_cover') {
          const cover = this.findNearestPoint(bot.pos, mapDef.coverPositions);
          bot.targetPos.copy(cover);
          if (bot.pos.distanceTo(cover) < 2.2) {
            bot.state = enemyPos ? 'suppress' : 'patrol';
          }
        } else if (enemyPos) {
          bot.state = enemyDist > 14 ? 'suppress' : 'engage';
          if (bot.state === 'engage') {
            const side = new THREE.Vector3(-(enemyPos.z - bot.pos.z), 0, enemyPos.x - bot.pos.x).normalize();
            bot.targetPos.copy(bot.pos).addScaledVector(side, (Math.random() > 0.5 ? 1 : -1) * 4.2);
          } else {
            const cover = this.findNearestPoint(bot.pos, mapDef.coverPositions);
            bot.targetPos.copy(cover);
          }
        } else if (isRoundMode && controlPoints.length > 0) {
          if (charge.armed) {
            bot.state = 'capture';
            const offset = botIsAttacker ? 4.0 : 0.6;
            const angle = (bot.id.charCodeAt(bot.id.length - 1) % 6) * 1.05;
            bot.targetPos.set(
              charge.position.x + Math.cos(angle) * offset,
              charge.position.y,
              charge.position.z + Math.sin(angle) * offset,
            );
          } else {
            const siteIdx = bot.id.charCodeAt(bot.id.length - 1) % controlPoints.length;
            const pick = controlPoints[siteIdx];
            bot.state = 'capture';
            bot.targetPos.copy(pick.position);
          }
        } else {
          bot.state = 'patrol';
          if (bot.pos.distanceTo(bot.targetPos) < 2.5) {
            const pt = mapDef.patrolPoints[Math.floor(Math.random() * mapDef.patrolPoints.length)];
            bot.targetPos.copy(pt);
          }
        }
      }

      // Hostile attacker planting or hostile defender defusing when uncontested in Round Modes
      if (isRoundMode && !enemyPos && bot.team === 'hostile') {
        if (botIsAttacker && !charge.armed) {
          const site = controlPoints.find((cp) => bot.pos.distanceTo(cp.position) <= cp.radius * 0.9);
          if (site) {
            bot.plantTimer += dt;
            if (bot.plantTimer >= 3.4) {
              bot.plantTimer = 0;
              this.onBotArmedCharge?.(site.id, site.position.clone(), bot.name);
            }
          } else {
            bot.plantTimer = 0;
          }
        } else if (!botIsAttacker && charge.armed) {
          if (bot.pos.distanceTo(charge.position) <= 3.0) {
            bot.defuseTimer += dt;
            if (bot.defuseTimer >= 4.2) {
              bot.defuseTimer = 0;
              this.onBotDefusedCharge?.(bot.name);
            }
          } else {
            bot.defuseTimer = 0;
          }
        }
      } else {
        bot.plantTimer = 0;
        bot.defuseTimer = 0;
      }

      // Movement & Steering
      const moveDir = new THREE.Vector3(bot.targetPos.x - bot.pos.x, 0, bot.targetPos.z - bot.pos.z);
      const distToTarget = moveDir.length();
      const wantCrouch = (bot.state === 'suppress' && distToTarget < 2.2 && !bot.peeking) || bot.plantTimer > 0 || bot.defuseTimer > 0;
      bot.crouchFactor = THREE.MathUtils.lerp(bot.crouchFactor, wantCrouch ? 1 : 0, Math.min(1, dt * 8));

      let speed = bot.stunTimer > 0 || bot.plantTimer > 0 || bot.defuseTimer > 0
        ? 0
        : bot.state === 'seek_cover'
        ? 5.6
        : bot.state === 'suppress'
        ? 2.8
        : 4.3;
      if (bot.slowTimer > 0) speed *= 0.42;

      if (distToTarget > 1.2 && speed > 0) {
        moveDir.divideScalar(distToTarget);
        bot.vel.x = THREE.MathUtils.lerp(bot.vel.x, moveDir.x * speed, Math.min(1, dt * 7));
        bot.vel.z = THREE.MathUtils.lerp(bot.vel.z, moveDir.z * speed, Math.min(1, dt * 7));
      } else {
        bot.vel.x = THREE.MathUtils.lerp(bot.vel.x, 0, Math.min(1, dt * 8));
        bot.vel.z = THREE.MathUtils.lerp(bot.vel.z, 0, Math.min(1, dt * 8));
      }
      bot.vel.y -= 20.5 * dt;

      physics.moveEntity(bot.pos, bot.vel, dt, 0.42, 1.82);

      // Facing yaw
      const lookTarget = enemyPos || bot.targetPos;
      const desiredYaw = Math.atan2(-(lookTarget.x - bot.pos.x), -(lookTarget.z - bot.pos.z));
      let diffYaw = desiredYaw - bot.yaw;
      while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
      while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
      bot.yaw += diffYaw * Math.min(1, dt * 9);

      // Articulated Soldier Limb Animation
      const hSpeed = Math.hypot(bot.vel.x, bot.vel.z);
      if (hSpeed > 0.35) bot.animPhase += dt * (6.2 + hSpeed * 0.9);
      const strideAmp = Math.min(1, hSpeed / 4.5) * 0.52;

      if (bot.legL) bot.legL.rotation.x = Math.sin(bot.animPhase) * strideAmp;
      if (bot.legR) bot.legR.rotation.x = -Math.sin(bot.animPhase) * strideAmp;
      if (bot.torso) {
        const flinchPitch = bot.flinchTimer > 0 ? -0.22 * (bot.flinchTimer / 0.18) : 0;
        bot.torso.rotation.x = bot.crouchFactor * 0.25 + flinchPitch;
      }

      const walkBob = Math.abs(Math.sin(bot.animPhase)) * 0.04 * Math.min(1, hSpeed / 4.5);
      bot.mesh.position.set(bot.pos.x, bot.pos.y + walkBob - bot.crouchFactor * 0.28, bot.pos.z);
      bot.mesh.rotation.y = bot.yaw;

      // Combat & Controlled Burst Fire
      const canShoot = enemyPos && bot.stunTimer <= 0 && bot.fireCooldown <= 0 && bot.burstPause <= 0 && (!wantCrouch || bot.peeking);
      if (canShoot && enemyPos) {
        bot.fireCooldown = cfg.fireRate;
        bot.burstLeft -= 1;
        if (bot.burstLeft <= 0) {
          bot.burstLeft = bot.state === 'suppress' ? 5 : 4;
          bot.burstPause = bot.state === 'suppress' ? 0.55 : 0.72;
        }
        // Firing reveals hostile bot briefly on radar
        if (bot.team === 'hostile') {
          bot.spottedTimer = Math.max(bot.spottedTimer, 2.4);
        }

        const spread = cfg.accuracy * (bot.state === 'suppress' ? 1.3 : 1.0);
        const aimDir = enemyPos.clone().sub(eye).normalize();
        aimDir.x += (Math.random() - 0.5) * spread;
        aimDir.y += (Math.random() - 0.5) * spread;
        aimDir.z += (Math.random() - 0.5) * spread;
        aimDir.normalize();

        const muzzle = eye.clone().addScaledVector(aimDir, 0.72);
        muzzle.y -= 0.14;
        const maxShotDist = enemyDist + 4;
        const worldHit = physics.raycastWorld(muzzle, aimDir, maxShotDist);
        const barrierHit = bot.team === 'hostile' && barrierRaycast
          ? barrierRaycast(muzzle, aimDir, worldHit ? worldHit.distance : maxShotDist)
          : null;

        if (barrierHit) {
          this.onBotFire?.(muzzle, barrierHit.point, bot.team);
          this.onBarrierHit?.(barrierHit.point, barrierHit.normal);
        } else {
          const endPoint = worldHit ? worldHit.point : muzzle.clone().addScaledVector(aimDir, enemyDist);
          this.onBotFire?.(muzzle, endPoint, bot.team, worldHit?.normal, worldHit?.material);

          if (!worldHit || worldHit.distance >= enemyDist - 0.6) {
            const hitRoll = Math.random();
            const hitChance = difficulty === 'hard' ? 0.55 : difficulty === 'medium' ? 0.40 : 0.25;
            if (hitRoll < hitChance) {
              if (enemyBot) {
                const died = this.damageBot(enemyBot, cfg.damage * 1.4, bot.name, bot.team, bot.weaponName);
                if (died) bot.kills += 1;
              } else if (bot.team === 'hostile') {
                this.onPlayerHit?.(cfg.damage, bot.name, bot.pos.clone(), bot.weaponName);
              }
            }
          }
        }
      }
    }
  }

  private findNearestPoint(from: THREE.Vector3, list: THREE.Vector3[]): THREE.Vector3 {
    let best = list[0] || from;
    let bestDist = Infinity;
    for (const p of list) {
      const d = from.distanceToSquared(p);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }
}
