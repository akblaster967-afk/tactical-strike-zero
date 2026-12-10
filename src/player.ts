import * as THREE from 'three';
import { PhysicsWorld } from './physics';
import { GameSettings } from './types';

export class PlayerController {
  public pos = new THREE.Vector3(0, 0, 24);
  public vel = new THREE.Vector3();
  public yaw = 0;
  public pitch = 0;
  public grounded = true;
  public crouching = false;
  public sprinting = false;
  public radius = 0.42;
  public eyeHeight = 1.66;

  public hp = 100;
  public maxHp = 100;
  public armor = 0;
  public maxArmor = 50;
  public armorTier: 'none' | 'light' | 'heavy' = 'none';
  public kills = 0;
  public deaths = 0;
  public alive = true;
  public respawnTimer = 0;

  // Adrenaline Dodge (ALT)
  public adrenalineActive = false;
  public adrenalineTimer = 0;
  public adrenalineCooldown = 0;

  // Tactical Combat Abilities (Q / E / F) with economy charges
  public useChargeEconomy = true;
  public dashCharges = 1;
  public maxDashCharges = 2;
  public barrierCharges = 1;
  public maxBarrierCharges = 2;
  public shockwaveCharges = 1;
  public maxShockwaveCharges = 2;

  public dashCooldown = 0;
  public dashActive = false;
  public dashTimer = 0;
  public dashDuration = 0.24;
  public dashBoostTimer = 0;
  public dashFovKick = 0;
  public dashTrailAccum = 0;
  public dashDir = new THREE.Vector3(0, 0, -1);

  public barrierCooldown = 0;
  public shockwaveCooldown = 0;

  // Ultimate Ability (X) — Operative Ultimate
  public ultPoints = 0;
  public ultMax = 6;
  public ultActive = false;
  public ultTimer = 0;
  public ultDuration = 10.0;

  // Combat Stim buff (from Stim Beacon / Heat Surge)
  public stimTimer = 0;

  // Legacy aliases kept for compatibility
  public blastCooldown = 0;
  public shadowCooldown = 0;
  public shieldCooldown = 0;
  public shieldActive = false;
  public shieldTimer = 0;
  public auraFlashTimer = 0;
  public damageFlashTimer = 0;
  public stepDistance = 0;

  // Input state
  public keys = new Set<string>();
  public mouseDownLeft = false;
  public mouseDownRight = false;
  public pointerLocked = false;
  public buyMenuOpen = false;
  private dragLooking = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private pendingLookX = 0;
  private pendingLookY = 0;

  public onFootstep?: () => void;
  public onSingleFire?: () => void;
  public onAltFire?: () => void;
  public onReload?: () => void;
  public onInspectWeapon?: () => void;
  public onWeaponSwitch?: (slot: number) => void;
  public onPower?: (power: 'dash' | 'barrier' | 'shockwave' | 'ultimate' | 'blast' | 'shadow' | 'shield' | 'adrenaline' | 'grenade') => void;
  public onDashTrail?: (pos: THREE.Vector3, dir: THREE.Vector3) => void;
  public onTogglePause?: () => void;
  public onToggleBuyMenu?: () => void;
  public onSkipBuyPhase?: () => void;
  public onScoreboard?: (show: boolean) => void;
  public isNearChargeInteract?: () => boolean;

  private settings: GameSettings;
  private canvas: HTMLCanvasElement;
  private isPlayingCb: () => boolean;

  public consumeLookDelta(): { x: number; y: number } {
    const res = { x: this.pendingLookX, y: this.pendingLookY };
    this.pendingLookX = 0;
    this.pendingLookY = 0;
    return res;
  }

  public getStrafeInput(): number {
    if (this.buyMenuOpen) return 0;
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0;
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0;
    return right - left;
  }

  constructor(canvas: HTMLCanvasElement, settings: GameSettings, isPlayingCb: () => boolean) {
    this.canvas = canvas;
    this.settings = settings;
    this.isPlayingCb = isPlayingCb;
    this.bindInputs();
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = settings;
  }

  public resetAt(spawn: THREE.Vector3, yaw = 0, keepArmor = false): void {
    this.pos.copy(spawn);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.hp = this.maxHp;
    if (!keepArmor) {
      this.armor = this.useChargeEconomy ? 0 : this.maxArmor;
      this.armorTier = this.useChargeEconomy ? 'none' : 'heavy';
    }
    this.alive = true;
    this.respawnTimer = 0;
    this.adrenalineActive = false;
    this.adrenalineTimer = 0;
    this.adrenalineCooldown = 0;
    this.dashCooldown = 0;
    this.dashActive = false;
    this.dashTimer = 0;
    this.dashBoostTimer = 0;
    this.dashFovKick = 0;
    this.dashTrailAccum = 0;
    this.barrierCooldown = 0;
    this.shockwaveCooldown = 0;
    this.blastCooldown = 0;
    this.shadowCooldown = 0;
    this.shieldCooldown = 0;
    this.shieldActive = false;
    this.shieldTimer = 0;
    this.ultActive = false;
    this.ultTimer = 0;
    this.stimTimer = 0;
    this.auraFlashTimer = 0;
    this.damageFlashTimer = 0;
  }

  public consumeAbilitySlot(slot: 'q' | 'e' | 'f', cooldown: number): boolean {
    if (!this.alive) return false;
    if (slot === 'q') {
      if (this.dashCooldown > 0) return false;
      if (this.useChargeEconomy && this.dashCharges <= 0) return false;
      if (this.useChargeEconomy) this.dashCharges -= 1;
      this.dashCooldown = this.useChargeEconomy ? cooldown : cooldown * 2.2;
    } else if (slot === 'e') {
      if (this.barrierCooldown > 0) return false;
      if (this.useChargeEconomy && this.barrierCharges <= 0) return false;
      if (this.useChargeEconomy) this.barrierCharges -= 1;
      this.barrierCooldown = this.useChargeEconomy ? cooldown : cooldown * 2.2;
    } else {
      if (this.shockwaveCooldown > 0) return false;
      if (this.useChargeEconomy && this.shockwaveCharges <= 0) return false;
      if (this.useChargeEconomy) this.shockwaveCharges -= 1;
      this.shockwaveCooldown = this.useChargeEconomy ? cooldown : cooldown * 2.2;
    }
    this.auraFlashTimer = 0.45;
    return true;
  }

  public performDashVelocity(): THREE.Vector3 {
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const dir = new THREE.Vector3();
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dir.add(fwd);
    if (this.keys.has('ArrowDown')) dir.sub(fwd);
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dir.add(right);
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dir.sub(right);
    if (dir.lengthSq() < 0.001) dir.copy(fwd);
    dir.normalize();

    this.dashDir.copy(dir);
    this.dashActive = true;
    this.dashTimer = this.dashDuration;
    this.dashBoostTimer = 0.85;
    this.dashFovKick = 12.5;
    this.dashTrailAccum = 0;
    this.vel.x = dir.x * 26.5;
    this.vel.z = dir.z * 26.5;
    if (this.grounded) this.vel.y = Math.max(this.vel.y, 1.4);
    return dir.clone();
  }

  public performUpdraftLeap(): void {
    this.vel.y = 12.2;
    this.grounded = false;
    this.dashFovKick = 9.0;
    this.dashBoostTimer = 0.7;
  }

  public grantRoundSignatureCharges(): void {
    this.dashCharges = Math.max(1, this.dashCharges);
    this.barrierCharges = Math.max(1, this.barrierCharges);
    this.shockwaveCharges = Math.max(1, this.shockwaveCharges);
  }

  public addUltPoints(points: number): void {
    if (this.ultActive) return;
    this.ultPoints = Math.min(this.ultMax, this.ultPoints + points);
  }

  public activateUltimate(): boolean {
    if (!this.alive || this.ultActive || this.ultPoints < this.ultMax) return false;
    this.ultPoints = 0;
    this.ultActive = true;
    this.ultTimer = this.ultDuration;
    this.auraFlashTimer = 0.85;
    return true;
  }

  public isHoldingChargeKey(): boolean {
    return this.keys.has('Digit4');
  }

  public getEyePosition(): THREE.Vector3 {
    return new THREE.Vector3(this.pos.x, this.pos.y + this.eyeHeight, this.pos.z);
  }

  public getForwardVector(): THREE.Vector3 {
    const dir = new THREE.Vector3(0, 0, -1);
    const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
    dir.applyEuler(euler);
    return dir.normalize();
  }

  public applyRecoil(pitchKick: number, yawKick: number): void {
    const mult = this.ultActive ? 0.72 : 1.0;
    this.pitch = Math.min(Math.PI * 0.46, this.pitch + pitchKick * mult);
    this.yaw += yawKick * mult;
  }

  public takeDamage(amount: number): boolean {
    if (!this.alive) return false;
    let dmg = amount;
    if (this.shieldActive) dmg *= 0.2;
    if (this.adrenalineActive) dmg *= 0.55;
    if (this.ultActive) dmg *= 0.82;

    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, dmg * 0.65);
      this.armor = Math.max(0, this.armor - absorbed);
      dmg -= absorbed;
      if (this.armor <= 0) this.armorTier = 'none';
    }

    this.hp = Math.max(0, this.hp - dmg);
    this.damageFlashTimer = 0.35;

    if (this.hp <= 0) {
      this.alive = false;
      this.deaths += 1;
      this.respawnTimer = 2.6;
      this.ultActive = false;
      this.ultTimer = 0;
      return true;
    }
    return false;
  }

  public activateAdrenaline(): boolean {
    if (!this.alive || this.adrenalineCooldown > 0 || this.adrenalineActive) return false;
    this.adrenalineActive = true;
    this.adrenalineTimer = 3.6;
    this.adrenalineCooldown = 10.0;
    return true;
  }

  /**
   * Q — Kinetic Dash: directional burst in current WASD movement direction (or forward if standing still).
   */
  public activateDash(): { activated: boolean; dir: THREE.Vector3 } {
    if (!this.alive || this.dashCooldown > 0 || this.dashActive) {
      return { activated: false, dir: this.dashDir.clone() };
    }
    if (this.useChargeEconomy && this.dashCharges <= 0) {
      return { activated: false, dir: this.dashDir.clone() };
    }
    if (this.useChargeEconomy) this.dashCharges -= 1;

    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const dir = new THREE.Vector3();
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dir.add(fwd);
    if (this.keys.has('ArrowDown')) dir.sub(fwd);
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dir.add(right);
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dir.sub(right);
    if (dir.lengthSq() < 0.001) dir.copy(fwd);
    dir.normalize();

    this.dashDir.copy(dir);
    this.dashActive = true;
    this.dashTimer = this.dashDuration;
    this.dashBoostTimer = 0.85;
    this.dashFovKick = 12.5;
    this.dashTrailAccum = 0;
    this.dashCooldown = this.useChargeEconomy ? 2.5 : 8.0;
    this.auraFlashTimer = 0.42;

    this.vel.x = dir.x * 26.5;
    this.vel.z = dir.z * 26.5;
    if (this.grounded) {
      this.vel.y = Math.max(this.vel.y, 1.4);
    }

    return { activated: true, dir: dir.clone() };
  }

  /**
   * E — Aegis Barrier: deploys a world-space energy wall in front of the player.
   */
  public activateBarrier(): boolean {
    if (!this.alive || this.barrierCooldown > 0) return false;
    if (this.useChargeEconomy && this.barrierCharges <= 0) return false;
    if (this.useChargeEconomy) this.barrierCharges -= 1;
    this.barrierCooldown = this.useChargeEconomy ? 4.0 : 14.0;
    this.auraFlashTimer = 0.38;
    return true;
  }

  /**
   * F — Shockwave Pulse: telekinetic energy blast forward with knockback + AoE damage.
   */
  public activateShockwave(): boolean {
    if (!this.alive || this.shockwaveCooldown > 0) return false;
    if (this.useChargeEconomy && this.shockwaveCharges <= 0) return false;
    if (this.useChargeEconomy) this.shockwaveCharges -= 1;
    this.shockwaveCooldown = this.useChargeEconomy ? 4.0 : 16.0;
    this.auraFlashTimer = 0.55;
    return true;
  }

  public activateShadowStep(physics: PhysicsWorld): boolean {
    if (!this.alive || this.shadowCooldown > 0) return false;
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    for (let i = 0; i < 12; i++) {
      const stepVel = fwd.clone().multiplyScalar(32);
      physics.moveEntity(this.pos, stepVel, 0.025, this.radius, this.crouching ? 1.25 : 1.8);
    }
    this.shadowCooldown = 6.5;
    this.auraFlashTimer = 0.45;
    return true;
  }

  public activateShield(): boolean {
    if (!this.alive || this.shieldCooldown > 0) return false;
    this.shieldActive = true;
    this.shieldTimer = 4.5;
    this.shieldCooldown = 12.0;
    this.auraFlashTimer = 0.55;
    return true;
  }

  public activateBlast(): boolean {
    if (!this.alive || this.blastCooldown > 0) return false;
    this.blastCooldown = 7.5;
    this.auraFlashTimer = 0.5;
    return true;
  }

  public update(
    dt: number,
    physics: PhysicsWorld,
    camera: THREE.PerspectiveCamera,
    baseFov: number,
    isScoped: boolean,
    zoomFov?: number,
    shake?: { pitch: number; yaw: number; roll: number },
    buyZoneMinZ?: number,
    weaponSpeedMult = 1.0,
  ): number {
    if (this.damageFlashTimer > 0) this.damageFlashTimer = Math.max(0, this.damageFlashTimer - dt);
    if (this.auraFlashTimer > 0) this.auraFlashTimer = Math.max(0, this.auraFlashTimer - dt);
    if (this.adrenalineCooldown > 0) this.adrenalineCooldown = Math.max(0, this.adrenalineCooldown - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.barrierCooldown > 0) this.barrierCooldown = Math.max(0, this.barrierCooldown - dt);
    if (this.shockwaveCooldown > 0) this.shockwaveCooldown = Math.max(0, this.shockwaveCooldown - dt);
    if (this.blastCooldown > 0) this.blastCooldown = Math.max(0, this.blastCooldown - dt);
    if (this.shadowCooldown > 0) this.shadowCooldown = Math.max(0, this.shadowCooldown - dt);
    if (this.shieldCooldown > 0) this.shieldCooldown = Math.max(0, this.shieldCooldown - dt);

    if (this.dashBoostTimer > 0) {
      this.dashBoostTimer = Math.max(0, this.dashBoostTimer - dt);
    }
    if (this.dashFovKick > 0) {
      this.dashFovKick = Math.max(0, this.dashFovKick - dt * 26);
    }

    if (this.adrenalineActive) {
      this.adrenalineTimer -= dt;
      if (this.adrenalineTimer <= 0) {
        this.adrenalineActive = false;
        this.adrenalineTimer = 0;
      }
    }

    if (this.ultActive) {
      this.ultTimer -= dt;
      if (this.ultTimer <= 0) {
        this.ultActive = false;
        this.ultTimer = 0;
      }
    }

    if (this.stimTimer > 0) {
      this.stimTimer = Math.max(0, this.stimTimer - dt);
    }

    if (this.shieldActive) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0) {
        this.shieldActive = false;
        this.shieldTimer = 0;
      }
    }

    if (!this.alive) return 0;

    if (!this.buyMenuOpen) {
      this.pollGamepad(dt);
    }

    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const move = new THREE.Vector3();
    if (!this.buyMenuOpen) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) move.add(fwd);
      if (this.keys.has('ArrowDown')) move.sub(fwd);
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) move.add(right);
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) move.sub(right);
      if (move.lengthSq() > 0) move.normalize();
    }

    this.crouching = !this.buyMenuOpen && (this.keys.has('ControlLeft') || this.keys.has('ControlRight'));
    this.sprinting = !this.buyMenuOpen && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && !this.crouching && move.lengthSq() > 0 && !isScoped;

    let speed = 6.8 * weaponSpeedMult;
    if (this.crouching) speed = 3.7 * weaponSpeedMult;
    else if (this.sprinting) speed = 10.2 * weaponSpeedMult;
    if (this.adrenalineActive) speed *= 1.48;
    if (this.ultActive) speed *= 1.18;
    if (this.stimTimer > 0) speed *= 1.22;
    if (this.dashBoostTimer > 0) speed *= 1.24;
    if (isScoped) speed *= 0.6;

    if (this.dashActive) {
      this.dashTimer -= dt;
      const frac = Math.max(0, this.dashTimer / this.dashDuration);
      const dashSpeed = 14.0 + 13.5 * frac;
      this.vel.x = this.dashDir.x * dashSpeed;
      this.vel.z = this.dashDir.z * dashSpeed;

      this.dashTrailAccum += dt;
      if (this.dashTrailAccum >= 0.025) {
        this.dashTrailAccum = 0;
        this.onDashTrail?.(this.pos.clone(), this.dashDir.clone());
      }

      if (this.dashTimer <= 0) {
        this.dashActive = false;
        this.dashTimer = 0;
      }
    } else {
      // Exponential damping keeps movement equally smooth at every frame rate.
      const moving = move.lengthSq() > 0;
      const response = this.grounded ? (moving ? 0.075 : 0.06) : 0.16;
      this.vel.x = THREE.MathUtils.damp(this.vel.x, move.x * speed, response, dt);
      this.vel.z = THREE.MathUtils.damp(this.vel.z, move.z * speed, response, dt);
    }

    if (!this.buyMenuOpen && this.grounded && this.keys.has('Space')) {
      this.vel.y = 7.4;
      this.grounded = false;
    }

    this.vel.y -= 20.5 * dt;

    const height = this.crouching ? 1.25 : 1.82;
    const prevX = this.pos.x;
    const prevZ = this.pos.z;
    const res = physics.moveEntity(this.pos, this.vel, dt, this.radius, height);
    this.grounded = res.grounded;

    // Enforce spawn barrier during Buy Phase
    if (buyZoneMinZ !== undefined && this.pos.z < buyZoneMinZ) {
      this.pos.z = buyZoneMinZ;
      if (this.vel.z < 0) this.vel.z = 0;
    }

    const targetEye = this.crouching ? 1.08 : 1.66;
    this.eyeHeight = THREE.MathUtils.lerp(this.eyeHeight, targetEye, Math.min(1, dt * 14));

    const horizDist = Math.hypot(this.pos.x - prevX, this.pos.z - prevZ);
    const horizSpeed = dt > 0 ? horizDist / dt : 0;

    if (this.grounded && horizDist > 0.001 && !this.dashActive) {
      this.stepDistance += horizDist;
      const stride = this.sprinting ? 2.5 : this.crouching ? 3.2 : 2.2;
      if (this.stepDistance >= stride) {
        this.stepDistance = 0;
        this.onFootstep?.();
      }
    }

    camera.position.set(this.pos.x, this.pos.y + this.eyeHeight, this.pos.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = this.yaw + (shake?.yaw ?? 0);
    camera.rotation.x = this.pitch + (shake?.pitch ?? 0);
    camera.rotation.z = shake?.roll ?? 0;

    const targetFov = zoomFov !== undefined
      ? zoomFov
      : baseFov + (this.adrenalineActive ? 11 : this.sprinting ? 5 : 0) + (this.ultActive ? 5.5 : 0) + this.dashFovKick;
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 16));
      camera.updateProjectionMatrix();
    }

    return horizSpeed;
  }

  private pollGamepad(dt: number): void {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (!pad) return;
    const dead = 0.18;
    const rx = Math.abs(pad.axes[2] || 0) > dead ? pad.axes[2] : 0;
    const ry = Math.abs(pad.axes[3] || 0) > dead ? pad.axes[3] : 0;
    this.yaw -= rx * 2.4 * this.settings.sensitivity * dt;
    this.pitch = Math.max(-Math.PI * 0.46, Math.min(Math.PI * 0.46, this.pitch - ry * 1.9 * this.settings.sensitivity * dt));
    if (pad.buttons[7]?.pressed) this.mouseDownLeft = true;
  }

  public requestLock(): void {
    try {
      this.canvas.requestPointerLock?.();
    } catch {
      // Headless / iframe safe
    }
  }

  private bindInputs(): void {
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.isPlayingCb() || this.buyMenuOpen) return;
      if (e.button === 0) {
        if (!this.pointerLocked) this.requestLock();
        this.mouseDownLeft = true;
        this.dragLooking = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.onSingleFire?.();
      } else if (e.button === 2) {
        this.mouseDownRight = true;
        this.onAltFire?.();
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.mouseDownLeft = false;
        this.dragLooking = false;
      } else if (e.button === 2) {
        this.mouseDownRight = false;
      }
    });

    window.addEventListener('contextmenu', (e) => {
      if (this.isPlayingCb()) e.preventDefault();
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isPlayingCb() || this.buyMenuOpen) return;
      let dx = 0;
      let dy = 0;
      if (this.pointerLocked) {
        dx = e.movementX;
        dy = e.movementY;
      } else if (this.dragLooking) {
        dx = e.clientX - this.lastMouseX;
        dy = e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      } else {
        return;
      }
      dx = Math.max(-120, Math.min(120, dx));
      dy = Math.max(-120, Math.min(120, dy));
      this.pendingLookX = Math.max(-160, Math.min(160, this.pendingLookX + dx));
      this.pendingLookY = Math.max(-160, Math.min(160, this.pendingLookY + dy));
      const sens = 0.0022 * this.settings.sensitivity;
      this.yaw -= dx * sens;
      this.pitch = Math.max(-Math.PI * 0.46, Math.min(Math.PI * 0.46, this.pitch - dy * sens));
    });

    window.addEventListener('wheel', (e) => {
      if (!this.isPlayingCb() || this.buyMenuOpen) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      this.onWeaponSwitch?.(dir * 100);
    }, { passive: true });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.buyMenuOpen) {
          this.onToggleBuyMenu?.();
          return;
        }
        this.onTogglePause?.();
        return;
      }
      if (!this.isPlayingCb()) return;

      if (e.code === 'KeyB' && !e.repeat) {
        this.onToggleBuyMenu?.();
        return;
      }
      if (this.buyMenuOpen) return;

      if (e.code === 'Tab') {
        e.preventDefault();
        this.onScoreboard?.(true);
        return;
      }
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault();
      }
      this.keys.add(e.code);

      if (e.code === 'Enter' && !e.repeat) {
        this.onSkipBuyPhase?.();
        return;
      }

      if (e.code === 'Digit1') this.onWeaponSwitch?.(1);
      else if (e.code === 'Digit2') this.onWeaponSwitch?.(2);
      else if (e.code === 'Digit3') this.onWeaponSwitch?.(3);
      else if (e.code === 'Digit4') {
        if (!this.isNearChargeInteract?.()) this.onWeaponSwitch?.(4);
      } else if (e.code === 'Digit5') this.onWeaponSwitch?.(5);
      else if (e.code === 'KeyC' && !e.repeat) this.onWeaponSwitch?.(100);
      else if (e.code === 'KeyR') this.onReload?.();
      else if ((e.code === 'KeyY' || e.code === 'KeyI') && !e.repeat) this.onInspectWeapon?.();
      else if (e.code === 'KeyQ' && !e.repeat) this.onPower?.('dash');
      else if (e.code === 'KeyE' && !e.repeat) this.onPower?.('barrier');
      else if (e.code === 'KeyF' && !e.repeat) this.onPower?.('shockwave');
      else if (e.code === 'KeyX' && !e.repeat) this.onPower?.('ultimate');
      else if (e.code === 'AltLeft' && !e.repeat) {
        e.preventDefault();
        this.onPower?.('adrenaline');
      } else if (e.code === 'KeyG' && !e.repeat) {
        this.onPower?.('grenade');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Tab') {
        this.onScoreboard?.(false);
      }
    });
  }
}
