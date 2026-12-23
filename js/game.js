import { SaveManager } from './storage.js';
import { getSkinById } from './skins.js';
import { AudioEngine } from './audio.js';
import { ParticleSystem } from './particles.js';
import { BackgroundRenderer } from './backgrounds.js';
import { Player } from './player.js';
import { ObstacleManager } from './obstacles.js';
import { CollectibleManager } from './collectibles.js';

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ui = ui;

    this.saveManager = new SaveManager();
    this.audio = new AudioEngine();
    this.particles = new ParticleSystem();
    this.background = new BackgroundRenderer();
    this.obstacles = new ObstacleManager();
    this.collectibles = new CollectibleManager();

    this.minLogicalWidth = 820;
    this.minLogicalHeight = 580;
    this.worldWidth = 1024;
    this.worldHeight = 580;
    this.groundY = 452;
    this.scale = 1;
    this.dpr = 1;

    this.player = new Player(170, this.groundY);

    this.state = 'menu'; // menu | playing | paused | gameover
    this.lastTimestamp = 0;
    this.elapsedTime = 0;

    // Run stats
    this.score = 0;
    this.distance = 0;
    this.runCoins = 0;
    this.runDoma = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.maxMultiplier = 1;
    this.speed = 430;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.zoneBannerTimer = 0;
    this.mobileHintShown = false;

    this.touchStart = null;
    this.touchHandled = false;

    this.applySettingsToAudio();
    this.resize();
    this.bindEvents();
  }

  applySettingsToAudio() {
    const { settings } = this.saveManager.data;
    this.audio.setSettings({
      music: settings.music,
      sfx: settings.sfx,
      muted: this.audio.muted,
    });
  }

  resize() {
    const cssWidth = Math.max(320, window.innerWidth);
    const cssHeight = Math.max(320, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(cssWidth * this.dpr);
    this.canvas.height = Math.floor(cssHeight * this.dpr);

    this.scale = Math.min(
      cssWidth / this.minLogicalWidth,
      cssHeight / this.minLogicalHeight
    );
    this.worldWidth = cssWidth / this.scale;
    this.worldHeight = cssHeight / this.scale;

    const newGroundY = Math.max(
      420,
      Math.min(this.worldHeight - 95, Math.round(this.worldHeight * 0.78))
    );
    const groundDelta = newGroundY - this.groundY;
    this.groundY = newGroundY;

    this.player.x = Math.min(180, Math.round(this.worldWidth * 0.18));
    if (this.player.onGround) {
      this.player.y = this.groundY;
    } else {
      this.player.y += groundDelta;
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize());

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (this.state === 'playing') {
          e.preventDefault();
          const jumped = this.player.requestJump(this.audio);
          if (jumped) {
            this.particles.emitBurst(this.player.x, this.player.y - 4, '#00f5ff', 8, 170, 3);
          }
        }
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        if (this.state === 'playing') {
          e.preventDefault();
          this.player.startSlide(this.audio, true);
        }
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.state === 'playing') {
          this.pause();
        } else if (this.state === 'paused') {
          this.resume();
        }
      } else if (e.code === 'KeyR') {
        if (this.state === 'playing' || this.state === 'paused' || this.state === 'gameover') {
          this.startNewRun();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        this.player.stopHoldDown();
      }
    });

    // Responsive mobile swipe controls on canvas
    this.canvas.addEventListener('touchstart', (e) => {
      if (this.state !== 'playing') return;
      const t = e.changedTouches[0];
      this.touchStart = { x: t.clientX, y: t.clientY };
      this.touchHandled = false;
    }, { passive: true });

    this.canvas.addEventListener('touchmove', (e) => {
      if (this.state !== 'playing' || !this.touchStart || this.touchHandled) return;
      const t = e.changedTouches[0];
      const dy = t.clientY - this.touchStart.y;
      if (dy < -24) {
        this.touchHandled = true;
        const jumped = this.player.requestJump(this.audio);
        if (jumped) {
          this.particles.emitBurst(this.player.x, this.player.y - 4, '#00f5ff', 8, 170, 3);
        }
      } else if (dy > 24) {
        this.touchHandled = true;
        this.player.startSlide(this.audio, false);
      }
    }, { passive: true });

    this.canvas.addEventListener('touchend', () => {
      this.touchStart = null;
      this.touchHandled = false;
    }, { passive: true });
  }

  startNewRun() {
    this.audio.init();
    this.audio.startMusic();

    this.score = 0;
    this.distance = 0;
    this.runCoins = 0;
    this.runDoma = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.maxMultiplier = 1;
    this.speed = 430;
    this.shakeTime = 0;

    this.particles.clear();
    this.background.reset();
    this.obstacles.reset(Math.max(760, this.worldWidth + 80));
    this.collectibles.reset();
    this.player.reset(Math.min(180, Math.round(this.worldWidth * 0.18)), this.groundY);

    this.state = 'playing';
    this.ui.onRunStart(this);
    this.showZoneBanner(this.background.getEnvironment(0).env.name);

    if (!this.mobileHintShown && ('ontouchstart' in window || navigator.maxTouchPoints > 0)) {
      this.mobileHintShown = true;
      this.ui.showMobileHint();
    }
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.audio.setSettings({ music: false });
    this.ui.showPause();
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.applySettingsToAudio();
    this.ui.hidePause();
  }

  returnToMenu() {
    this.state = 'menu';
    this.audio.stopMusic();
    this.particles.clear();
    this.obstacles.reset(Math.max(760, this.worldWidth + 80));
    this.collectibles.reset();
    this.player.reset(Math.min(180, Math.round(this.worldWidth * 0.18)), this.groundY);
    this.ui.showMenu(this.saveManager.data);
  }

  toggleMute() {
    this.audio.muted = !this.audio.muted;
    this.audio.applyVolumes();
    return this.audio.muted;
  }

  triggerShake(intensity = 10, duration = 0.25) {
    if (!this.saveManager.data.settings.shake) return;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  showZoneBanner(label) {
    this.zoneBannerTimer = 2.6;
    this.ui.showZoneBanner(label);
  }

  addCombo(amount = 1) {
    this.comboCount += amount;
    this.comboTimer = 3.2;
    this.multiplier = Math.min(5, 1 + Math.floor(this.comboCount / 5));
    this.maxMultiplier = Math.max(this.maxMultiplier, this.multiplier);
  }

  addScore(basePoints) {
    const powerDouble = this.player.powerups.doubleScore > 0 ? 2 : 1;
    this.score += Math.round(basePoints * this.multiplier * powerDouble);
  }

  handleFatalOrShield(obstacle = null) {
    if (this.player.powerups.invincible > 0 || this.player.powerups.speedBoost > 0) {
      if (obstacle) {
        obstacle.smashed = true;
        this.addScore(100);
        this.particles.emitBurst(obstacle.x + obstacle.width * 0.5, obstacle.y + obstacle.height * 0.5, '#00f5ff', 18, 340, 5);
        this.particles.emitRing(obstacle.x + obstacle.width * 0.5, obstacle.y + obstacle.height * 0.5, '#ffffff', 65);
        this.particles.addPopup(this.player.x, this.player.y - 85, 'SMASH +100', '#00f5ff');
        this.triggerShake(7, 0.16);
        this.audio.playSmash();
      }
      return;
    }

    if (this.player.postHitInvuln > 0) return;

    if (this.player.powerups.shield) {
      this.player.powerups.shield = false;
      this.player.postHitInvuln = 1.15;
      if (obstacle) obstacle.smashed = true;
      this.particles.emitBurst(this.player.x, this.player.y - 34, '#00f5ff', 24, 340, 5);
      this.particles.emitRing(this.player.x, this.player.y - 34, '#00f5ff', 95);
      this.particles.addPopup(this.player.x, this.player.y - 84, 'SHIELD SAVED!', '#00f5ff');
      this.triggerShake(11, 0.25);
      this.audio.playShieldBreak();
      return;
    }

    this.triggerGameOver();
  }

  triggerGameOver() {
    this.state = 'gameover';
    this.audio.stopMusic();
    this.audio.playGameOver();
    this.triggerShake(16, 0.35);

    const center = this.player.getCenter();
    this.particles.emitBurst(center.x, center.y, '#ff2a6d', 36, 420, 5);
    this.particles.emitBurst(center.x, center.y, '#00f5ff', 24, 320, 4);
    this.particles.emitRing(center.x, center.y, '#ff2a6d', 110);

    const save = this.saveManager.data;
    const finalScore = Math.floor(this.score);
    const finalDist = Math.floor(this.distance);
    const isNewRecord = finalScore > save.bestScore;

    if (isNewRecord) save.bestScore = finalScore;
    if (finalDist > save.bestDistance) save.bestDistance = finalDist;
    save.coins += this.runCoins;
    save.totalDoma += this.runDoma;

    // Auto-unlock score milestone skin if earned
    if (save.bestScore >= 6000 && !save.unlockedSkins.includes('singularity')) {
      save.unlockedSkins.push('singularity');
    }

    this.saveManager.save();
    this.ui.showGameOver({
      score: finalScore,
      bestScore: save.bestScore,
      distance: finalDist,
      coins: this.runCoins,
      doma: this.runDoma,
      maxMultiplier: this.maxMultiplier,
      isNewRecord,
    });
  }

  update(dt) {
    this.elapsedTime += dt;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeIntensity = 0;
    }

    if (this.state === 'menu') {
      // Idle scenic attract background
      this.background.update(dt, 210);
      this.player.runTime += dt * 0.7;
      return;
    }

    if (this.state !== 'playing') {
      this.particles.update(dt, 0);
      return;
    }

    // Progressive run speed
    const baseSpeed = 430 + 500 * (1 - Math.exp(-this.distance / 2100));
    const boostMult = this.player.powerups.speedBoost > 0 ? 1.42 : 1;
    this.speed = baseSpeed * boostMult;
    this.audio.setTempoMultiplier(this.speed / 430);

    // Distance & continuous score
    const distDelta = (this.speed * dt) / 14;
    this.distance += distDelta;
    this.score += distDelta * 2.2 * this.multiplier * (this.player.powerups.doubleScore > 0 ? 2 : 1);

    // Environment transition check
    const { env, zoneChanged } = this.background.getEnvironment(this.distance);
    if (zoneChanged) {
      this.showZoneBanner(env.name);
      this.audio.playMilestone();
    }
    if (this.zoneBannerTimer > 0) {
      this.zoneBannerTimer -= dt;
      if (this.zoneBannerTimer <= 0) this.ui.hideZoneBanner();
    }

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
        this.multiplier = 1;
      }
    }

    // World updates
    this.background.update(dt, this.speed);
    this.obstacles.update(dt, this.speed, this.worldWidth, this.groundY, this.distance, this.collectibles);
    this.player.update(dt, this.groundY, this.speed, this.obstacles.obstacles, this.particles, this.audio);
    this.collectibles.update(dt, this.speed, this.player);
    this.particles.update(dt, this.speed);

    // Check Abyss fall
    if (this.player.y > this.groundY + 86) {
      if (this.player.powerups.shield) {
        this.player.powerups.shield = false;
        this.player.postHitInvuln = 1.2;
        this.player.hoverRescueTimer = 0.9;
        this.player.y = this.groundY - 24;
        this.player.vy = -820;
        this.particles.emitBurst(this.player.x, this.groundY, '#00f5ff', 24, 340, 5);
        this.particles.addPopup(this.player.x, this.groundY - 70, 'THRUSTER RESCUE!', '#00f5ff');
        this.audio.playShieldBreak();
        this.triggerShake(10, 0.22);
      } else {
        this.triggerGameOver();
        return;
      }
    }

    // Collectibles collisions
    const pBox = this.player.getHitbox();
    for (const item of this.collectibles.items) {
      if (item.collected) continue;
      const itemBox = {
        x: item.x - item.radius,
        y: item.y - item.radius,
        width: item.radius * 2,
        height: item.radius * 2,
      };
      if (!rectsOverlap(pBox, itemBox)) continue;

      item.collected = true;
      if (item.kind === 'coin') {
        this.runCoins += 1;
        this.addCombo(1);
        this.addScore(15);
        this.audio.playCoin(this.multiplier);
        this.particles.emitBurst(item.x, item.y, '#ffd166', 7, 160, 3);
      } else if (item.kind === 'doma') {
        this.runDoma += 1;
        this.runCoins += 5;
        this.addCombo(2);
        this.addScore(100);
        this.audio.playDoma();
        this.particles.emitBurst(item.x, item.y, '#00f5ff', 16, 240, 4);
        this.particles.emitRing(item.x, item.y, '#c77dff', 44);
        this.particles.addPopup(item.x, item.y - 14, 'DOMA +100', '#00f5ff');
      } else if (item.kind === 'powerup') {
        this.activatePowerup(item);
      }
    }

    // Hazard collisions
    for (const o of this.obstacles.obstacles) {
      if (o.smashed || o.type === 'gap' || o.type === 'platform') continue;
      const hBox = this.obstacles.getHazardHitbox(o);
      if (rectsOverlap(pBox, hBox)) {
        this.handleFatalOrShield(o);
        if (this.state !== 'playing') return;
      }
    }

    this.ui.updateHud(this);
  }

  activatePowerup(item) {
    this.audio.playPowerup();
    this.particles.emitBurst(item.x, item.y, item.color, 18, 260, 4);
    this.particles.emitRing(item.x, item.y, item.color, 60);
    this.particles.addPopup(item.x, item.y - 18, item.label, item.color);

    switch (item.powerType) {
      case 'shield':
        this.player.powerups.shield = true;
        break;
      case 'magnet':
        this.player.powerups.magnet = 8.5;
        break;
      case 'doubleScore':
        this.player.powerups.doubleScore = 10.0;
        break;
      case 'speedBoost':
        this.player.powerups.speedBoost = 5.0;
        this.triggerShake(6, 0.18);
        break;
      case 'invincible':
        this.player.powerups.invincible = 7.0;
        break;
      default:
        break;
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0);

    if (this.shakeTime > 0) {
      const mag = this.shakeIntensity * (this.shakeTime / 0.35);
      const sx = (Math.random() - 0.5) * mag;
      const sy = (Math.random() - 0.5) * mag;
      ctx.translate(sx, sy);
    }

    this.background.draw(
      ctx,
      this.worldWidth,
      this.worldHeight,
      this.groundY,
      this.elapsedTime,
      this.distance,
      this.obstacles.obstacles
    );

    if (this.state !== 'menu') {
      this.obstacles.draw(ctx, this.elapsedTime);
      this.collectibles.draw(ctx, this.elapsedTime);
    }

    const skin = getSkinById(this.saveManager.data.selectedSkin);
    this.player.draw(ctx, skin, this.elapsedTime);
    this.particles.draw(ctx);
  }

  startLoop() {
    const tick = (ts) => {
      if (!this.lastTimestamp) this.lastTimestamp = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - this.lastTimestamp) / 1000));
      this.lastTimestamp = ts;

      this.update(dt);
      this.render();
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  }
}