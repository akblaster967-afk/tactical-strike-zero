import {
  AABB,
  ControlPoint,
  CrosshairSettings,
  Difficulty,
  GameMode,
  GameScreen,
  GameSettings,
  MapId,
  MinimapEntity,
  OperativeDef,
  OperativeId,
  OperativeRole,
  PlayerProfile,
  RoundPhase,
  ScoreRow,
  SquadRole,
  Team,
  WeaponCategory,
  WeaponId,
  WeaponSkinId,
} from './types';
import { DEFAULT_CROSSHAIR, RANK_TIERS, getRankForRp } from './platform';
import { WEAPON_LIST, WEAPON_SKINS } from './weapons';
import { OPERATIVE_LIST, getOperative } from './operatives';

export interface BuyMenuState {
  credits: number;
  round: number;
  roundPhase: RoundPhase;
  playerRole: SquadRole;
  operative: OperativeDef;
  canBuy: boolean;
  ownedWeapons: Set<WeaponId>;
  equippedWeapon: WeaponId;
  activeSkin: WeaponSkinId;
  armor: number;
  armorTier: 'none' | 'light' | 'heavy';
  dashCharges: number;
  maxDashCharges: number;
  barrierCharges: number;
  maxBarrierCharges: number;
  shockwaveCharges: number;
  maxShockwaveCharges: number;
  grenades: number;
}

export class UIManager {
  private canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  private hud = document.getElementById('hud') as HTMLElement;
  private menuTitle = document.getElementById('menu-title') as HTMLElement;
  private menuProfile = document.getElementById('menu-profile') as HTMLElement;
  private menuSelect = document.getElementById('menu-select') as HTMLElement;
  private menuPause = document.getElementById('menu-pause') as HTMLElement;
  private menuSettings = document.getElementById('menu-settings') as HTMLElement;
  private menuGameOver = document.getElementById('menu-gameover') as HTMLElement;
  private scoreboard = document.getElementById('scoreboard-overlay') as HTMLElement;
  private buyMenuOverlay = document.getElementById('buy-menu-overlay') as HTMLElement;

  private titleOpName = document.getElementById('title-op-name') as HTMLElement;
  private titleRankPill = document.getElementById('title-rank-pill') as HTMLElement;
  private profRankCard = document.getElementById('prof-rank-card') as HTMLElement;
  private profTierName = document.getElementById('prof-tier-name') as HTMLElement;
  private profRpFill = document.getElementById('prof-rp-fill') as HTMLElement;
  private profNextTier = document.getElementById('prof-next-tier') as HTMLElement;
  private profRpText = document.getElementById('prof-rp-text') as HTMLElement;
  private profWl = document.getElementById('prof-wl') as HTMLElement;
  private profKd = document.getElementById('prof-kd') as HTMLElement;
  private profKills = document.getElementById('prof-kills') as HTMLElement;
  private profHistoryBody = document.getElementById('prof-history-body') as HTMLElement;

  private opRosterGrid = document.getElementById('op-roster-grid') as HTMLElement;
  private opDossier = document.getElementById('op-dossier') as HTMLElement;
  private opDosRole = document.getElementById('op-dos-role') as HTMLElement;
  private opDosName = document.getElementById('op-dos-name') as HTMLElement;
  private opDosCallout = document.getElementById('op-dos-callout') as HTMLElement;
  private opDosAbilities = document.getElementById('op-dos-abilities') as HTMLElement;

  private dmgVignette = document.getElementById('damage-vignette') as HTMLElement;
  private auraVignette = document.getElementById('aura-vignette') as HTMLElement;
  private adrVignette = document.getElementById('adrenaline-vignette') as HTMLElement;
  private ultVignette = document.getElementById('ult-vignette') as HTMLElement;
  private flashVignette = document.getElementById('flash-vignette') as HTMLElement;
  private sniperScope = document.getElementById('sniper-scope') as HTMLElement;
  private crosshair = document.getElementById('crosshair') as HTMLElement;
  private chTop = document.getElementById('ch-top') as HTMLElement;
  private chBottom = document.getElementById('ch-bottom') as HTMLElement;
  private chLeft = document.getElementById('ch-left') as HTMLElement;
  private chRight = document.getElementById('ch-right') as HTMLElement;
  private chDot = document.getElementById('ch-dot') as HTMLElement;
  private crosshairBaseGap = 5;
  private crosshairLineSize = 9;
  private hitmarker = document.getElementById('hitmarker') as HTMLElement;
  private dmgIndicator = document.getElementById('dmg-indicator') as HTMLElement;
  private statusBanner = document.getElementById('status-banner') as HTMLElement;
  private lockHint = document.getElementById('lock-hint') as HTMLElement;

  private modeLabel = document.getElementById('hud-mode-label') as HTMLElement;
  private minimapCanvas = document.getElementById('minimap-canvas') as HTMLCanvasElement;
  private minimapCtx: CanvasRenderingContext2D | null;
  private minimapRole = document.getElementById('minimap-role') as HTMLElement;

  private pipsAlpha = document.getElementById('pips-alpha') as HTMLElement;
  private pipsHostile = document.getElementById('pips-hostile') as HTMLElement;
  private scoreAlpha = document.getElementById('score-alpha') as HTMLElement;
  private scoreHostile = document.getElementById('score-hostile') as HTMLElement;
  private matchTimer = document.getElementById('match-timer') as HTMLElement;
  private roundPhaseTag = document.getElementById('round-phase-tag') as HTMLElement;
  private cpContainer = document.getElementById('cp-container') as HTMLElement;
  private killFeed = document.getElementById('kill-feed') as HTMLElement;

  private chargePrompt = document.getElementById('charge-prompt') as HTMLElement;
  private chargeProgressWrap = document.getElementById('charge-progress-wrap') as HTMLElement;
  private chargeProgressLabel = document.getElementById('charge-progress-label') as HTMLElement;
  private chargeProgressFill = document.getElementById('charge-progress-fill') as HTMLElement;

  private hudCredits = document.getElementById('hud-credits') as HTMLElement;
  private hudBuyTag = document.getElementById('hud-buy-tag') as HTMLElement;
  private btnHudBuy = document.getElementById('btn-hud-buy') as HTMLElement;

  private barHp = document.getElementById('bar-hp') as HTMLElement;
  private numHp = document.getElementById('num-hp') as HTMLElement;
  private barArmor = document.getElementById('bar-armor') as HTMLElement;
  private numArmor = document.getElementById('num-armor') as HTMLElement;
  private barAdr = document.getElementById('bar-adrenaline') as HTMLElement;
  private numAdr = document.getElementById('num-adrenaline') as HTMLElement;

  private slotDash = document.getElementById('slot-dash') as HTMLElement;
  private nameDash = document.getElementById('name-dash') as HTMLElement;
  private cdDash = document.getElementById('cd-dash') as HTMLElement;
  private fillDash = document.getElementById('cd-fill-dash') as HTMLElement;
  private pipsDash = document.getElementById('pips-dash') as HTMLElement;

  private slotBarrier = document.getElementById('slot-barrier') as HTMLElement;
  private nameBarrier = document.getElementById('name-barrier') as HTMLElement;
  private cdBarrier = document.getElementById('cd-barrier') as HTMLElement;
  private fillBarrier = document.getElementById('cd-fill-barrier') as HTMLElement;
  private pipsBarrier = document.getElementById('pips-barrier') as HTMLElement;

  private slotShockwave = document.getElementById('slot-shockwave') as HTMLElement;
  private nameShockwave = document.getElementById('name-shockwave') as HTMLElement;
  private cdShockwave = document.getElementById('cd-shockwave') as HTMLElement;
  private fillShockwave = document.getElementById('cd-fill-shockwave') as HTMLElement;
  private pipsShockwave = document.getElementById('pips-shockwave') as HTMLElement;

  private slotUltimate = document.getElementById('slot-ultimate') as HTMLElement;
  private nameUltimate = document.getElementById('name-ultimate') as HTMLElement;
  private cdUltimate = document.getElementById('cd-ultimate') as HTMLElement;
  private fillUltimate = document.getElementById('cd-fill-ultimate') as HTMLElement;
  private pipsUltimate = document.getElementById('pips-ultimate') as HTMLElement;

  private slotGrenade = document.getElementById('slot-grenade') as HTMLElement;
  private cdGrenade = document.getElementById('cd-grenade') as HTMLElement;

  private weaponName = document.getElementById('weapon-name') as HTMLElement;
  private ammoMag = document.getElementById('ammo-mag') as HTMLElement;
  private ammoRes = document.getElementById('ammo-res') as HTMLElement;
  private weaponSlots = Array.from(document.querySelectorAll('.w-slot')) as HTMLElement[];

  private buyPhaseKicker = document.getElementById('buy-phase-kicker') as HTMLElement;
  private buyCreditsDisplay = document.getElementById('buy-credits-display') as HTMLElement;
  private buySidearmsList = document.getElementById('buy-sidearms-list') as HTMLElement;
  private buySmgsList = document.getElementById('buy-smgs-list') as HTMLElement;
  private buyShotgunsList = document.getElementById('buy-shotguns-list') as HTMLElement;
  private buyRiflesList = document.getElementById('buy-rifles-list') as HTMLElement;
  private buyHeavyList = document.getElementById('buy-heavy-list') as HTMLElement;
  private buyArmorList = document.getElementById('buy-armor-list') as HTMLElement;
  private buyAbilitiesList = document.getElementById('buy-abilities-list') as HTMLElement;
  private buySkinsList = document.getElementById('buy-skins-list') as HTMLElement;
  private btnSkipBuy = document.getElementById('btn-skip-buy') as HTMLElement;

  private selMap = document.getElementById('sel-map') as HTMLSelectElement;
  private selMode = document.getElementById('sel-mode') as HTMLSelectElement;
  private selDiff = document.getElementById('sel-diff') as HTMLSelectElement;

  private setSens = document.getElementById('set-sens') as HTMLInputElement;
  private setFov = document.getElementById('set-fov') as HTMLInputElement;
  private setMaster = document.getElementById('set-vol-master') as HTMLInputElement;
  private setMusic = document.getElementById('set-vol-music') as HTMLInputElement;
  private setSfx = document.getElementById('set-vol-sfx') as HTMLInputElement;
  private setQuality = document.getElementById('set-quality') as HTMLSelectElement;
  private setChColor = document.getElementById('set-ch-color') as HTMLSelectElement;
  private setChSize = document.getElementById('set-ch-size') as HTMLInputElement;
  private setChGap = document.getElementById('set-ch-gap') as HTMLInputElement;
  private setChDot = document.getElementById('set-ch-dot') as HTMLInputElement;
  private setHudScale = document.getElementById('set-hud-scale') as HTMLInputElement;
  private setHudMinimap = document.getElementById('set-hud-minimap') as HTMLInputElement;
  private setHudKillFeed = document.getElementById('set-hud-killfeed') as HTMLInputElement;
  private setHudAbilities = document.getElementById('set-hud-abilities') as HTMLInputElement;
  private setHudHints = document.getElementById('set-hud-hints') as HTMLInputElement;
  private currentSkin: WeaponSkinId = 'factory';
  private selectedOperativeId: OperativeId = 'stryker';
  private flashTimer = 0;

  private sbBody = document.getElementById('sb-body') as HTMLElement;
  private goKicker = document.getElementById('go-kicker') as HTMLElement;
  private goTitle = document.getElementById('go-title') as HTMLElement;
  private goSummary = document.getElementById('go-summary') as HTMLElement;

  private bannerTimer = 0;
  private hitmarkerTimer = 0;
  private dmgIndTimer = 0;
  private settingsReturnTo: 'title' | 'paused' = 'title';

  public onDeploy?: (map: MapId, mode: GameMode, diff: Difficulty) => void;
  public onOpenSelect?: () => void;
  public onSelectOperative?: (id: OperativeId) => void;
  public onLockInOperative?: (id: OperativeId, map: MapId, mode: GameMode, diff: Difficulty) => void;
  public onResume?: () => void;
  public onRestart?: () => void;
  public onQuitTitle?: () => void;
  public onSaveSettings?: (settings: GameSettings) => void;
  public onTogglePause?: () => void;
  public onToggleScoreboard?: () => void;
  public onToggleBuyMenu?: () => void;
  public onSkipBuyPhase?: () => void;
  public onBuyItem?: (itemId: string) => void;
  public onSelectSkin?: (skin: WeaponSkinId) => void;
  public onUiClick?: () => void;

  constructor(settings: GameSettings) {
    this.minimapCtx = this.minimapCanvas?.getContext('2d') ?? null;
    this.applySettingsInputs(settings);
    this.applyCrosshairSettings(settings.crosshair || DEFAULT_CROSSHAIR);
    this.applyHudSettings();
    this.bindButtons();
    this.renderOperativeSelect('stryker');
  }

  private bindButtons(): void {
    document.getElementById('btn-reset-hud')?.addEventListener('click', () => {
      if (this.setHudScale) this.setHudScale.value = '100';
      if (this.setHudMinimap) this.setHudMinimap.checked = true;
      if (this.setHudKillFeed) this.setHudKillFeed.checked = true;
      if (this.setHudAbilities) this.setHudAbilities.checked = true;
      if (this.setHudHints) this.setHudHints.checked = true;
      this.applyHudSettings();
    });

    [this.setHudScale, this.setHudMinimap, this.setHudKillFeed, this.setHudAbilities, this.setHudHints].forEach((input) => {
      input?.addEventListener('input', () => this.applyHudSettings());
      input?.addEventListener('change', () => this.applyHudSettings());
    });
    document.getElementById('btn-deploy')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.onDeploy?.(
        this.selMap.value as MapId,
        this.selMode.value as GameMode,
        this.selDiff.value as Difficulty,
      );
    });

    document.getElementById('btn-open-select')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.onOpenSelect?.();
    });

    const openProfile = () => {
      this.onUiClick?.();
      this.menuTitle.classList.remove('visible');
      this.menuProfile?.classList.add('visible');
    };
    document.getElementById('btn-open-profile')?.addEventListener('click', openProfile);
    document.getElementById('title-rank-pill')?.addEventListener('click', openProfile);
    document.getElementById('btn-close-profile')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.menuProfile?.classList.remove('visible');
      this.menuTitle.classList.add('visible');
    });

    document.getElementById('btn-select-back')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.setScreen('title');
    });

    const doLockIn = () => {
      this.onUiClick?.();
      this.onLockInOperative?.(
        this.selectedOperativeId,
        this.selMap.value as MapId,
        this.selMode.value as GameMode,
        this.selDiff.value as Difficulty,
      );
    };
    document.getElementById('btn-lock-in')?.addEventListener('click', doLockIn);
    document.getElementById('btn-lock-in-2')?.addEventListener('click', doLockIn);

    document.getElementById('btn-open-settings')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.settingsReturnTo = 'title';
      this.menuTitle.classList.remove('visible');
      this.menuSettings.classList.add('visible');
    });

    document.getElementById('btn-pause-settings')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.settingsReturnTo = 'paused';
      this.menuPause.classList.remove('visible');
      this.menuSettings.classList.add('visible');
    });

    document.getElementById('btn-close-settings')?.addEventListener('click', () => {
      this.onUiClick?.();
      const ch: CrosshairSettings = {
        color: this.setChColor?.value || DEFAULT_CROSSHAIR.color,
        size: parseInt(this.setChSize?.value || String(DEFAULT_CROSSHAIR.size), 10),
        gap: parseInt(this.setChGap?.value || String(DEFAULT_CROSSHAIR.gap), 10),
        dot: this.setChDot ? this.setChDot.checked : DEFAULT_CROSSHAIR.dot,
      };
      this.applyCrosshairSettings(ch);
      this.onSaveSettings?.({
        sensitivity: parseFloat(this.setSens.value),
        fov: parseFloat(this.setFov.value),
        masterVolume: parseFloat(this.setMaster.value),
        musicVolume: parseFloat(this.setMusic.value),
        sfxVolume: parseFloat(this.setSfx.value),
        graphicsQuality: (this.setQuality?.value as GameSettings['graphicsQuality']) || 'high',
        weaponSkin: this.currentSkin,
        crosshair: ch,
      });
      this.menuSettings.classList.remove('visible');
      if (this.settingsReturnTo === 'title') this.menuTitle.classList.add('visible');
      else this.menuPause.classList.add('visible');
    });

    document.getElementById('btn-resume')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.onResume?.();
    });

    document.getElementById('btn-restart')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.onRestart?.();
    });

    document.getElementById('btn-quit-title')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.onQuitTitle?.();
    });

    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.onRestart?.();
    });

    document.getElementById('btn-go-menu')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.onQuitTitle?.();
    });

    document.getElementById('btn-hud-pause')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.onTogglePause?.();
    });

    document.getElementById('btn-hud-scoreboard')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.onToggleScoreboard?.();
    });

    document.getElementById('btn-hud-buy')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.onToggleBuyMenu?.();
    });

    document.getElementById('btn-close-buy')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.onToggleBuyMenu?.();
    });

    document.getElementById('btn-skip-buy')?.addEventListener('click', () => {
      this.onUiClick?.();
      this.onSkipBuyPhase?.();
    });
  }

  public applySettingsInputs(s: GameSettings): void {
    this.setSens.value = String(s.sensitivity);
    this.setFov.value = String(s.fov);
    this.setMaster.value = String(s.masterVolume);
    this.setMusic.value = String(s.musicVolume);
    this.setSfx.value = String(s.sfxVolume);
    if (this.setQuality) this.setQuality.value = s.graphicsQuality || 'high';
    const ch = s.crosshair || DEFAULT_CROSSHAIR;
    if (this.setChColor) this.setChColor.value = ch.color;
    if (this.setChSize) this.setChSize.value = String(ch.size);
    if (this.setChGap) this.setChGap.value = String(ch.gap);
    if (this.setChDot) this.setChDot.checked = ch.dot;
  }

  public applyCrosshairSettings(ch: CrosshairSettings): void {
    this.crosshairLineSize = Math.max(4, Math.min(18, ch.size));
    this.crosshairBaseGap = Math.max(2, Math.min(14, ch.gap));
    const lines = [this.chTop, this.chBottom, this.chLeft, this.chRight];
    for (const el of lines) {
      if (el) el.style.background = ch.color;
    }
    if (this.chTop) this.chTop.style.height = `${this.crosshairLineSize}px`;
    if (this.chBottom) this.chBottom.style.height = `${this.crosshairLineSize}px`;
    if (this.chLeft) this.chLeft.style.width = `${this.crosshairLineSize}px`;
    if (this.chRight) this.chRight.style.width = `${this.crosshairLineSize}px`;
    if (this.chDot) {
      this.chDot.style.background = ch.color;
      this.chDot.style.display = ch.dot ? 'block' : 'none';
    }
  }

  private applyHudSettings(): void {
    const scale = Math.max(75, Math.min(125, Number(this.setHudScale?.value || 100))) / 100;
    this.hud.style.zoom = String(scale);
    const setVisible = (selector: string, visible: boolean) => {
      const el = this.hud.querySelector(selector) as HTMLElement | null;
      if (el) el.style.display = visible ? '' : 'none';
    };
    setVisible('.minimap-frame', this.setHudMinimap?.checked ?? true);
    setVisible('#kill-feed', this.setHudKillFeed?.checked ?? true);
    setVisible('.hud-bottom-center', this.setHudAbilities?.checked ?? true);
    setVisible('.hud-top-btns', this.setHudHints?.checked ?? true);
  }

  public renderProfile(profile: PlayerProfile): void {
    const tier = getRankForRp(profile.rp);
    const tierIdx = RANK_TIERS.findIndex((t) => t.name === tier.name);
    const nextTier = tierIdx >= 0 && tierIdx < RANK_TIERS.length - 1 ? RANK_TIERS[tierIdx + 1] : null;

    if (this.titleRankPill) {
      this.titleRankPill.textContent = `${tier.name.toUpperCase()} · ${profile.rp} RP`;
      this.titleRankPill.style.setProperty('--rank-color', tier.color);
    }
    if (this.profRankCard) {
      this.profRankCard.style.setProperty('--rank-color', tier.color);
    }
    if (this.profTierName) this.profTierName.textContent = tier.name.toUpperCase();
    if (this.profRpText) this.profRpText.textContent = `${profile.rp} RP`;

    if (nextTier) {
      const span = Math.max(1, nextTier.minRp - tier.minRp);
      const pct = Math.max(4, Math.min(100, ((profile.rp - tier.minRp) / span) * 100));
      if (this.profRpFill) this.profRpFill.style.width = `${pct.toFixed(0)}%`;
      if (this.profNextTier) {
        this.profNextTier.textContent = `${profile.rp} / ${nextTier.minRp} RP to ${nextTier.name}`;
      }
    } else {
      if (this.profRpFill) this.profRpFill.style.width = '100%';
      if (this.profNextTier) this.profNextTier.textContent = 'HIGHEST COMPETITIVE TIER ACHIEVED';
    }

    if (this.profWl) this.profWl.textContent = `${profile.wins}–${profile.losses}`;
    const kd = profile.deaths > 0 ? (profile.kills / profile.deaths).toFixed(2) : profile.kills.toFixed(2);
    if (this.profKd) this.profKd.textContent = kd;
    if (this.profKills) this.profKills.textContent = String(profile.kills);

    if (this.profHistoryBody) {
      if (!profile.history || profile.history.length === 0) {
        this.profHistoryBody.innerHTML =
          '<tr><td colspan="7" style="text-align:center;color:#9aa69e">No matches recorded yet. Complete a match to log your history.</td></tr>';
      } else {
        this.profHistoryBody.innerHTML = profile.history
          .slice(0, 10)
          .map((h) => {
            const resColor = h.victory ? '#6ce08e' : '#f0645a';
            const rpStr = h.rpDelta > 0 ? `+${h.rpDelta}` : h.rpDelta < 0 ? `${h.rpDelta}` : '—';
            return `<tr>
              <td style="color:${resColor};font-weight:700">${h.victory ? 'WIN' : 'LOSS'}</td>
              <td>${h.mode.toUpperCase()}</td>
              <td>${h.map}</td>
              <td>${h.operative}</td>
              <td>${h.scoreText}</td>
              <td>${h.kills}/${h.deaths}</td>
              <td style="color:${h.rpDelta > 0 ? '#6ce08e' : h.rpDelta < 0 ? '#f0645a' : '#9aa69e'}">${rpStr}</td>
            </tr>`;
          })
          .join('');
      }
    }
  }

  public setScreen(screen: GameScreen): void {
    this.menuTitle.classList.toggle('visible', screen === 'title');
    this.menuProfile?.classList.remove('visible');
    this.menuSelect.classList.toggle('visible', screen === 'select');
    this.menuPause.classList.toggle('visible', screen === 'paused');
    this.menuGameOver.classList.toggle('visible', screen === 'gameover');
    this.menuSettings.classList.remove('visible');
    this.hud.classList.toggle('visible', screen === 'playing' || screen === 'paused');
    if (screen !== 'playing') {
      this.scoreboard.classList.remove('visible');
      this.buyMenuOverlay.classList.remove('visible');
      this.sniperScope.classList.remove('active');
      this.ultVignette.classList.remove('active');
      this.canvas.classList.remove('adrenaline-active');
    }
  }

  public renderOperativeSelect(activeId: OperativeId): void {
    this.selectedOperativeId = activeId;
    const op = getOperative(activeId);
    if (this.titleOpName) this.titleOpName.textContent = op.name;

    const roles: { key: OperativeRole; label: string }[] = [
      { key: 'duelist', label: 'DUELIST · AGGRESSIVE ENTRY' },
      { key: 'sentinel', label: 'SENTINEL · DEFENSE & AREA CONTROL' },
      { key: 'controller', label: 'CONTROLLER · SMOKE & VISION CONTROL' },
      { key: 'initiator', label: 'INITIATOR · INTEL & TEAM ENTRY' },
    ];

    this.opRosterGrid.innerHTML = roles
      .map((r) => {
        const cards = OPERATIVE_LIST.filter((o) => o.role === r.key)
          .map(
            (o) => `<button class="op-card ${o.id === activeId ? 'selected' : ''}" data-op="${o.id}" style="--op-accent:${o.accentCss}">
              <span class="op-card-name">${o.name}</span>
              <span class="op-card-title">${o.title}</span>
            </button>`,
          )
          .join('');
        return `<div class="op-role-section">
          <div class="op-role-header">${r.label}</div>
          <div class="op-grid-row">${cards}</div>
        </div>`;
      })
      .join('');

    this.opRosterGrid.querySelectorAll<HTMLButtonElement>('[data-op]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-op') as OperativeId | null;
        if (id) {
          this.onUiClick?.();
          this.renderOperativeSelect(id);
          this.onSelectOperative?.(id);
        }
      });
    });

    // Update Dossier Panel
    this.opDossier.style.setProperty('--op-accent', op.accentCss);
    this.opDosRole.textContent = `${op.role.toUpperCase()} · ${op.title.toUpperCase()}`;
    this.opDosName.textContent = op.name;
    this.opDosCallout.textContent = `"${op.callout}"`;

    const abEntries: { key: string; name: string; desc: string; meta: string }[] = [
      { key: 'Q', name: op.abilities.q.name, desc: op.abilities.q.desc, meta: `${op.abilities.q.cost} CR · MAX ${op.abilities.q.maxCharges}` },
      { key: 'E', name: op.abilities.e.name, desc: op.abilities.e.desc, meta: `${op.abilities.e.cost} CR · MAX ${op.abilities.e.maxCharges}` },
      { key: 'F', name: op.abilities.f.name, desc: op.abilities.f.desc, meta: `${op.abilities.f.cost} CR · MAX ${op.abilities.f.maxCharges}` },
      { key: 'X', name: op.abilities.x.name, desc: op.abilities.x.desc, meta: 'ULTIMATE · 6 PTS' },
    ];
    this.opDosAbilities.innerHTML = abEntries
      .map(
        (ab) => `<div class="op-ab-card">
          <div class="op-ab-head">
            <span class="op-ab-name"><span class="ability-key" style="margin-right:6px">${ab.key}</span>${ab.name}</span>
            <span class="buy-item-cost">${ab.meta}</span>
          </div>
          <div class="op-ab-desc">${ab.desc}</div>
        </div>`,
      )
      .join('');
  }

  public applyOperativeToHud(op: OperativeDef): void {
    if (this.titleOpName) this.titleOpName.textContent = op.name;
    if (this.nameDash) this.nameDash.textContent = op.abilities.q.name;
    if (this.nameBarrier) this.nameBarrier.textContent = op.abilities.e.name;
    if (this.nameShockwave) this.nameShockwave.textContent = op.abilities.f.name;
    if (this.nameUltimate) this.nameUltimate.textContent = op.abilities.x.name;
  }

  public triggerFlashVignette(duration = 0.35): void {
    this.flashTimer = Math.max(this.flashTimer, duration);
  }

  public setMatchHeader(mode: GameMode, mapName: string, _wave: number, opName?: string): void {
    const modeNames: Record<GameMode, string> = {
      competitive: '5V5 COMPETITIVE',
      unrated: 'UNRATED 5V5',
      tdm: 'TEAM DEATHMATCH',
      deathmatch: 'DEATHMATCH FFA',
      practice: 'PRACTICE RANGE',
    };
    const shortMap = mapName.split('·')[0].trim().toUpperCase();
    const opTag = opName ? ` · <span style="color:#7ef8ff">${opName}</span>` : '';
    this.modeLabel.innerHTML = `<strong>${modeNames[mode]}</strong> · ${shortMap}${opTag}`;
  }

  public showBanner(text: string, duration = 2.2): void {
    this.statusBanner.textContent = text;
    this.statusBanner.classList.add('show');
    this.bannerTimer = duration;
  }

  public triggerHitmarker(critical = false): void {
    this.hitmarker.classList.toggle('crit', critical);
    this.hitmarker.style.opacity = '1';
    this.hitmarkerTimer = critical ? 0.2 : 0.13;
  }

  public triggerDamageIndicator(angleRad: number): void {
    const deg = (angleRad * 180) / Math.PI;
    this.dmgIndicator.style.transform = `translate(-50%, -50%) rotate(${deg.toFixed(1)}deg)`;
    this.dmgIndicator.style.opacity = '1';
    this.dmgIndTimer = 0.75;
  }

  public addKillFeed(killer: string, victim: string, killerTeam: Team, weaponLabel = 'VX-47', headshot = false): void {
    const el = document.createElement('div');
    el.className = `kill-entry ${killerTeam === 'hostile' ? 'hostile' : ''}`;
    const victimTeam: Team = killerTeam === 'alpha' ? 'hostile' : 'alpha';
    const hsSvg = headshot
      ? `<span class="kf-hs" title="Headshot"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></span>`
      : '';
    el.innerHTML = `
      <span class="${killerTeam === 'alpha' ? 'kf-alpha' : 'kf-hostile'}">${killer}</span>
      <span class="kf-weapon">${weaponLabel}</span>
      ${hsSvg}
      <span class="${victimTeam === 'alpha' ? 'kf-alpha' : 'kf-hostile'}">${victim}</span>
    `;
    this.killFeed.prepend(el);
    while (this.killFeed.children.length > 5) {
      this.killFeed.removeChild(this.killFeed.lastChild!);
    }
    setTimeout(() => el.remove(), 5200);
  }

  public showBuyMenu(visible: boolean, state?: BuyMenuState): void {
    this.buyMenuOverlay.classList.toggle('visible', visible);
    if (visible && state) {
      this.renderBuyMenu(state);
    }
  }

  public renderBuyMenu(state: BuyMenuState): void {
    this.currentSkin = state.activeSkin;
    this.buyPhaseKicker.textContent = `${state.roundPhase === 'buy' ? 'BUY PHASE' : 'ARMORY'} · ROUND ${state.round} · ${state.playerRole.toUpperCase()}`;
    this.buyCreditsDisplay.textContent = `CR ${state.credits.toLocaleString()}`;
    this.btnSkipBuy.style.display = state.roundPhase === 'buy' ? 'inline-block' : 'none';

    const renderWeaponGroup = (ids: WeaponId[]): string =>
      ids
        .map((id) => {
          const w = WEAPON_LIST.find((x) => x.id === id);
          if (!w) return '';
          const owned = state.ownedWeapons.has(w.id);
          const equipped = state.equippedWeapon === w.id;
          const canAfford = state.credits >= w.cost;
          const disabled = !state.canBuy || (!owned && !canAfford);
          const statusText = equipped ? 'EQUIPPED' : owned ? 'OWNED' : w.cost === 0 ? 'FREE' : `${w.cost} CR`;
          const penTag = w.penetrationPower >= 3 ? ' · HI-PEN' : w.penetrationPower === 2 ? ' · MED-PEN' : '';
          const meta =
            w.category === 'melee'
              ? `SLASH ${w.damage} / STAB ${w.altDamage ?? 115} · +14% SPD`
              : `DMG ${w.damage}${w.pellets > 1 ? 'x' + w.pellets : ''} · HS ${w.headshotMult}x · MAG ${w.magSize}${penTag}`;
          return `<button class="buy-item-btn ${owned ? 'owned' : ''}" data-buy="weapon:${w.id}" ${disabled && !owned ? 'disabled' : ''}>
            <span>
              <span class="buy-item-name">${w.name}</span>
              <span class="buy-item-meta">${meta}</span>
            </span>
            <span class="buy-item-cost">${statusText}</span>
          </button>`;
        })
        .join('');

    this.buySidearmsList.innerHTML = renderWeaponGroup(['knife', 'pistol', 'revolver']);
    this.buySmgsList.innerHTML = renderWeaponGroup(['smg', 'smg_suppressed']);
    this.buyShotgunsList.innerHTML = renderWeaponGroup(['shotgun', 'auto_shotgun']);
    this.buyRiflesList.innerHTML = renderWeaponGroup(['precision_rifle', 'rifle']);
    this.buyHeavyList.innerHTML = renderWeaponGroup(['marksman', 'sniper', 'lmg']);

    const lightOwned = state.armor >= 25;
    const heavyOwned = state.armor >= 50;
    this.buyArmorList.innerHTML = `
      <button class="buy-item-btn ${lightOwned && !heavyOwned ? 'owned' : ''}" data-buy="armor:light" ${!state.canBuy || lightOwned || state.credits < 400 ? 'disabled' : ''}>
        <span>
          <span class="buy-item-name">LIGHT RIG</span>
          <span class="buy-item-meta">+25 Tactical Armor Plating</span>
        </span>
        <span class="buy-item-cost">${lightOwned ? 'EQUIPPED' : '400 CR'}</span>
      </button>
      <button class="buy-item-btn ${heavyOwned ? 'owned' : ''}" data-buy="armor:heavy" ${!state.canBuy || heavyOwned || state.credits < 1000 ? 'disabled' : ''}>
        <span>
          <span class="buy-item-name">HEAVY RIG</span>
          <span class="buy-item-meta">+50 Full Composite Armor</span>
        </span>
        <span class="buy-item-cost">${heavyOwned ? 'EQUIPPED' : '1000 CR'}</span>
      </button>
    `;

    const dashFull = state.dashCharges >= state.maxDashCharges;
    const barrierFull = state.barrierCharges >= state.maxBarrierCharges;
    const shockFull = state.shockwaveCharges >= state.maxShockwaveCharges;
    const fragFull = state.grenades >= 2;

    const qAb = state.operative.abilities.q;
    const eAb = state.operative.abilities.e;
    const fAb = state.operative.abilities.f;
    this.buyAbilitiesList.innerHTML = `
      <button class="buy-item-btn ${dashFull ? 'owned' : ''}" data-buy="ability:dash" ${!state.canBuy || dashFull || state.credits < qAb.cost ? 'disabled' : ''}>
        <span>
          <span class="buy-item-name">[Q] ${qAb.name}</span>
          <span class="buy-item-meta">Charges: ${state.dashCharges} / ${state.maxDashCharges}</span>
        </span>
        <span class="buy-item-cost">${dashFull ? 'MAX' : `${qAb.cost} CR`}</span>
      </button>
      <button class="buy-item-btn ${barrierFull ? 'owned' : ''}" data-buy="ability:barrier" ${!state.canBuy || barrierFull || state.credits < eAb.cost ? 'disabled' : ''}>
        <span>
          <span class="buy-item-name">[E] ${eAb.name}</span>
          <span class="buy-item-meta">Charges: ${state.barrierCharges} / ${state.maxBarrierCharges}</span>
        </span>
        <span class="buy-item-cost">${barrierFull ? 'MAX' : `${eAb.cost} CR`}</span>
      </button>
      <button class="buy-item-btn ${shockFull ? 'owned' : ''}" data-buy="ability:shockwave" ${!state.canBuy || shockFull || state.credits < fAb.cost ? 'disabled' : ''}>
        <span>
          <span class="buy-item-name">[F] ${fAb.name}</span>
          <span class="buy-item-meta">Charges: ${state.shockwaveCharges} / ${state.maxShockwaveCharges}</span>
        </span>
        <span class="buy-item-cost">${shockFull ? 'MAX' : `${fAb.cost} CR`}</span>
      </button>
      <button class="buy-item-btn ${fragFull ? 'owned' : ''}" data-buy="ability:grenade" ${!state.canBuy || fragFull || state.credits < 200 ? 'disabled' : ''}>
        <span>
          <span class="buy-item-name">[G] FRAG GRENADE</span>
          <span class="buy-item-meta">Carried: ${state.grenades} / 2</span>
        </span>
        <span class="buy-item-cost">${fragFull ? 'MAX' : '200 CR'}</span>
      </button>
    `;

    this.buySkinsList.innerHTML = WEAPON_SKINS.map(
      (s) => `<button class="skin-btn ${state.activeSkin === s.id ? 'active' : ''}" data-skin="${s.id}">
        <span class="skin-swatch" style="background:${s.swatch}"></span>
        <span>${s.name}</span>
      </button>`,
    ).join('');

    this.buyMenuOverlay.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-buy');
        if (id) this.onBuyItem?.(id);
      });
    });

    this.buyMenuOverlay.querySelectorAll<HTMLButtonElement>('[data-skin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const skin = btn.getAttribute('data-skin') as WeaponSkinId | null;
        if (skin) this.onSelectSkin?.(skin);
      });
    });
  }

  public showScoreboard(visible: boolean, rows?: ScoreRow[]): void {
    this.scoreboard.classList.toggle('visible', visible);
    if (visible && rows) {
      this.sbBody.innerHTML = rows
        .map(
          (r) => `<tr class="${r.isPlayer ? 'is-player' : ''}">
            <td>${r.name}</td>
            <td style="color:${r.team === 'alpha' ? '#5cc8ff' : '#f0645a'}">${r.team.toUpperCase()}</td>
            <td>${r.kills}</td>
            <td>${r.deaths}</td>
            <td>${r.alive ? 'ACTIVE' : 'KIA'}</td>
          </tr>`,
        )
        .join('');
    }
  }

  public showGameOver(victory: boolean, summary: string): void {
    this.goKicker.textContent = victory ? 'MISSION ACCOMPLISHED' : 'OPERATION FAILED';
    this.goTitle.textContent = victory ? 'VICTORY' : 'DEFEAT';
    this.goTitle.style.color = victory ? '#6ce08e' : '#f0645a';
    this.goSummary.textContent = summary;
    this.setScreen('gameover');
  }

  public renderMinimap(
    colliders: AABB[],
    sites: ControlPoint[],
    entities: MinimapEntity[],
    arenaHalf: number,
    armedSiteId: string | null,
    time: number,
  ): void {
    const ctx = this.minimapCtx;
    if (!ctx) return;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const pad = 6;
    const scale = (w - pad * 2) / (arenaHalf * 2);
    const toX = (wx: number) => pad + (wx + arenaHalf) * scale;
    const toY = (wz: number) => pad + (wz + arenaHalf) * scale;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0c1110';
    ctx.fillRect(0, 0, w, h);

    // Subtle radar grid
    ctx.strokeStyle = 'rgba(130, 165, 155, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const p = (w / 4) * i;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
    }

    // Compound walls & cover blocks (exclude low floor slabs)
    ctx.fillStyle = 'rgba(150, 168, 162, 0.34)';
    ctx.strokeStyle = 'rgba(204, 218, 212, 0.48)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (b.disabled || b.isFloor || b.maxY - b.minY < 0.7) continue;
      const x0 = toX(b.minX);
      const y0 = toY(b.minZ);
      const bw = Math.max(2, (b.maxX - b.minX) * scale);
      const bh = Math.max(2, (b.maxZ - b.minZ) * scale);
      ctx.fillRect(x0, y0, bw, bh);
    }

    // Site A & Site B zones
    for (const s of sites) {
      const sx = toX(s.position.x);
      const sy = toY(s.position.z);
      const sr = Math.max(8, s.radius * scale);
      const isArmed = armedSiteId === s.id;

      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fillStyle = isArmed
        ? `rgba(255, 76, 62, ${0.28 + 0.18 * Math.sin(time * 10)})`
        : 'rgba(232, 190, 90, 0.22)';
      ctx.fill();
      ctx.strokeStyle = isArmed ? '#ff5b4d' : '#e8be5a';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = isArmed ? '#ffd8d4' : '#f7de94';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.id, sx, sy);
    }

    // Teammates, spotted enemies, and Player facing cone
    for (const ent of entities) {
      const ex = toX(ent.x);
      const ey = toY(ent.z);
      if (ent.isPlayer) {
        // Facing FOV cone (yaw=0 looks toward -Z which is up on minimap)
        const dirX = -Math.sin(ent.yaw ?? 0);
        const dirY = -Math.cos(ent.yaw ?? 0);
        const angle = Math.atan2(dirY, dirX);
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.arc(ex, ey, 22, angle - 0.55, angle + 0.55);
        ctx.closePath();
        ctx.fillStyle = 'rgba(110, 238, 255, 0.24)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(ex, ey, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#7ef8ff';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (ent.team === 'alpha') {
        ctx.beginPath();
        ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#5cc8ff';
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(ex, ey, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ff5447';
        ctx.fill();
        ctx.strokeStyle = '#ffd2cc';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
  }

  public updateHud(
    dt: number,
    data: {
      hp: number;
      armor: number;
      maxArmor: number;
      credits: number;
      canBuy: boolean;
      adrenalineActive: boolean;
      adrenalineCd: number;
      dashCd: number;
      dashActive: boolean;
      dashCharges: number;
      maxDashCharges: number;
      barrierCd: number;
      barrierActive: boolean;
      barrierRemaining: number;
      barrierCharges: number;
      maxBarrierCharges: number;
      shockwaveCd: number;
      shockwaveCharges: number;
      maxShockwaveCharges: number;
      ultPoints: number;
      ultMax: number;
      ultActive: boolean;
      ultTimer: number;
      ultDuration: number;
      grenades: number;
      weaponName: string;
      weaponCategory: WeaponCategory;
      weaponSlot: number;
      ownedWeapons: Set<WeaponId>;
      mag: number;
      reserve: number;
      reloading: boolean;
      scoped: boolean;
      adsActive: boolean;
      pointerLocked: boolean;
      buyMenuOpen: boolean;
      damageFlash: number;
      auraFlash: number;
      alphaScore: number;
      hostileScore: number;
      alphaAlive: number;
      alphaTotal: number;
      hostileAlive: number;
      hostileTotal: number;
      round: number;
      roundPhase: RoundPhase;
      playerRole: SquadRole;
      timeRemaining: number;
      chargeArmed: boolean;
      chargeSiteId: string | null;
      chargePromptText: string | null;
      chargeProgress: number; // 0..1
      chargeProgressLabel: string | null;
      controlPoints: ControlPoint[];
      showControlPoints: boolean;
      crosshairSpread: number;
    },
  ): void {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.statusBanner.classList.remove('show');
    }
    if (this.hitmarkerTimer > 0) {
      this.hitmarkerTimer -= dt;
      if (this.hitmarkerTimer <= 0) this.hitmarker.style.opacity = '0';
    }
    if (this.dmgIndTimer > 0) {
      this.dmgIndTimer -= dt;
      this.dmgIndicator.style.opacity = String(Math.max(0, this.dmgIndTimer / 0.75));
    }

    const gap = Math.round(this.crosshairBaseGap + Math.min(26, data.crosshairSpread * 22));
    const sz = this.crosshairLineSize;
    this.chTop.style.transform = `translate(-50%, ${-gap - sz}px)`;
    this.chBottom.style.transform = `translate(-50%, ${gap}px)`;
    this.chLeft.style.transform = `translate(${-gap - sz}px, -50%)`;
    this.chRight.style.transform = `translate(${gap}px, -50%)`;

    // Credits & Buy cue
    this.hudCredits.textContent = `CR ${data.credits.toLocaleString()}`;
    this.hudBuyTag.style.display = data.canBuy ? 'inline-block' : 'none';
    this.btnHudBuy.classList.toggle('highlight', data.canBuy);

    // Vitals
    this.barHp.style.width = `${Math.max(0, Math.min(100, data.hp))}%`;
    this.numHp.textContent = String(Math.ceil(data.hp));
    const armPct = data.maxArmor > 0 ? Math.max(0, Math.min(100, (data.armor / data.maxArmor) * 100)) : 0;
    this.barArmor.style.width = `${armPct}%`;
    this.numArmor.textContent = String(Math.ceil(data.armor));

    const adrPct = data.adrenalineActive ? 100 : data.adrenalineCd > 0 ? Math.max(0, (1 - data.adrenalineCd / 10) * 100) : 100;
    this.barAdr.style.width = `${adrPct}%`;
    this.numAdr.textContent = data.adrenalineActive ? 'ON' : data.adrenalineCd > 0 ? `${Math.ceil(data.adrenalineCd)}s` : '[S]';

    // Ability slots + Charge pips
    this.renderAbilityPips(this.pipsDash, data.dashCharges, data.maxDashCharges);
    this.renderAbilityPips(this.pipsBarrier, data.barrierCharges, data.maxBarrierCharges);
    this.renderAbilityPips(this.pipsShockwave, data.shockwaveCharges, data.maxShockwaveCharges);
    this.renderAbilityPips(this.pipsUltimate, data.ultActive ? data.ultMax : data.ultPoints, data.ultMax);

    this.updateSlot(this.slotDash, this.cdDash, this.fillDash, data.dashCd, 8.0, data.dashActive, 0, 1, data.dashCharges);
    this.updateSlot(
      this.slotBarrier,
      this.cdBarrier,
      this.fillBarrier,
      data.barrierCd,
      14.0,
      data.barrierActive,
      data.barrierRemaining,
      6.0,
      data.barrierCharges,
    );
    this.updateSlot(this.slotShockwave, this.cdShockwave, this.fillShockwave, data.shockwaveCd, 16.0, false, 0, 1, data.shockwaveCharges);

    // Ultimate slot (X — Apex Overcharge)
    if (data.ultActive) {
      this.slotUltimate.className = 'ability-slot ultimate active';
      this.cdUltimate.textContent = `${data.ultTimer.toFixed(1)}s`;
      this.fillUltimate.style.height = `${Math.max(0, Math.min(100, (data.ultTimer / data.ultDuration) * 100))}%`;
    } else if (data.ultPoints >= data.ultMax) {
      this.slotUltimate.className = 'ability-slot ultimate ready';
      this.cdUltimate.textContent = 'READY [X]';
      this.fillUltimate.style.height = '100%';
    } else {
      this.slotUltimate.className = 'ability-slot ultimate cooldown';
      this.cdUltimate.textContent = `${data.ultPoints} / ${data.ultMax}`;
      this.fillUltimate.style.height = `${Math.round((data.ultPoints / data.ultMax) * 100)}%`;
    }

    this.slotGrenade.className = `frag-pill ${data.grenades > 0 ? '' : 'empty'}`;
    this.cdGrenade.textContent = `x${data.grenades}`;

    const statusSuffix = data.reloading ? ' · RELOADING' : data.adsActive || data.scoped ? ' · ADS' : '';
    this.weaponName.textContent = `${data.weaponName}${statusSuffix}`;
    if (data.weaponCategory === 'melee') {
      this.ammoMag.textContent = '∞';
      this.ammoRes.textContent = 'MELEE';
    } else {
      this.ammoMag.textContent = String(data.mag);
      this.ammoRes.textContent = String(data.reserve);
    }

    const hasPrimary = Array.from(data.ownedWeapons).some((id) => {
      const sp = WEAPON_LIST.find((w) => w.id === id);
      return sp ? sp.category !== 'melee' && sp.category !== 'sidearm' : false;
    });
    const isPrimaryEquipped = data.weaponCategory !== 'melee' && data.weaponCategory !== 'sidearm';
    this.weaponSlots.forEach((el) => {
      const cat = el.getAttribute('data-cat');
      if (cat === 'primary') {
        el.classList.toggle('active', isPrimaryEquipped);
        el.classList.toggle('locked', !hasPrimary);
      } else if (cat === 'sidearm') {
        el.classList.toggle('active', data.weaponCategory === 'sidearm');
        el.classList.toggle('locked', false);
      } else if (cat === 'melee') {
        el.classList.toggle('active', data.weaponCategory === 'melee');
        el.classList.toggle('locked', false);
      }
    });

    // Top-Center Round Bar + Alive Pips
    this.scoreAlpha.textContent = String(Math.floor(data.alphaScore));
    this.scoreHostile.textContent = String(Math.floor(data.hostileScore));
    this.renderTeamPips(this.pipsAlpha, data.alphaAlive, data.alphaTotal, 'alpha');
    this.renderTeamPips(this.pipsHostile, data.hostileAlive, data.hostileTotal, 'hostile');

    const mins = Math.floor(Math.max(0, data.timeRemaining) / 60);
    const secs = Math.floor(Math.max(0, data.timeRemaining) % 60);
    this.matchTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    this.matchTimer.classList.toggle('armed', data.chargeArmed);

    this.minimapRole.textContent = data.playerRole.toUpperCase();
    if (data.chargeArmed) {
      this.roundPhaseTag.textContent = `CHARGE ARMED · SITE ${data.chargeSiteId ?? '?'}`;
      this.roundPhaseTag.style.color = '#ff6b5e';
    } else if (data.roundPhase === 'buy') {
      this.roundPhaseTag.textContent = `R${data.round} · BUY PHASE`;
      this.roundPhaseTag.style.color = '#7ef8ff';
    } else if (data.roundPhase === 'round_end') {
      this.roundPhaseTag.textContent = `R${data.round} · COMPLETE`;
      this.roundPhaseTag.style.color = '#f0ca59';
    } else {
      this.roundPhaseTag.textContent = `R${data.round} · ${data.playerRole.toUpperCase()}`;
      this.roundPhaseTag.style.color = '#e8be5a';
    }

    // Site A / Site B Status Badges
    if (data.showControlPoints) {
      this.cpContainer.style.display = 'flex';
      this.cpContainer.innerHTML = data.controlPoints
        .map((cp) => {
          const isArmed = data.chargeArmed && data.chargeSiteId === cp.id;
          return `<div class="cp-badge ${isArmed ? 'armed' : ''}">
            <span>SITE ${cp.id}</span>
            <span>${isArmed ? 'ARMED' : 'OPEN'}</span>
          </div>`;
        })
        .join('');
    } else {
      this.cpContainer.style.display = 'none';
    }

    // Energy Charge Context Prompt & Progress Bar
    if (data.chargePromptText && !data.buyMenuOpen) {
      this.chargePrompt.textContent = data.chargePromptText;
      this.chargePrompt.classList.add('visible');
    } else {
      this.chargePrompt.classList.remove('visible');
    }

    if (data.chargeProgressLabel && data.chargeProgress > 0) {
      this.chargeProgressWrap.classList.add('visible');
      this.chargeProgressLabel.textContent = `${data.chargeProgressLabel} — ${Math.round(data.chargeProgress * 100)}%`;
      this.chargeProgressFill.style.width = `${Math.min(100, Math.round(data.chargeProgress * 100))}%`;
    } else {
      this.chargeProgressWrap.classList.remove('visible');
    }

    this.sniperScope.classList.toggle('active', data.scoped);
    this.crosshair.style.display = data.scoped || data.buyMenuOpen ? 'none' : 'block';
    this.lockHint.style.display = data.pointerLocked || data.buyMenuOpen ? 'none' : 'block';
    this.canvas.classList.toggle('adrenaline-active', data.adrenalineActive);
    this.ultVignette.classList.toggle('active', data.ultActive);

    const lowHp = data.hp < 30 ? (30 - data.hp) / 55 : 0;
    this.dmgVignette.style.opacity = String(Math.min(1, Math.max(data.damageFlash * 2.2, lowHp)));
    this.auraVignette.style.opacity = String(Math.min(1, data.dashActive ? 0.65 : data.auraFlash * 1.6));
    this.adrVignette.style.opacity = data.adrenalineActive ? '0.8' : '0';
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
    }
    if (this.flashVignette) {
      this.flashVignette.style.opacity = String(Math.min(0.65, this.flashTimer * 1.8));
    }
  }

  private renderTeamPips(container: HTMLElement, alive: number, total: number, team: Team): void {
    const count = Math.max(1, total);
    let html = '';
    for (let i = 0; i < count; i++) {
      const isAlive = i < alive;
      html += `<div class="op-pip ${team} ${isAlive ? 'alive' : 'dead'}"></div>`;
    }
    container.innerHTML = html;
  }

  private renderAbilityPips(container: HTMLElement, count: number, max: number): void {
    let html = '';
    for (let i = 0; i < max; i++) {
      html += `<span class="ab-pip ${i < count ? 'on' : ''}"></span>`;
    }
    container.innerHTML = html;
  }

  private updateSlot(
    slotEl: HTMLElement,
    cdEl: HTMLElement,
    fillEl: HTMLElement,
    cd: number,
    maxCd: number,
    active: boolean,
    activeRem = 0,
    activeMax = 1,
    charges = 1,
  ): void {
    if (active) {
      slotEl.className = 'ability-slot active';
      cdEl.textContent = activeRem > 0 ? `${activeRem.toFixed(1)}s` : 'ACTIVE';
      const pct = activeRem > 0 ? Math.max(0, Math.min(100, (activeRem / activeMax) * 100)) : 100;
      fillEl.style.height = `${pct}%`;
    } else if (charges <= 0) {
      slotEl.className = 'ability-slot cooldown';
      cdEl.textContent = 'EMPTY';
      fillEl.style.height = '0%';
    } else if (cd > 0) {
      slotEl.className = 'ability-slot cooldown';
      cdEl.textContent = cd >= 10 ? `${Math.ceil(cd)}s` : `${cd.toFixed(1)}s`;
      const pct = Math.max(0, Math.min(100, (1 - cd / maxCd) * 100));
      fillEl.style.height = `${pct}%`;
    } else {
      slotEl.className = 'ability-slot ready';
      cdEl.textContent = 'READY';
      fillEl.style.height = '0%';
    }
  }
}
