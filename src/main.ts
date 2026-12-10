import * as THREE from 'three';
import {
  AbilityDef,
  Difficulty,
  EnergyChargeState,
  GameHandle,
  GameHandleState,
  GameMode,
  GameScreen,
  GameSettings,
  MapId,
  MinimapEntity,
  OperativeDef,
  OperativeId,
  PlayerProfile,
  RoundPhase,
  ScoreRow,
  SquadRole,
  Team,
  WeaponId,
  WeaponSkinId,
} from './types';
import {
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  getRankForRp,
  loadProfile,
  loadSettings,
  saveProfile,
  saveSettings,
} from './platform';
import { AudioSystem } from './audio';
import { PhysicsWorld } from './physics';
import { GraphicsSystem } from './graphics';
import { MapBuilder } from './map';
import { WEAPON_LIST, WeaponSystem } from './weapons';
import { getOperative } from './operatives';
import { PlayerController } from './player';
import { BotManager } from './bot_manager';
import { BuyMenuState, UIManager } from './ui';

const ROUNDS_TO_WIN = 5;
const BUY_PHASE_DURATION = 12;
const COMBAT_PHASE_DURATION = 90;
const ROUND_END_DURATION = 4.0;
const CHARGE_DETONATE_TIME = 35.0;
const CHARGE_ARM_TIME = 3.2;
const CHARGE_DEFUSE_TIME = 4.0;

class OperationZeroGame {
  private settings: GameSettings = { ...DEFAULT_SETTINGS, crosshair: { ...DEFAULT_SETTINGS.crosshair } };
  private profile: PlayerProfile = { ...DEFAULT_PROFILE, history: [] };
  private audio: AudioSystem;
  private physics = new PhysicsWorld();
  private graphics: GraphicsSystem;
  private maps: MapBuilder;
  private weapons: WeaponSystem;
  private player: PlayerController;
  private bots: BotManager;
  private ui: UIManager;

  private screen: GameScreen = 'title';
  private currentMap: MapId = 'foundry';
  private currentMode: GameMode = 'competitive';
  private currentDifficulty: Difficulty = 'medium';
  private currentOperativeId: OperativeId = 'stryker';

  // Match & Round State
  private alphaScore = 0;
  private hostileScore = 0;
  private round = 1;
  private roundPhase: RoundPhase = 'buy';
  private roundTimer = BUY_PHASE_DURATION;
  private playerRole: SquadRole = 'attack';
  private lossStreak = 0;
  private timeRemaining = 240;
  private wave = 1;
  private elapsed = 0;
  private scoreboardOpen = false;
  private buyMenuOpen = false;
  private credits = 1000;
  private chargeTickAccum = 0;
  private timer = new THREE.Timer();

  // Energy Charge Objective State
  private charge: EnergyChargeState = {
    armed: false,
    siteId: null,
    position: new THREE.Vector3(),
    detonateTimer: CHARGE_DETONATE_TIME,
    detonateMax: CHARGE_DETONATE_TIME,
    armingProgress: 0,
    defusingProgress: 0,
    isArming: false,
    isDefusing: false,
    armingSiteId: null,
  };

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.audio = new AudioSystem(this.settings);
    this.graphics = new GraphicsSystem(canvas, this.settings.fov);
    this.maps = new MapBuilder(this.graphics.getMaxAnisotropy());
    this.weapons = new WeaponSystem(this.graphics.camera);
    this.player = new PlayerController(canvas, this.settings, () => this.screen === 'playing');
    this.bots = new BotManager(this.graphics.scene);
    this.ui = new UIManager(this.settings);
    this.ui.renderProfile(this.profile);

    this.bindEvents();
    this.buildArena('foundry');
    this.exposeGameHandle();
    this.hydrateSettings();

    window.addEventListener('resize', () => this.graphics.resize());
    requestAnimationFrame((t) => this.loop(t));
  }

  private isRoundMode(): boolean {
    return this.currentMode === 'competitive' || this.currentMode === 'unrated';
  }

  private async hydrateSettings(): Promise<void> {
    this.settings = await loadSettings();
    this.profile = await loadProfile();
    this.audio.updateSettings(this.settings);
    this.player.updateSettings(this.settings);
    this.ui.applySettingsInputs(this.settings);
    this.ui.applyCrosshairSettings(this.settings.crosshair);
    this.ui.renderProfile(this.profile);
    this.graphics.applyQuality(this.settings.graphicsQuality || 'high');
    this.weapons.setWeaponSkin(this.settings.weaponSkin || 'factory');
    this.graphics.camera.fov = this.settings.fov;
    this.graphics.camera.updateProjectionMatrix();
  }

  public setWeaponSkin(skin: WeaponSkinId): void {
    this.weapons.setWeaponSkin(skin);
    this.settings.weaponSkin = skin;
    saveSettings(this.settings);
    this.audio.play('ui', 0.65, 0.06);
    if (this.buyMenuOpen) {
      this.ui.renderBuyMenu(this.getBuyMenuState());
    }
    this.syncHandleState();
  }

  private canOpenBuyMenu(): boolean {
    if (this.screen !== 'playing' || !this.player.alive) return false;
    if (this.currentMode === 'practice') return true;
    if (this.isRoundMode()) {
      return this.roundPhase === 'buy' || this.player.pos.z >= 15.5;
    }
    return this.player.pos.z >= 15.5;
  }

  public getActiveOperative(): OperativeDef {
    return getOperative(this.currentOperativeId);
  }

  public openOperativeSelect(): void {
    this.screen = 'select';
    this.ui.renderOperativeSelect(this.currentOperativeId);
    this.ui.setScreen('select');
    this.syncHandleState();
  }

  public selectOperative(id: OperativeId): void {
    this.currentOperativeId = id;
    const op = this.getActiveOperative();
    this.ui.applyOperativeToHud(op);
    if (this.screen === 'select') {
      this.ui.renderOperativeSelect(id);
    }
    this.syncHandleState();
  }

  private getBuyMenuState(): BuyMenuState {
    return {
      credits: this.credits,
      round: this.round,
      roundPhase: this.roundPhase,
      playerRole: this.playerRole,
      operative: this.getActiveOperative(),
      canBuy: this.canOpenBuyMenu(),
      ownedWeapons: this.weapons.ownedWeapons,
      equippedWeapon: this.weapons.getSpec().id,
      activeSkin: this.weapons.activeSkin,
      armor: this.player.armor,
      armorTier: this.player.armorTier,
      dashCharges: this.player.dashCharges,
      maxDashCharges: this.player.maxDashCharges,
      barrierCharges: this.player.barrierCharges,
      maxBarrierCharges: this.player.maxBarrierCharges,
      shockwaveCharges: this.player.shockwaveCharges,
      maxShockwaveCharges: this.player.maxShockwaveCharges,
      grenades: this.weapons.grenadesLeft,
    };
  }

  public toggleBuyMenu(forceOpen?: boolean): void {
    if (this.screen !== 'playing') return;
    const next = forceOpen !== undefined ? forceOpen : !this.buyMenuOpen;
    if (next && !this.canOpenBuyMenu()) {
      this.ui.showBanner('ARMORY AVAILABLE DURING BUY PHASE OR IN SPAWN', 1.6);
      return;
    }
    this.buyMenuOpen = next;
    this.player.buyMenuOpen = next;
    this.ui.showBuyMenu(next, this.getBuyMenuState());
    if (next) {
      this.player.mouseDownLeft = false;
      this.player.mouseDownRight = false;
      try { document.exitPointerLock?.(); } catch {}
    } else {
      this.player.requestLock();
    }
    this.syncHandleState();
  }

  public buyItem(itemId: string): boolean {
    if (!this.canOpenBuyMenu()) return false;
    const [kind, id] = itemId.split(':');

    if (kind === 'weapon') {
      const spec = WEAPON_LIST.find((w) => w.id === (id as WeaponId));
      if (!spec) return false;
      if (this.weapons.isOwned(spec.id)) {
        this.weapons.grantAndEquipWeapon(spec.id);
        this.audio.play('ui', 0.6, 0.05);
        this.ui.renderBuyMenu(this.getBuyMenuState());
        this.syncHandleState();
        return true;
      }
      if (this.credits < spec.cost) return false;
      this.credits -= spec.cost;
      this.weapons.grantAndEquipWeapon(spec.id);
      this.audio.playAbilitySfx('buy');
      this.ui.renderBuyMenu(this.getBuyMenuState());
      this.syncHandleState();
      return true;
    }

    if (kind === 'armor') {
      if (id === 'light') {
        if (this.player.armor >= 25 || this.credits < 400) return false;
        this.credits -= 400;
        this.player.armor = 25;
        this.player.armorTier = 'light';
        this.audio.playAbilitySfx('buy');
        this.ui.renderBuyMenu(this.getBuyMenuState());
        this.syncHandleState();
        return true;
      }
      if (id === 'heavy') {
        if (this.player.armor >= 50 || this.credits < 1000) return false;
        this.credits -= 1000;
        this.player.armor = 50;
        this.player.armorTier = 'heavy';
        this.audio.playAbilitySfx('buy');
        this.ui.renderBuyMenu(this.getBuyMenuState());
        this.syncHandleState();
        return true;
      }
    }

    if (kind === 'ability') {
      const op = this.getActiveOperative();
      if (id === 'dash' && this.player.dashCharges < this.player.maxDashCharges && this.credits >= op.abilities.q.cost) {
        this.credits -= op.abilities.q.cost;
        this.player.dashCharges += 1;
        this.audio.playAbilitySfx('buy');
        this.ui.renderBuyMenu(this.getBuyMenuState());
        this.syncHandleState();
        return true;
      }
      if (id === 'barrier' && this.player.barrierCharges < this.player.maxBarrierCharges && this.credits >= op.abilities.e.cost) {
        this.credits -= op.abilities.e.cost;
        this.player.barrierCharges += 1;
        this.audio.playAbilitySfx('buy');
        this.ui.renderBuyMenu(this.getBuyMenuState());
        this.syncHandleState();
        return true;
      }
      if (id === 'shockwave' && this.player.shockwaveCharges < this.player.maxShockwaveCharges && this.credits >= op.abilities.f.cost) {
        this.credits -= op.abilities.f.cost;
        this.player.shockwaveCharges += 1;
        this.audio.playAbilitySfx('buy');
        this.ui.renderBuyMenu(this.getBuyMenuState());
        this.syncHandleState();
        return true;
      }
      if (id === 'grenade' && this.weapons.grenadesLeft < 2 && this.credits >= 200) {
        this.credits -= 200;
        this.weapons.grenadesLeft += 1;
        this.audio.playAbilitySfx('buy');
        this.ui.renderBuyMenu(this.getBuyMenuState());
        this.syncHandleState();
        return true;
      }
    }

    return false;
  }

  public skipBuyPhase(): void {
    if (this.isRoundMode() && this.roundPhase === 'buy') {
      this.enterCombatPhase();
      this.syncHandleState();
    }
  }

  private getEligibleChargeAction(): { action: 'arm' | 'defuse'; siteId: string; pos: THREE.Vector3 } | null {
    if (!this.isRoundMode() || this.roundPhase !== 'combat' || !this.player.alive) return null;

    if (this.playerRole === 'attack' && !this.charge.armed) {
      for (const site of this.maps.controlPoints) {
        if (this.player.pos.distanceTo(site.position) <= site.radius) {
          return { action: 'arm', siteId: site.id, pos: site.position };
        }
      }
    } else if (this.playerRole === 'defend' && this.charge.armed) {
      if (this.player.pos.distanceTo(this.charge.position) <= 4.2) {
        return { action: 'defuse', siteId: this.charge.siteId ?? 'A', pos: this.charge.position };
      }
    }
    return null;
  }

  private bindEvents(): void {
    this.ui.onUiClick = () => {
      this.audio.unlock();
      this.audio.play('ui', 0.7, 0.03);
    };

    this.ui.onDeploy = (map, mode, diff) => {
      this.audio.unlock();
      this.startMatch(map, mode, diff);
    };
    this.ui.onOpenSelect = () => {
      this.audio.unlock();
      this.openOperativeSelect();
    };
    this.ui.onSelectOperative = (id) => {
      this.selectOperative(id);
    };
    this.ui.onLockInOperative = (id, map, mode, diff) => {
      this.audio.unlock();
      this.selectOperative(id);
      this.startMatch(map, mode, diff);
    };

    this.ui.onResume = () => this.resume();
    this.ui.onRestart = () => this.startMatch(this.currentMap, this.currentMode, this.currentDifficulty);
    this.ui.onQuitTitle = () => this.returnToTitle();
    this.ui.onTogglePause = () => {
      if (this.buyMenuOpen) {
        this.toggleBuyMenu(false);
        return;
      }
      if (this.screen === 'playing') this.pause();
      else if (this.screen === 'paused') this.resume();
    };
    this.ui.onToggleScoreboard = () => {
      if (this.screen !== 'playing') return;
      this.scoreboardOpen = !this.scoreboardOpen;
      this.ui.showScoreboard(this.scoreboardOpen, this.getScoreRows());
    };
    this.ui.onToggleBuyMenu = () => this.toggleBuyMenu();
    this.ui.onSkipBuyPhase = () => this.skipBuyPhase();
    this.ui.onBuyItem = (id) => this.buyItem(id);
    this.ui.onSelectSkin = (skin) => this.setWeaponSkin(skin);
    this.ui.onSaveSettings = (s) => {
      this.settings = s;
      this.audio.updateSettings(s);
      this.player.updateSettings(s);
      this.ui.applyCrosshairSettings(s.crosshair);
      this.graphics.applyQuality(s.graphicsQuality || 'high');
      this.graphics.camera.fov = s.fov;
      this.graphics.camera.updateProjectionMatrix();
      saveSettings(s);
    };

    // Player callbacks
    this.player.onFootstep = () => this.audio.play('footstep', 0.45, 0.14);
    this.player.onSingleFire = () => {
      this.audio.unlock();
      const spec = this.weapons.getSpec();
      if (spec.category === 'melee') {
        this.performMeleeAttack(false);
      } else if (!spec.automatic) {
        this.firePlayerWeapon();
      }
    };
    this.player.onAltFire = () => {
      this.audio.unlock();
      if (this.weapons.getSpec().category === 'melee') {
        this.performMeleeAttack(true);
      }
    };
    this.player.onReload = () => {
      const reloadMult = this.player.ultActive ? 1.5 : 1.0;
      if (this.weapons.startReload(reloadMult)) {
        this.audio.play('reload', 0.75, 0.04);
      }
    };
    this.player.onInspectWeapon = () => this.inspectWeapon();
    this.player.onWeaponSwitch = (slot) => {
      let switched = false;
      if (Math.abs(slot) >= 100) {
        switched = this.weapons.cycleOwnedWeapon(slot > 0 ? 1 : -1);
      } else {
        switched = this.weapons.switchCategorySlot(slot);
      }
      if (switched) {
        this.audio.play('ui', 0.5, 0.08);
      }
    };
    this.player.onPower = (p) => this.triggerPower(p);
    this.player.onDashTrail = (pos, dir) => {
      this.graphics.spawnDashTrail(pos, dir);
    };
    this.player.onTogglePause = () => {
      if (this.screen === 'playing') this.pause();
      else if (this.screen === 'paused') this.resume();
    };
    this.player.onToggleBuyMenu = () => this.toggleBuyMenu();
    this.player.onSkipBuyPhase = () => this.skipBuyPhase();
    this.player.onScoreboard = (show) => {
      this.scoreboardOpen = show;
      this.ui.showScoreboard(show, this.getScoreRows());
    };
    this.player.isNearChargeInteract = () => this.getEligibleChargeAction() !== null;

    this.graphics.vfx.onBarrierExpired = () => {
      this.audio.playAbilitySfx('barrier_end');
    };

    // Bot callbacks
    this.bots.onBotFire = (from, to, team, hitNormal, hitMaterial) => {
      this.graphics.spawnBotMuzzleFlash(from, this.player.pos);
      this.graphics.spawnTracer(from, to, team === 'hostile' ? 0xffb35c : 0x7ae2ff);
      if (hitNormal && hitMaterial) {
        this.graphics.spawnSurfaceImpact(to, hitNormal, hitMaterial);
      }
      this.audio.playSpatial('rifle', from, this.player.pos, 48);
    };
    this.bots.onBarrierHit = (point, normal) => {
      this.graphics.spawnBarrierImpact(point, normal);
      this.audio.playAbilitySfx('barrier_hit');
    };
    this.bots.onPlayerHit = (dmg, attackerName, attackerPos, weaponName) => {
      const died = this.player.takeDamage(dmg);
      const dx = attackerPos.x - this.player.pos.x;
      const dz = attackerPos.z - this.player.pos.z;
      const worldAngle = Math.atan2(-dx, -dz);
      const relAngle = this.player.yaw - worldAngle;
      this.ui.triggerDamageIndicator(relAngle);

      if (died) {
        this.bots.setUltimateHighlight(false);
        this.ui.addKillFeed(attackerName, 'OPERATIVE ZERO', 'hostile', weaponName, false);
        if (this.isRoundMode()) {
          this.ui.showBanner('ELIMINATED — WATCHING SQUAD FINISH ROUND', 2.6);
        } else {
          this.ui.showBanner('ELIMINATED — REDEPLOYING...', 2.4);
        }
        if (this.currentMode === 'tdm' || this.currentMode === 'deathmatch') this.hostileScore += 1;
      }
    };
    this.bots.onKill = (killerName, killerTeam, victimName, victimTeam, weaponName, headshot, victimPos) => {
      this.ui.addKillFeed(killerName, victimName, killerTeam, weaponName, headshot);
      if (victimPos) {
        this.graphics.spawnEliminationBurst(victimPos, victimTeam === 'hostile');
      }
      if (killerName === 'OPERATIVE ZERO') {
        this.credits = Math.min(9000, this.credits + 300);
        this.player.addUltPoints(1);
      }
      if (this.currentMode === 'tdm') {
        if (killerTeam === 'alpha') this.alphaScore += 1;
        else this.hostileScore += 1;
      } else if (this.currentMode === 'deathmatch') {
        if (killerName === 'OPERATIVE ZERO') this.alphaScore += 1;
      } else if (this.currentMode === 'practice' && killerTeam === 'alpha') {
        this.alphaScore += 1;
      }
    };
    this.bots.onBotArmedCharge = (siteId, pos, botName) => {
      if (this.isRoundMode() && this.roundPhase === 'combat' && !this.charge.armed) {
        this.armEnergyCharge(siteId, pos, botName);
      }
    };
    this.bots.onBotDefusedCharge = (botName) => {
      if (this.isRoundMode() && this.roundPhase === 'combat' && this.charge.armed) {
        this.defuseEnergyCharge(botName, 'hostile');
      }
    };
  }

  private buildArena(mapId: MapId): void {
    this.currentMap = mapId;
    this.graphics.clearVfx();
    const def = this.maps.build(
      mapId,
      this.graphics.scene,
      this.physics,
      this.graphics.sunLight,
      this.graphics.hemiLight,
    );
    this.graphics.setSkyTheme(def.skyColor, def.skyHorizon, def.sunColor);
    this.player.resetAt(def.playerSpawn, def.playerSpawnYaw, false);
  }

  public startMatch(map: MapId = this.currentMap, mode: GameMode = this.currentMode, diff: Difficulty = this.currentDifficulty): void {
    this.currentMap = map;
    this.currentMode = mode;
    this.currentDifficulty = diff;
    this.alphaScore = 0;
    this.hostileScore = 0;
    this.wave = 1;
    this.round = 1;
    this.lossStreak = 0;
    this.playerRole = 'attack';
    const isTacticalRound = mode === 'competitive' || mode === 'unrated';
    this.credits = isTacticalRound ? 1000 : 9000;
    this.timeRemaining = mode === 'practice' ? 900 : 300;
    this.player.kills = 0;
    this.player.deaths = 0;
    this.player.ultPoints = 0;
    this.player.ultActive = false;
    this.player.ultTimer = 0;
    this.buyMenuOpen = false;
    this.player.buyMenuOpen = false;

    this.player.useChargeEconomy = isTacticalRound;
    this.player.maxArmor = isTacticalRound ? 50 : 100;

    this.buildArena(map);
    if (isTacticalRound) {
      this.weapons.resetEconomyLoadout();
      this.player.dashCharges = 1;
      this.player.barrierCharges = 1;
      this.player.shockwaveCharges = 1;
    } else {
      this.weapons.unlockAllWeapons();
      this.weapons.resetAmmo();
      this.player.dashCharges = 2;
      this.player.barrierCharges = 2;
      this.player.shockwaveCharges = 2;
    }

    const op = this.getActiveOperative();
    this.bots.spawnRoster(mode, diff, this.maps.currentDef, this.wave, this.currentOperativeId);
    this.bots.setUltimateHighlight(false);

    this.screen = 'playing';
    this.ui.setScreen('playing');
    this.ui.applyOperativeToHud(op);
    this.ui.setMatchHeader(mode, this.maps.currentDef.name, this.wave, op.name);

    if (isTacticalRound) {
      this.startRound(1, false);
    } else {
      this.roundPhase = 'combat';
      this.maps.setBuyBarrierVisible(false);
      this.resetChargeState();
      this.ui.showBanner(
        mode === 'tdm'
          ? 'TEAM DEATHMATCH — FIRST SQUAD TO 30 ELIMINATIONS'
          : mode === 'deathmatch'
          ? 'FREE-FOR-ALL DEATHMATCH — FIRST TO 20 ELIMINATIONS'
          : 'PRACTICE RANGE — TARGET DUMMIES ACTIVE · PRESS [B] FOR FREE ARMORY',
        2.8,
      );
    }
  }

  private resetChargeState(): void {
    this.charge.armed = false;
    this.charge.siteId = null;
    this.charge.detonateTimer = CHARGE_DETONATE_TIME;
    this.charge.armingProgress = 0;
    this.charge.defusingProgress = 0;
    this.charge.isArming = false;
    this.charge.isDefusing = false;
    this.charge.armingSiteId = null;
    this.chargeTickAccum = 0;
    this.maps.setEnergyChargeVisual(false);
  }

  private startRound(roundNum: number, playerSurvivedPrev: boolean): void {
    this.round = roundNum;
    // Halftime side swap after round 4 so players experience both Attack & Defend
    this.playerRole = roundNum <= 4 ? 'attack' : 'defend';
    this.roundPhase = 'buy';
    this.roundTimer = BUY_PHASE_DURATION;
    this.timeRemaining = BUY_PHASE_DURATION;
    this.resetChargeState();
    this.graphics.clearVfx();
    this.bots.setUltimateHighlight(false);

    // Reset player & bots at spawns
    this.player.resetAt(this.maps.currentDef.playerSpawn, this.maps.currentDef.playerSpawnYaw, playerSurvivedPrev);
    this.player.grantRoundSignatureCharges();
    this.weapons.resetForNextRound(playerSurvivedPrev);
    this.bots.resetForRound(this.maps.currentDef, this.currentDifficulty);
    this.maps.setBuyBarrierVisible(true);

    this.audio.playAbilitySfx('round_start');
    const roleHint = this.playerRole === 'attack'
      ? 'ATTACK: ARM ENERGY CHARGE AT SITE A OR B'
      : 'DEFEND: STOP SYNDICATE FROM ARMING SITE A / B';
    this.ui.showBanner(`ROUND ${roundNum} BUY PHASE — PRESS [B] FOR ARMORY · ${roleHint}`, 3.5);
  }

  private enterCombatPhase(): void {
    if (this.roundPhase !== 'buy') return;
    if (this.buyMenuOpen) this.toggleBuyMenu(false);
    this.roundPhase = 'combat';
    this.roundTimer = COMBAT_PHASE_DURATION;
    this.timeRemaining = COMBAT_PHASE_DURATION;
    this.maps.setBuyBarrierVisible(false);
    this.audio.playAbilitySfx('round_start');
    this.ui.showBanner(
      this.playerRole === 'attack'
        ? 'COMBAT PHASE — PUSH SITE A OR B & HOLD [4] TO ARM'
        : 'COMBAT PHASE — DEFEND SITE A & SITE B',
      2.6,
    );
  }

  private armEnergyCharge(siteId: string, pos: THREE.Vector3, planterName: string): void {
    this.charge.armed = true;
    this.charge.siteId = siteId;
    this.charge.position.copy(pos);
    this.charge.detonateTimer = CHARGE_DETONATE_TIME;
    this.charge.armingProgress = 0;
    this.charge.isArming = false;
    this.chargeTickAccum = 0;
    this.timeRemaining = CHARGE_DETONATE_TIME;
    this.maps.setEnergyChargeVisual(true, pos, 0, this.elapsed);
    this.audio.playAbilitySfx('charge_plant');

    if (planterName === 'OPERATIVE ZERO') {
      this.credits = Math.min(9000, this.credits + 200);
      this.player.addUltPoints(1);
    }
    this.ui.showBanner(`ENERGY CHARGE ARMED AT SITE ${siteId} — 35s TO DETONATION`, 3.0);
  }

  private defuseEnergyCharge(defuserName: string, defuserTeam: Team): void {
    this.resetChargeState();
    this.audio.playAbilitySfx('charge_defuse');
    if (defuserName === 'OPERATIVE ZERO') {
      this.credits = Math.min(9000, this.credits + 200);
      this.player.addUltPoints(1);
    }
    this.finishRound(defuserTeam, `ENERGY CHARGE DEFUSED BY ${defuserName}`);
  }

  private finishRound(winner: Team, reason: string): void {
    if (this.roundPhase === 'round_end') return;
    this.roundPhase = 'round_end';
    this.roundTimer = ROUND_END_DURATION;
    if (this.buyMenuOpen) this.toggleBuyMenu(false);

    if (winner === 'alpha') {
      this.alphaScore += 1;
      this.lossStreak = 0;
      this.credits = Math.min(9000, this.credits + 3000);
      this.audio.playAbilitySfx('round_win');
      this.ui.showBanner(`ALPHA WINS ROUND ${this.round} · ${reason} (+3000 CR)`, 3.6);
    } else {
      this.hostileScore += 1;
      this.lossStreak = Math.min(3, this.lossStreak + 1);
      const lossBonus = 1900 + (this.lossStreak - 1) * 500;
      this.credits = Math.min(9000, this.credits + lossBonus);
      this.audio.playAbilitySfx('round_loss');
      this.ui.showBanner(`SYNDICATE WINS ROUND ${this.round} · ${reason} (+${lossBonus} CR)`, 3.6);
    }

    // Round completion awards +1 Ultimate Point
    this.player.addUltPoints(1);

    if (this.alphaScore >= ROUNDS_TO_WIN) {
      this.endMatch(true, `Alpha Squad Won ${this.alphaScore}-${this.hostileScore} · ${this.player.kills} Eliminations`);
    } else if (this.hostileScore >= ROUNDS_TO_WIN) {
      this.endMatch(false, `Syndicate Won ${this.hostileScore}-${this.alphaScore} · ${this.player.kills} Eliminations`);
    }
  }

  public pause(): void {
    if (this.screen !== 'playing') return;
    if (this.buyMenuOpen) this.toggleBuyMenu(false);
    this.screen = 'paused';
    this.ui.setScreen('paused');
    try { document.exitPointerLock?.(); } catch {}
  }

  public resume(): void {
    if (this.screen !== 'paused') return;
    this.screen = 'playing';
    this.ui.setScreen('playing');
    this.player.requestLock();
  }

  private returnToTitle(): void {
    this.screen = 'title';
    this.buyMenuOpen = false;
    this.player.buyMenuOpen = false;
    this.ui.setScreen('title');
    this.bots.clear();
    this.graphics.clearVfx();
    this.maps.setBuyBarrierVisible(false);
    this.resetChargeState();
    try { document.exitPointerLock?.(); } catch {}
  }

  private endMatch(victory: boolean, summary: string): void {
    this.screen = 'gameover';
    this.buyMenuOpen = false;
    this.player.buyMenuOpen = false;

    let rpDelta = 0;
    if (this.currentMode === 'competitive') {
      rpDelta = victory ? 28 + Math.min(14, this.player.kills * 2) : -Math.max(10, 18 - Math.min(8, this.player.kills));
      this.profile.rp = Math.max(0, this.profile.rp + rpDelta);
    }
    if (this.currentMode !== 'practice') {
      if (victory) this.profile.wins += 1;
      else this.profile.losses += 1;
      this.profile.kills += this.player.kills;
      this.profile.deaths += this.player.deaths;
      this.profile.matchesPlayed += 1;
      this.profile.history.unshift({
        mode: this.currentMode,
        map: this.maps.currentDef.name,
        operative: this.getActiveOperative().name,
        victory,
        scoreText: `${Math.floor(this.alphaScore)}-${Math.floor(this.hostileScore)}`,
        kills: this.player.kills,
        deaths: this.player.deaths,
        rpDelta,
      });
      if (this.profile.history.length > 12) this.profile.history.length = 12;
      saveProfile(this.profile);
      this.ui.renderProfile(this.profile);
    }

    const tier = getRankForRp(this.profile.rp);
    const rpNote =
      this.currentMode === 'competitive'
        ? ` · ${rpDelta >= 0 ? '+' : ''}${rpDelta} RP (${tier.name.toUpperCase()} · ${this.profile.rp} RP)`
        : '';
    this.ui.showGameOver(victory, `${summary}${rpNote}`);
    try { document.exitPointerLock?.(); } catch {}
  }

  public triggerPower(power: 'dash' | 'barrier' | 'shockwave' | 'ultimate' | 'blast' | 'shadow' | 'shield' | 'adrenaline' | 'grenade'): void {
    if (this.screen !== 'playing' || !this.player.alive) return;

    const normalized =
      power === 'shadow' ? 'dash' : power === 'shield' ? 'barrier' : power === 'blast' ? 'shockwave' : power;

    if (normalized === 'adrenaline') {
      if (this.player.activateAdrenaline()) {
        this.audio.play('adrenaline', 0.85, 0.03);
        this.ui.showBanner('SKILL BOOST ACTIVE — SPEED + 45% DR', 1.5);
      }
      return;
    }

    if (normalized === 'grenade') {
      const eye = this.player.getEyePosition();
      const fwd = this.player.getForwardVector();
      if (this.weapons.throwGrenade(this.graphics.scene, eye, fwd)) {
        this.audio.play('shadow', 0.5, 0.15);
      }
      return;
    }

    const op = this.getActiveOperative();

    if (normalized === 'ultimate') {
      if (this.player.activateUltimate()) {
        this.executeAbilityEffect(op.abilities.x, true);
      } else if (!this.player.ultActive) {
        this.ui.showBanner(`${op.abilities.x.name} CHARGING (${this.player.ultPoints}/${this.player.ultMax})`, 1.4);
      }
      return;
    }

    const slot: 'q' | 'e' | 'f' = normalized === 'dash' ? 'q' : normalized === 'barrier' ? 'e' : 'f';
    const ab = op.abilities[slot];
    if (this.player.consumeAbilitySlot(slot, ab.cooldown)) {
      this.executeAbilityEffect(ab, false);
    }
  }

  private getAimedGroundPoint(maxDist = 22): THREE.Vector3 {
    const eye = this.player.getEyePosition();
    const fwd = this.player.getForwardVector();
    const hit = this.physics.raycastWorld(eye, fwd, maxDist);
    const p = hit ? hit.point.clone().addScaledVector(hit.normal, 0.4) : eye.clone().addScaledVector(fwd, Math.min(maxDist, 14));
    p.y = this.physics.getFloorHeight(p.x, p.z, p.y + 0.4, 0.4, 0.6);
    return p;
  }

  private executeAbilityEffect(ab: AbilityDef, isUltimate: boolean): void {
    const eye = this.player.getEyePosition();
    const fwd = this.player.getForwardVector();

    if (ab.effect === 'dash') {
      const dir = this.player.performDashVelocity();
      this.audio.playAbilitySfx('dash');
      this.graphics.spawnDashBurst(this.player.pos, dir);
    } else if (ab.effect === 'updraft') {
      this.player.performUpdraftLeap();
      this.audio.playAbilitySfx('dash');
      this.graphics.spawnShockwave(this.player.pos.clone(), ab.colorHex, 3.8, 0.35);
    } else if (ab.effect === 'teleport') {
      this.graphics.spawnShadowBurst(this.player.pos.clone());
      const horizFwd = new THREE.Vector3(-Math.sin(this.player.yaw), 0, -Math.cos(this.player.yaw)).normalize();
      for (let i = 0; i < 12; i++) {
        const stepVel = horizFwd.clone().multiplyScalar(32);
        this.physics.moveEntity(this.player.pos, stepVel, 0.025, this.player.radius, this.player.crouching ? 1.25 : 1.8);
      }
      this.graphics.spawnShadowBurst(this.player.pos.clone());
      this.audio.play('shadow', 0.85, 0.05);
      this.ui.showBanner(`${ab.name} — REPOSITIONED`, 1.3);
    } else if (ab.effect === 'flash') {
      const target = eye.clone().addScaledVector(fwd, 9.5);
      const hit = this.physics.raycastWorld(eye, fwd, 9.5);
      if (hit) target.copy(hit.point).addScaledVector(hit.normal, 0.6);
      this.graphics.spawnFlashBurst(target, ab.colorHex);
      this.audio.playAbilitySfx('shockwave');
      this.ui.triggerFlashVignette(0.24);
      let blinded = 0;
      for (const bot of this.bots.bots) {
        if (!bot.alive || bot.team !== 'hostile') continue;
        if (bot.pos.distanceTo(target) <= 13.5) {
          bot.stunTimer = Math.max(bot.stunTimer, 2.4);
          bot.spottedTimer = Math.max(bot.spottedTimer, 3.2);
          blinded++;
        }
      }
      this.ui.showBanner(blinded > 0 ? `${ab.name} — ${blinded} HOSTILE(S) BLINDED` : `${ab.name} DETONATED`, 1.5);
    } else if (ab.effect === 'smoke') {
      const target = this.getAimedGroundPoint(24);
      this.graphics.deploySmokeCloud(target, ab.colorHex, 4.3, 11.5);
      this.audio.playAbilitySfx('barrier_deploy');
      this.ui.showBanner(`${ab.name} DEPLOYED`, 1.4);
    } else if (ab.effect === 'wall') {
      this.audio.playAbilitySfx('barrier_deploy');
      const fwdHoriz = new THREE.Vector3(-Math.sin(this.player.yaw), 0, -Math.cos(this.player.yaw)).normalize();
      const wallHit = this.physics.raycastWorld(eye, fwdHoriz, 3.4);
      const deployDist = wallHit ? Math.max(1.25, wallHit.distance - 0.5) : 3.1;
      const deployPos = new THREE.Vector3(
        this.player.pos.x + fwdHoriz.x * deployDist,
        this.player.pos.y,
        this.player.pos.z + fwdHoriz.z * deployDist,
      );
      deployPos.y = this.physics.getFloorHeight(deployPos.x, deployPos.z, this.player.pos.y + 0.6, 0.4, 0.8);
      this.graphics.deployAegisBarrier(deployPos, this.player.yaw, 6.5);
      this.ui.showBanner(`${ab.name} DEPLOYED`, 1.4);
    } else if (ab.effect === 'molotov') {
      const target = this.getAimedGroundPoint(24);
      this.graphics.deployHazardZone(target, 'fire', ab.colorHex, 4.2, 6.5);
      this.audio.playAbilitySfx('shockwave');
      this.ui.showBanner(`${ab.name} — AREA DENIAL ACTIVE`, 1.5);
    } else if (ab.effect === 'trap') {
      const target = this.getAimedGroundPoint(16);
      this.graphics.deployHazardZone(target, 'trap', ab.colorHex, 4.4, 12.0);
      this.audio.playAbilitySfx('barrier_deploy');
      this.ui.showBanner(`${ab.name} ARMED`, 1.4);
    } else if (ab.effect === 'recon') {
      const target = this.getAimedGroundPoint(26);
      this.graphics.spawnReconPulse(target, ab.colorHex);
      this.bots.revealHostiles(6.0);
      this.audio.playAbilitySfx('barrier_deploy');
      this.ui.showBanner(`${ab.name} — HOSTILES REVEALED ON RADAR & HUD`, 2.0);
    } else if (ab.effect === 'heal') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 45);
      this.player.armor = Math.min(this.player.maxArmor, this.player.armor + 25);
      for (const ally of this.bots.bots) {
        if (ally.alive && ally.team === 'alpha' && ally.pos.distanceTo(this.player.pos) < 12) {
          ally.hp = Math.min(ally.maxHp, ally.hp + 40);
        }
      }
      this.graphics.spawnHealAura(this.player.pos, ab.colorHex);
      this.audio.play('capture', 0.8, 0.05);
      this.ui.showBanner(`${ab.name} — +45 HP / +25 ARMOR`, 1.6);
    } else if (ab.effect === 'stim') {
      this.player.stimTimer = 6.5;
      this.graphics.spawnHealAura(this.player.pos, ab.colorHex);
      this.audio.play('adrenaline', 0.8, 0.06);
      this.ui.showBanner(`${ab.name} — +28% FIRE RATE · +22% SPEED`, 1.8);
    } else if (ab.effect === 'shockwave') {
      this.audio.playAbilitySfx('shockwave');
      this.graphics.spawnShockwavePulse(eye, fwd);
      for (const bot of this.bots.bots) {
        if (!bot.alive || bot.team !== 'hostile') continue;
        const toBot = bot.pos.clone().sub(this.player.pos);
        const dist = toBot.length();
        if (dist < 15.0) {
          const dir = dist > 0.01 ? toBot.clone().divideScalar(dist) : fwd.clone();
          if (dist < 4.2 || dir.dot(fwd) > 0.35) {
            const falloff = 1 - Math.max(0, (dist - 3.5) / 13.5) * 0.38;
            const dmg = Math.round(62 * falloff);
            const push = dir.clone().multiplyScalar(16 * falloff);
            push.y = 5.2;
            const killed = this.bots.damageBot(bot, dmg, 'OPERATIVE ZERO', 'alpha', ab.name, push);
            bot.stunTimer = Math.max(bot.stunTimer, 0.85);
            this.ui.triggerHitmarker(killed);
            if (killed) this.player.kills += 1;
          }
        }
      }
      for (const barrel of this.maps.barrels) {
        if (barrel.exploded) continue;
        const toBarrel = barrel.position.clone().sub(this.player.pos);
        const dist = toBarrel.length();
        if (dist < 12.5 && (dist < 4.0 || toBarrel.normalize().dot(fwd) > 0.4)) {
          this.damageBarrel(barrel.id, 60);
        }
      }
    } else if (ab.effect === 'ult_overcharge') {
      this.audio.playAbilitySfx('ultimate');
      this.bots.setUltimateHighlight(true);
      this.graphics.addCameraShake(0.18);
      this.ui.showBanner(`${ab.name} ACTIVE — OVERCLOCKED COMBAT & TARGET LOCK`, 2.4);
    } else if (ab.effect === 'ult_barrage') {
      const target = this.getAimedGroundPoint(36);
      this.audio.playAbilitySfx('ultimate');
      this.audio.play('explosion', 1.0, 0.04);
      this.graphics.spawnOrbitalBeam(target, ab.colorHex, this.player.pos);
      this.graphics.addCameraShake(0.32);
      for (const bot of this.bots.bots) {
        if (!bot.alive || bot.team !== 'hostile') continue;
        const dist = bot.pos.distanceTo(target);
        if (dist < 9.5) {
          const dmg = (1 - dist / 9.5) * 210;
          const kb = bot.pos.clone().sub(target).normalize().multiplyScalar(12);
          kb.y = 5.5;
          const killed = this.bots.damageBot(bot, dmg, 'OPERATIVE ZERO', 'alpha', ab.name, kb);
          this.ui.triggerHitmarker(killed);
          if (killed) this.player.kills += 1;
        }
      }
      this.ui.showBanner(`${ab.name} — ORBITAL STRIKE IMPACT`, 2.2);
    } else if (ab.effect === 'ult_fortress') {
      this.audio.playAbilitySfx('ultimate');
      this.player.hp = this.player.maxHp;
      this.player.armor = this.player.maxArmor;
      this.graphics.spawnHealAura(this.player.pos, ab.colorHex);
      const fwdHoriz = new THREE.Vector3(-Math.sin(this.player.yaw), 0, -Math.cos(this.player.yaw)).normalize();
      const deployPos = this.player.pos.clone().addScaledVector(fwdHoriz, 3.0);
      this.graphics.deployAegisBarrier(deployPos, this.player.yaw, 9.0);
      for (const bot of this.bots.bots) {
        if (bot.alive && bot.team === 'hostile' && bot.pos.distanceTo(this.player.pos) < 16) {
          bot.slowTimer = Math.max(bot.slowTimer, 4.5);
          bot.stunTimer = Math.max(bot.stunTimer, 1.4);
        }
      }
      this.ui.showBanner(`${ab.name} — FULL RESTORE · FORTIFIED COVER`, 2.2);
    } else if (ab.effect === 'ult_neural') {
      this.audio.playAbilitySfx('ultimate');
      this.graphics.spawnReconPulse(this.player.pos, ab.colorHex);
      this.bots.setUltimateHighlight(true);
      this.bots.revealHostiles(9.0);
      for (const bot of this.bots.bots) {
        if (bot.alive && bot.team === 'hostile') {
          bot.slowTimer = Math.max(bot.slowTimer, 4.0);
          bot.stunTimer = Math.max(bot.stunTimer, 1.2);
        }
      }
      this.ui.showBanner(`${ab.name} — ALL HOSTILES REVEALED & DISRUPTED`, 2.4);
    }

    if (isUltimate && ab.effect !== 'ult_overcharge' && ab.effect !== 'ult_neural') {
      // Instant ultimates finish their active banner quickly
      this.player.ultTimer = Math.min(this.player.ultTimer, 2.5);
    }
  }

  private updateHazardZones(dt: number): void {
    const zones = this.graphics.vfx.hazardZones;
    for (let i = 0; i < zones.length; i++) {
      const hz = zones[i];
      hz.tickAccum += dt;
      const interval = hz.kind === 'fire' ? 0.35 : 0.45;
      if (hz.tickAccum < interval) continue;
      hz.tickAccum = 0;

      const rSq = hz.radius * hz.radius;
      for (const bot of this.bots.bots) {
        if (!bot.alive || bot.team !== 'hostile') continue;
        const dx = bot.pos.x - hz.center.x;
        const dz = bot.pos.z - hz.center.z;
        if (dx * dx + dz * dz <= rSq) {
          if (hz.kind === 'fire') {
            const killed = this.bots.damageBot(bot, 16, 'OPERATIVE ZERO', 'alpha', 'BURN');
            this.ui.triggerHitmarker(killed);
            if (killed) this.player.kills += 1;
          } else {
            bot.slowTimer = Math.max(bot.slowTimer, 1.5);
            bot.spottedTimer = Math.max(bot.spottedTimer, 3.5);
            const killed = this.bots.damageBot(bot, 8, 'OPERATIVE ZERO', 'alpha', 'SNARE');
            if (killed) this.player.kills += 1;
          }
        }
      }
    }
  }

  private damageBarrel(barrelId: string, damage: number): void {
    const barrel = this.maps.barrels.find((b) => b.id === barrelId);
    if (!barrel || barrel.exploded) return;
    barrel.hp -= damage;
    if (barrel.hp <= 0) {
      this.detonateBarrel(barrel);
    }
  }

  private detonateBarrel(barrel: { id: string; position: THREE.Vector3; exploded: boolean; mesh: THREE.Object3D; collider: { disabled?: boolean } }): void {
    if (barrel.exploded) return;
    barrel.exploded = true;
    barrel.mesh.visible = false;
    barrel.collider.disabled = true;

    this.graphics.spawnExplosion(barrel.position, this.player.pos, 1.15);
    this.audio.playSpatial('explosion', barrel.position, this.player.pos, 64);

    for (const bot of this.bots.bots) {
      if (!bot.alive || bot.team !== 'hostile') continue;
      const dist = bot.pos.distanceTo(barrel.position);
      if (dist < 8.0) {
        const dmg = (1 - dist / 8.0) * 150;
        const kb = bot.pos.clone().sub(barrel.position).normalize().multiplyScalar(11);
        kb.y = 4.5;
        const killed = this.bots.damageBot(bot, dmg, 'OPERATIVE ZERO', 'alpha', 'BLAST', kb);
        this.ui.triggerHitmarker(killed);
        if (killed) this.player.kills += 1;
      }
    }

    for (const other of this.maps.barrels) {
      if (!other.exploded && other.position.distanceTo(barrel.position) < 5.5) {
        this.detonateBarrel(other);
      }
    }
  }

  public inspectWeapon(): void {
    if (this.screen !== 'playing' || !this.player.alive || this.buyMenuOpen) return;
    if (this.weapons.startInspect()) {
      this.audio.play('ui', 0.42, 0.1);
      this.syncHandleState();
    }
  }

  private performMeleeAttack(heavy: boolean): void {
    if (!this.player.alive || this.buyMenuOpen) return;
    if (this.isRoundMode() && this.roundPhase === 'buy') return;

    const { attacked, spec, damage } = this.weapons.tryMelee(heavy);
    if (!attacked) return;

    this.audio.playWeaponShot(heavy ? 'knife_heavy' : 'knife_swing', 0.9);
    const eye = this.player.getEyePosition();
    const fwd = this.player.getForwardVector();
    const worldHit = this.physics.raycastWorld(eye, fwd, spec.range);
    const maxBotDist = worldHit ? worldHit.distance : spec.range;
    const botHit = this.bots.raycastHostileBots(eye, fwd, maxBotDist);

    if (botHit) {
      const dmg = botHit.headshot ? damage * spec.headshotMult : damage;
      const killed = this.bots.damageBot(
        botHit.bot,
        dmg,
        'OPERATIVE ZERO',
        'alpha',
        heavy ? 'K-9 STAB' : 'K-9 SLASH',
        fwd.clone().multiplyScalar(heavy ? 6.5 : 3.2),
        botHit.headshot,
      );
      if (killed) this.player.kills += 1;
      this.graphics.spawnEnemyHit(botHit.point, fwd.clone().negate(), botHit.headshot || heavy, false);
      this.ui.triggerHitmarker(botHit.headshot || heavy || killed);
      this.audio.play('hit', 0.85, heavy ? 0.14 : 0.05);
    } else if (worldHit) {
      this.graphics.spawnSurfaceImpact(worldHit.point, worldHit.normal, worldHit.material);
      if (worldHit.barrelId) this.damageBarrel(worldHit.barrelId, damage);
    }
  }

  private firePlayerWeapon(): void {
    if (!this.player.alive || this.buyMenuOpen) return;
    if (this.isRoundMode() && this.roundPhase === 'buy') return;

    const fireRateMult = (this.player.ultActive ? 1.35 : 1.0) * (this.player.stimTimer > 0 ? 1.28 : 1.0);
    const { fired, spec, recoilPitch, recoilYaw } = this.weapons.tryFire(fireRateMult);
    if (!fired) {
      if (spec.category !== 'melee' && this.weapons.getAmmo().mag === 0 && this.weapons.reloadTimer <= 0) {
        const reloadMult = this.player.ultActive ? 1.5 : 1.0;
        if (this.weapons.startReload(reloadMult)) this.audio.play('reload', 0.75, 0.04);
      }
      return;
    }

    this.audio.playWeaponShot(spec.sfx, spec.id === 'smg_suppressed' ? 0.65 : 0.85);
    const isHeavy = spec.category === 'shotgun' || spec.category === 'sniper' || spec.id === 'revolver';
    const flashScale =
      spec.id === 'smg_suppressed' ? 0.25 : spec.id === 'pistol' ? 0.72 : isHeavy ? 1.5 : 1.1;
    this.graphics.triggerMuzzleFlash(flashScale, this.player.ultActive ? 0x6ef4ff : 0xffae42);
    if (isHeavy) {
      this.graphics.addCameraShake(0.20);
    } else if (spec.category === 'rifle' || spec.category === 'lmg') {
      this.graphics.addCameraShake(0.06);
    }
    this.player.applyRecoil(recoilPitch, recoilYaw);

    this.bots.alertBots(this.player.pos, spec.alertRadius, 'alpha');

    const eye = this.player.getEyePosition();
    const baseFwd = this.player.getForwardVector();
    const rightVec = new THREE.Vector3().crossVectors(baseFwd, new THREE.Vector3(0, 1, 0)).normalize();
    const upVec = new THREE.Vector3().crossVectors(rightVec, baseFwd).normalize();

    const muzzleOrigin = eye.clone()
      .addScaledVector(baseFwd, 0.72)
      .addScaledVector(rightVec, this.weapons.isScoped || this.weapons.isAds ? 0 : 0.19)
      .addScaledVector(upVec, this.weapons.isScoped ? -0.05 : this.weapons.isAds ? -0.09 : -0.14);

    if (!this.weapons.isScoped) {
      const ejectOrigin = eye.clone()
        .addScaledVector(baseFwd, 0.42)
        .addScaledVector(rightVec, 0.25)
        .addScaledVector(upVec, -0.16);
      this.graphics.spawnShellCasing(ejectOrigin, rightVec, upVec, baseFwd);
      this.graphics.spawnMuzzleSmoke(muzzleOrigin, baseFwd);
    }

    const isSniper = spec.category === 'sniper';
    const tracerColor = this.player.ultActive ? 0x7ef8ff : isSniper ? 0xfff5cc : 0xffe49e;

    let hitAnyBot = false;
    let criticalHit = false;
    for (let p = 0; p < spec.pellets; p++) {
      const aimScale = this.weapons.isScoped ? 0.10 : this.weapons.isAds ? 0.48 : 1.0;
      const spreadScale = aimScale * (this.player.crouching ? 0.65 : 1.0) * (this.player.ultActive ? 0.75 : 1.0);
      const dir = baseFwd.clone();
      dir.x += (Math.random() - 0.5) * spec.spread * spreadScale;
      dir.y += (Math.random() - 0.5) * spec.spread * spreadScale;
      dir.z += (Math.random() - 0.5) * spec.spread * spreadScale;
      dir.normalize();

      const worldHit = this.physics.raycastWorld(eye, dir, spec.range);
      const maxBotDist = worldHit ? worldHit.distance : spec.range;
      const botHit = this.bots.raycastHostileBots(eye, dir, maxBotDist);

      if (botHit) {
        hitAnyBot = true;
        const wasArmored = botHit.bot.hp > botHit.bot.maxHp * 0.45;
        const dmg = this.weapons.getDamageAtDistance(spec, botHit.distance, botHit.headshot);
        const killed = this.bots.damageBot(botHit.bot, dmg, 'OPERATIVE ZERO', 'alpha', spec.shortName, undefined, botHit.headshot);
        if (botHit.headshot || killed) criticalHit = true;
        if (killed) this.player.kills += 1;
        this.graphics.spawnTracer(muzzleOrigin, botHit.point, tracerColor, isSniper);
        this.graphics.spawnEnemyHit(botHit.point, dir.clone().negate(), botHit.headshot, wasArmored && !killed);
      } else if (worldHit) {
        this.graphics.spawnTracer(muzzleOrigin, worldHit.point, tracerColor, isSniper);
        this.graphics.spawnSurfaceImpact(worldHit.point, worldHit.normal, worldHit.material);
        if (worldHit.barrelId) {
          this.damageBarrel(worldHit.barrelId, spec.damage);
        } else if (spec.penetrationPower > 0) {
          // Wall-bang penetration through thin wood/sand/metal cover
          const pen = this.physics.tryPenetrate(eye, dir, worldHit, spec.penetrationPower, spec.range);
          if (pen) {
            this.graphics.spawnSurfaceImpact(pen.exitPoint, pen.exitNormal, worldHit.material);
            const postDist = pen.nextHit
              ? Math.max(0.2, pen.nextHit.distance - pen.exitPoint.distanceTo(eye))
              : Math.max(0.5, spec.range - pen.exitPoint.distanceTo(eye));
            const penBotHit = this.bots.raycastHostileBots(pen.exitPoint, dir, postDist);
            if (penBotHit) {
              hitAnyBot = true;
              const totalDist = pen.exitPoint.distanceTo(eye) + penBotHit.distance;
              const dmg = this.weapons.getDamageAtDistance(spec, totalDist, penBotHit.headshot) * pen.damageMult;
              const killed = this.bots.damageBot(
                penBotHit.bot,
                dmg,
                'OPERATIVE ZERO',
                'alpha',
                `${spec.shortName} [PEN]`,
                undefined,
                penBotHit.headshot,
              );
              if (penBotHit.headshot || killed) criticalHit = true;
              if (killed) this.player.kills += 1;
              this.graphics.spawnTracer(pen.exitPoint, penBotHit.point, tracerColor, isSniper);
              this.graphics.spawnEnemyHit(penBotHit.point, dir.clone().negate(), penBotHit.headshot, false);
            } else if (pen.nextHit) {
              this.graphics.spawnSurfaceImpact(pen.nextHit.point, pen.nextHit.normal, pen.nextHit.material);
            }
          }
        }
      } else {
        this.graphics.spawnTracer(muzzleOrigin, eye.clone().addScaledVector(dir, spec.range), tracerColor, isSniper);
      }
    }

    if (hitAnyBot) {
      this.ui.triggerHitmarker(criticalHit);
      this.audio.play('hit', 0.72, criticalHit ? 0.12 : 0.04);
    }
  }

  private updateGrenades(dt: number): void {
    const list = this.weapons.activeGrenades;
    for (let i = list.length - 1; i >= 0; i--) {
      const g = list[i];
      g.fuse -= dt;
      g.vel.y -= 18 * dt;
      const res = this.physics.moveEntity(g.pos, g.vel, dt, 0.14, 0.28);
      if (res.grounded) {
        g.vel.x *= 0.65;
        g.vel.z *= 0.65;
        g.vel.y = Math.abs(g.vel.y) * 0.35;
      }
      g.mesh.position.copy(g.pos);
      g.mesh.rotation.x += dt * 7;

      if (Math.random() < dt * 26) {
        this.graphics.spawnGrenadeTrail(g.pos);
      }

      if (g.fuse <= 0) {
        this.graphics.scene.remove(g.mesh);
        g.mesh.geometry.dispose();
        (g.mesh.material as THREE.Material).dispose();
        list.splice(i, 1);

        this.graphics.spawnExplosion(g.pos, this.player.pos, 1.0);
        this.audio.playSpatial('explosion', g.pos, this.player.pos, 60);

        for (const bot of this.bots.bots) {
          if (!bot.alive || bot.team !== 'hostile') continue;
          const dist = bot.pos.distanceTo(g.pos);
          if (dist < 7.5) {
            const dmg = (1 - dist / 7.5) * 140;
            const kb = bot.pos.clone().sub(g.pos).normalize().multiplyScalar(10);
            kb.y = 4;
            const killed = this.bots.damageBot(bot, dmg, 'OPERATIVE ZERO', 'alpha', 'FRAG', kb);
            this.ui.triggerHitmarker(killed);
            if (killed) this.player.kills += 1;
          }
        }

        for (const barrel of this.maps.barrels) {
          if (!barrel.exploded && barrel.position.distanceTo(g.pos) < 6.5) {
            this.detonateBarrel(barrel);
          }
        }
      }
    }
  }

  private updateRoundAndCharge(dt: number): { promptText: string | null; progress: number; progressLabel: string | null } {
    if (!this.isRoundMode()) {
      return { promptText: null, progress: 0, progressLabel: null };
    }

    if (this.roundPhase === 'buy') {
      this.roundTimer -= dt;
      this.timeRemaining = Math.max(0, this.roundTimer);
      if (this.roundTimer <= 0) {
        this.enterCombatPhase();
      }
      return { promptText: null, progress: 0, progressLabel: null };
    }

    if (this.roundPhase === 'round_end') {
      this.roundTimer -= dt;
      this.timeRemaining = Math.max(0, this.roundTimer);
      if (this.roundTimer <= 0 && this.screen === 'playing') {
        this.startRound(this.round + 1, this.player.alive);
      }
      return { promptText: null, progress: 0, progressLabel: null };
    }

    // Combat Phase
    let promptText: string | null = null;
    let progress = 0;
    let progressLabel: string | null = null;

    // Player Arm / Defuse channeling
    const eligible = this.getEligibleChargeAction();
    if (eligible) {
      if (eligible.action === 'arm') {
        promptText = `HOLD [4] TO ARM ENERGY CHARGE AT SITE ${eligible.siteId}`;
        if (this.player.isHoldingChargeKey()) {
          this.charge.isArming = true;
          this.charge.armingSiteId = eligible.siteId;
          this.charge.armingProgress = Math.min(1, this.charge.armingProgress + dt / CHARGE_ARM_TIME);
          progress = this.charge.armingProgress;
          progressLabel = `ARMING SITE ${eligible.siteId}`;
          if (this.charge.armingProgress >= 1) {
            this.armEnergyCharge(eligible.siteId, this.player.pos.clone(), 'OPERATIVE ZERO');
          }
        } else {
          this.charge.isArming = false;
          this.charge.armingProgress = 0;
        }
      } else {
        promptText = `HOLD [4] TO DEFUSE ENERGY CHARGE`;
        if (this.player.isHoldingChargeKey()) {
          this.charge.isDefusing = true;
          this.charge.defusingProgress = Math.min(1, this.charge.defusingProgress + dt / CHARGE_DEFUSE_TIME);
          progress = this.charge.defusingProgress;
          progressLabel = `DEFUSING SITE ${eligible.siteId}`;
          if (this.charge.defusingProgress >= 1) {
            this.defuseEnergyCharge('OPERATIVE ZERO', 'alpha');
          }
        } else {
          this.charge.isDefusing = false;
          this.charge.defusingProgress = 0;
        }
      }
    } else {
      this.charge.isArming = false;
      this.charge.isDefusing = false;
      this.charge.armingProgress = 0;
      this.charge.defusingProgress = 0;
    }

    // Armed Energy Charge countdown & ticking pulse
    if (this.charge.armed) {
      this.charge.detonateTimer -= dt;
      this.timeRemaining = Math.max(0, this.charge.detonateTimer);
      const urgency = 1 - Math.max(0, this.charge.detonateTimer / this.charge.detonateMax);
      this.maps.setEnergyChargeVisual(true, this.charge.position, urgency, this.elapsed);

      const tickInterval = Math.max(0.14, 1.0 - urgency * 0.84);
      this.chargeTickAccum += dt;
      if (this.chargeTickAccum >= tickInterval) {
        this.chargeTickAccum = 0;
        this.audio.playChargeTick(urgency);
      }

      if (this.charge.detonateTimer <= 0) {
        const blastPos = this.charge.position.clone();
        this.graphics.spawnExplosion(blastPos, this.player.pos, 2.4);
        this.audio.play('explosion', 1.0, 0.04);
        this.resetChargeState();
        const attackerTeam: Team = this.playerRole === 'attack' ? 'alpha' : 'hostile';
        this.finishRound(attackerTeam, 'ENERGY CHARGE DETONATED');
        return { promptText: null, progress: 0, progressLabel: null };
      }
    } else {
      this.roundTimer -= dt;
      this.timeRemaining = Math.max(0, this.roundTimer);
      if (this.roundTimer <= 0) {
        const defenderTeam: Team = this.playerRole === 'defend' ? 'alpha' : 'hostile';
        this.finishRound(defenderTeam, 'ROUND TIME EXPIRED');
        return { promptText: null, progress: 0, progressLabel: null };
      }
    }

    // Squad Elimination Check
    const alphaAlive = (this.player.alive ? 1 : 0) + this.bots.bots.filter((b) => b.alive && b.team === 'alpha').length;
    const hostileAlive = this.bots.bots.filter((b) => b.alive && b.team === 'hostile').length;

    const attackingTeam: Team = this.playerRole === 'attack' ? 'alpha' : 'hostile';
    const defendingTeam: Team = this.playerRole === 'defend' ? 'alpha' : 'hostile';
    const attackersAlive = attackingTeam === 'alpha' ? alphaAlive : hostileAlive;
    const defendersAlive = defendingTeam === 'alpha' ? alphaAlive : hostileAlive;

    if (defendersAlive === 0) {
      this.finishRound(attackingTeam, 'DEFENDERS ELIMINATED');
    } else if (attackersAlive === 0 && !this.charge.armed) {
      this.finishRound(defendingTeam, 'ATTACKERS ELIMINATED');
    }

    return { promptText, progress, progressLabel };
  }

  private updatePickups(): void {
    if (!this.player.alive || this.isRoundMode()) return;
    for (const pk of this.maps.pickups) {
      if (!pk.active) continue;
      if (this.player.pos.distanceTo(pk.position) < 1.65) {
        let taken = false;
        if (pk.type === 'health' && this.player.hp < this.player.maxHp) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 40);
          this.ui.showBanner('+40 HEALTH RESTORED', 1.2);
          taken = true;
        } else if (pk.type === 'armor' && this.player.armor < this.player.maxArmor) {
          this.player.armor = Math.min(this.player.maxArmor, this.player.armor + 50);
          this.ui.showBanner('+50 ARMOR PLATING', 1.2);
          taken = true;
        } else if (pk.type === 'ammo') {
          this.weapons.refillAmmo();
          this.ui.showBanner('AMMO & FRAG RESUPPLY', 1.2);
          taken = true;
        }
        if (taken) {
          pk.active = false;
          pk.respawnTimer = 14;
          if (pk.mesh) pk.mesh.visible = false;
          this.audio.play('capture', 0.6, 0.08);
        }
      }
    }
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;
    this.maps.updateVisuals(this.elapsed, dt, this.charge.armed ? this.charge.siteId : null);
    this.weapons.viewmodelRoot.visible = this.screen === 'playing' || this.screen === 'paused';

    if (this.screen === 'title' || this.screen === 'select') {
      const r = 26;
      const angle = this.elapsed * 0.14;
      this.graphics.camera.position.set(Math.sin(angle) * r, 9.2, Math.cos(angle) * r);
      this.graphics.camera.lookAt(0, 2.0, 0);
      this.graphics.updateVfx(dt);
      this.syncHandleState();
      return;
    }

    if (this.screen !== 'playing') {
      this.syncHandleState();
      return;
    }

    // Non-round modes respawn player after timer
    if (!this.player.alive && !this.isRoundMode()) {
      this.player.respawnTimer -= dt;
      if (this.player.respawnTimer <= 0) {
        this.player.resetAt(this.maps.currentDef.playerSpawn, this.maps.currentDef.playerSpawnYaw, false);
        this.weapons.resetAmmo();
      }
    }

    this.weapons.setAiming(this.player.mouseDownRight && !this.buyMenuOpen);

    if (this.weapons.pollBurstShot(dt)) {
      this.firePlayerWeapon();
    } else if (this.player.mouseDownLeft && this.weapons.getSpec().automatic && !this.buyMenuOpen) {
      this.firePlayerWeapon();
    }

    const wasUltActive = this.player.ultActive;
    const buyZoneMinZ = this.isRoundMode() && this.roundPhase === 'buy' ? 16.6 : undefined;
    const shake = this.graphics.getCameraShakeOffset(dt);
    const activeSpec = this.weapons.getSpec();
    const moveSpeed = this.player.update(
      dt,
      this.physics,
      this.graphics.camera,
      this.settings.fov,
      this.weapons.isScoped || this.weapons.isAds,
      this.weapons.getTargetZoomFov(),
      shake,
      buyZoneMinZ,
      activeSpec.moveSpeedMult,
    );

    if (wasUltActive && !this.player.ultActive) {
      this.bots.setUltimateHighlight(false);
    }

    const lookDelta = this.player.consumeLookDelta();
    this.weapons.update(dt, moveSpeed, this.player.grounded, undefined, {
      lookDeltaX: lookDelta.x,
      lookDeltaY: lookDelta.y,
      strafeInput: this.player.getStrafeInput(),
      sprinting: this.player.sprinting,
    });
    this.graphics.shieldMesh.visible = this.player.shieldActive;

    this.bots.update(
      dt,
      this.physics,
      this.maps.currentDef,
      this.maps.controlPoints,
      this.currentMode,
      this.currentDifficulty,
      this.player.pos,
      this.player.alive,
      this.roundPhase,
      this.playerRole,
      this.charge,
      (origin, dir, maxDist) => this.graphics.raycastAegisBarrier(origin, dir, maxDist),
      (from, to) => this.graphics.isLineBlockedBySmoke(from, to),
    );

    this.updateGrenades(dt);
    this.updateHazardZones(dt);
    const chargeHud = this.updateRoundAndCharge(dt);
    this.updatePickups();
    this.graphics.updateVfx(dt, this.player.pos, this.physics);

    if (!this.isRoundMode()) {
      if (this.currentMode !== 'practice') {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      }
      if (this.currentMode === 'tdm') {
        if (this.alphaScore >= 30) {
          this.endMatch(true, `Alpha Squad Won 30-${Math.floor(this.hostileScore)} · ${this.player.kills} Eliminations`);
        } else if (this.hostileScore >= 30) {
          this.endMatch(false, `Syndicate Won 30-${Math.floor(this.alphaScore)}`);
        }
      } else if (this.currentMode === 'deathmatch') {
        if (this.alphaScore >= 20) {
          this.endMatch(true, `Free-For-All Victory · ${this.player.kills} Eliminations`);
        }
      }
      if (this.timeRemaining <= 0 && this.currentMode !== 'practice') {
        const won = this.alphaScore >= this.hostileScore;
        this.endMatch(won, `Time Expired · Score ${Math.floor(this.alphaScore)} — ${Math.floor(this.hostileScore)}`);
      }
    }

    // Minimap entities (player + teammates + spotted enemies)
    const radarEntities: MinimapEntity[] = [];
    if (this.player.alive) {
      radarEntities.push({ x: this.player.pos.x, z: this.player.pos.z, team: 'alpha', isPlayer: true, yaw: this.player.yaw });
    }
    for (const b of this.bots.bots) {
      if (!b.alive) continue;
      if (b.team === 'alpha' || b.spottedTimer > 0 || this.player.ultActive || this.currentMode === 'practice') {
        radarEntities.push({ x: b.pos.x, z: b.pos.z, team: b.team });
      }
    }
    this.ui.renderMinimap(
      this.physics.colliders,
      this.maps.controlPoints,
      radarEntities,
      this.physics.arenaHalfExtent,
      this.charge.armed ? this.charge.siteId : null,
      this.elapsed,
    );

    const alphaBots = this.bots.bots.filter((b) => b.team === 'alpha');
    const hostileBots = this.bots.bots.filter((b) => b.team === 'hostile');
    const alphaAlive = (this.player.alive ? 1 : 0) + alphaBots.filter((b) => b.alive).length;
    const alphaTotal = 1 + alphaBots.length;
    const hostileAlive = hostileBots.filter((b) => b.alive).length;
    const hostileTotal = hostileBots.length;

    const moveFactor = Math.min(1, moveSpeed / 9.0) * 0.55;
    const airFactor = this.player.grounded ? 0 : 0.45;
    const crouchScale = this.player.crouching ? 0.5 : 1.0;
    const crosshairSpread = (moveFactor + airFactor + this.weapons.crosshairRecoil * 0.95) * crouchScale;

    const spec = this.weapons.getSpec();
    const ammo = this.weapons.getAmmo();
    this.ui.updateHud(dt, {
      hp: this.player.hp,
      armor: this.player.armor,
      maxArmor: this.player.maxArmor,
      credits: this.credits,
      canBuy: this.canOpenBuyMenu(),
      adrenalineActive: this.player.adrenalineActive,
      adrenalineCd: this.player.adrenalineCooldown,
      dashCd: this.player.dashCooldown,
      dashActive: this.player.dashActive,
      dashCharges: this.player.dashCharges,
      maxDashCharges: this.player.maxDashCharges,
      barrierCd: this.player.barrierCooldown,
      barrierActive: this.graphics.hasActiveBarrier(),
      barrierRemaining: this.graphics.getBarrierRemaining(),
      barrierCharges: this.player.barrierCharges,
      maxBarrierCharges: this.player.maxBarrierCharges,
      shockwaveCd: this.player.shockwaveCooldown,
      shockwaveCharges: this.player.shockwaveCharges,
      maxShockwaveCharges: this.player.maxShockwaveCharges,
      ultPoints: this.player.ultPoints,
      ultMax: this.player.ultMax,
      ultActive: this.player.ultActive,
      ultTimer: this.player.ultTimer,
      ultDuration: this.player.ultDuration,
      grenades: this.weapons.grenadesLeft,
      weaponName: spec.name,
      weaponCategory: spec.category,
      weaponSlot: spec.slot,
      ownedWeapons: this.weapons.ownedWeapons,
      mag: ammo.mag,
      reserve: ammo.reserve,
      reloading: this.weapons.reloadTimer > 0,
      scoped: this.weapons.isScoped,
      adsActive: this.weapons.isAds,
      pointerLocked: this.player.pointerLocked,
      buyMenuOpen: this.buyMenuOpen,
      damageFlash: this.player.damageFlashTimer,
      auraFlash: this.player.auraFlashTimer,
      alphaScore: this.alphaScore,
      hostileScore: this.hostileScore,
      alphaAlive,
      alphaTotal,
      hostileAlive,
      hostileTotal,
      round: this.round,
      roundPhase: this.roundPhase,
      playerRole: this.playerRole,
      timeRemaining: this.timeRemaining,
      chargeArmed: this.charge.armed,
      chargeSiteId: this.charge.siteId,
      chargePromptText: chargeHud.promptText,
      chargeProgress: chargeHud.progress,
      chargeProgressLabel: chargeHud.progressLabel,
      controlPoints: this.maps.controlPoints,
      showControlPoints: this.isRoundMode(),
      crosshairSpread,
    });

    if (this.scoreboardOpen) {
      this.ui.showScoreboard(true, this.getScoreRows());
    }

    this.syncHandleState();
  }

  private getScoreRows(): ScoreRow[] {
    const rows: ScoreRow[] = [
      {
        name: 'OPERATIVE ZERO (YOU)',
        team: 'alpha',
        kills: this.player.kills,
        deaths: this.player.deaths,
        alive: this.player.alive,
        isPlayer: true,
      },
      ...this.bots.bots.map((b) => ({
        name: b.name,
        team: b.team,
        kills: b.kills,
        deaths: b.deaths,
        alive: b.alive,
        isPlayer: false,
      })),
    ];
    return rows.sort((a, b) => b.kills - a.kills);
  }

  private loop(time: number): void {
    this.timer.update(time);
    const dt = Math.min(0.05, Math.max(0.001, this.timer.getDelta()));
    this.stepSimulation(dt);
    this.graphics.render();
    requestAnimationFrame((t) => this.loop(t));
  }

  private stateObj: GameHandleState = {
    screen: 'title',
    score: 0,
    alphaScore: 0,
    hostileScore: 0,
    lives: 1,
    map: 'foundry',
    mode: 'competitive',
    difficulty: 'medium',
    wave: 1,
    round: 1,
    roundPhase: 'buy',
    roundTimer: BUY_PHASE_DURATION,
    playerRole: 'attack',
    operative: 'stryker',
    credits: 1000,
    ultPoints: 0,
    ultMax: 6,
    ultActive: false,
    buyMenuOpen: false,
    timeRemaining: BUY_PHASE_DURATION,
    charge: {
      armed: false,
      siteId: null,
      detonateTimer: CHARGE_DETONATE_TIME,
      armingProgress: 0,
      defusingProgress: 0,
    },
    player: {
      x: 0,
      y: 0,
      z: 26,
      hp: 100,
      armor: 0,
      weapon: 'pistol',
      ammo: 15,
      reserve: 75,
      adrenalineActive: false,
      shieldActive: false,
      dashActive: false,
      dashCooldown: 0,
      dashCharges: 1,
      barrierActive: false,
      barrierCooldown: 0,
      barrierCharges: 1,
      shockwaveCooldown: 0,
      shockwaveCharges: 1,
      ultActive: false,
      ultTimer: 0,
      inspecting: false,
      adsActive: false,
      weaponSkin: 'factory',
      kills: 0,
      deaths: 0,
    },
    controlPoints: [],
    botsAlive: 0,
    alphaAlive: 5,
    hostileAlive: 5,
  };

  private syncHandleState(): void {
    const spec = this.weapons.getSpec();
    const ammo = this.weapons.getAmmo();
    const alphaAlive = (this.player.alive ? 1 : 0) + this.bots.bots.filter((b) => b.alive && b.team === 'alpha').length;
    const hostileAlive = this.bots.bots.filter((b) => b.alive && b.team === 'hostile').length;

    this.stateObj.screen = this.screen;
    this.stateObj.score = Math.floor(this.alphaScore);
    this.stateObj.alphaScore = Math.floor(this.alphaScore);
    this.stateObj.hostileScore = Math.floor(this.hostileScore);
    this.stateObj.lives = this.player.alive ? 1 : 0;
    this.stateObj.map = this.currentMap;
    this.stateObj.mode = this.currentMode;
    this.stateObj.difficulty = this.currentDifficulty;
    this.stateObj.wave = this.wave;
    this.stateObj.round = this.round;
    this.stateObj.roundPhase = this.roundPhase;
    this.stateObj.roundTimer = Math.ceil(this.roundTimer);
    this.stateObj.playerRole = this.playerRole;
    this.stateObj.operative = this.currentOperativeId;
    this.stateObj.credits = this.credits;
    this.stateObj.ultPoints = this.player.ultPoints;
    this.stateObj.ultMax = this.player.ultMax;
    this.stateObj.ultActive = this.player.ultActive;
    this.stateObj.buyMenuOpen = this.buyMenuOpen;
    this.stateObj.timeRemaining = Math.floor(this.timeRemaining);
    this.stateObj.charge = {
      armed: this.charge.armed,
      siteId: this.charge.siteId,
      detonateTimer: Number(this.charge.detonateTimer.toFixed(1)),
      armingProgress: Number(this.charge.armingProgress.toFixed(2)),
      defusingProgress: Number(this.charge.defusingProgress.toFixed(2)),
    };
    this.stateObj.player = {
      x: Number(this.player.pos.x.toFixed(2)),
      y: Number(this.player.pos.y.toFixed(2)),
      z: Number(this.player.pos.z.toFixed(2)),
      hp: Math.ceil(this.player.hp),
      armor: Math.ceil(this.player.armor),
      weapon: spec.id,
      ammo: ammo.mag,
      reserve: ammo.reserve,
      adrenalineActive: this.player.adrenalineActive,
      shieldActive: this.graphics.hasActiveBarrier(),
      dashActive: this.player.dashActive,
      dashCooldown: Number(this.player.dashCooldown.toFixed(2)),
      dashCharges: this.player.dashCharges,
      barrierActive: this.graphics.hasActiveBarrier(),
      barrierCooldown: Number(this.player.barrierCooldown.toFixed(2)),
      barrierCharges: this.player.barrierCharges,
      shockwaveCooldown: Number(this.player.shockwaveCooldown.toFixed(2)),
      shockwaveCharges: this.player.shockwaveCharges,
      ultActive: this.player.ultActive,
      ultTimer: Number(this.player.ultTimer.toFixed(2)),
      inspecting: this.weapons.isInspecting(),
      adsActive: this.weapons.isAds || this.weapons.isScoped,
      weaponSkin: this.weapons.activeSkin,
      kills: this.player.kills,
      deaths: this.player.deaths,
    };
    this.stateObj.controlPoints = this.maps.controlPoints.map((cp) => ({
      id: cp.id,
      owner: cp.owner,
      progress: Math.round(cp.progress),
    }));
    this.stateObj.botsAlive = this.bots.bots.filter((b) => b.alive).length;
    this.stateObj.alphaAlive = alphaAlive;
    this.stateObj.hostileAlive = hostileAlive;
  }

  private exposeGameHandle(): void {
    const handle: GameHandle = {
      state: this.stateObj,
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(stepDt);
        }
        this.graphics.render();
      },
      pause: () => this.pause(),
      resume: () => this.resume(),
      startMatch: (m, mode, d) => this.startMatch(m, mode, d),
      moveToObjective: (index: number) => {
        const cp = this.maps.controlPoints[index];
        if (cp) {
          this.player.pos.set(cp.position.x, cp.position.y, cp.position.z);
          this.syncHandleState();
        }
      },
      triggerPower: (p) => this.triggerPower(p),
      inspectWeapon: () => this.inspectWeapon(),
      setWeaponSkin: (skin) => this.setWeaponSkin(skin),
      equipWeapon: (id) => {
        const ok = this.weapons.equipWeaponById(id);
        this.syncHandleState();
        return ok;
      },
      selectOperative: (id) => this.selectOperative(id),
      openOperativeSelect: () => this.openOperativeSelect(),
      toggleBuyMenu: (open) => this.toggleBuyMenu(open),
      buyItem: (itemId) => this.buyItem(itemId),
      skipBuyPhase: () => this.skipBuyPhase(),
    };
    window.game = handle;
  }
}

new OperationZeroGame();
