export class ObstacleManager {
  constructor() {
    this.obstacles = [];
    this.nextSpawnX = 760;
    this.idCounter = 1;
  }

  reset(startX = 780) {
    this.obstacles = [];
    this.nextSpawnX = startX;
  }

  update(dt, speed, worldWidth, groundY, distance, collectibleManager) {
    // Move and animate obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i -= 1) {
      const o = this.obstacles[i];
      o.x -= speed * dt;
      o.age += dt;

      if (o.type === 'drone') {
        o.y = o.baseY + Math.sin(o.age * o.oscSpeed + o.phase) * o.oscAmp;
      } else if (o.type === 'blade') {
        o.bladeOffset = Math.sin(o.age * 4.2 + o.phase) * o.slideRange;
      }

      if (o.x + o.width + 120 < 0) {
        this.obstacles.splice(i, 1);
      }
    }

    // Spawn ahead of right viewport edge
    while (this.nextSpawnX < worldWidth + 420) {
      this.spawnPattern(this.nextSpawnX, groundY, speed, distance, collectibleManager);
    }
  }

  spawnPattern(startX, groundY, speed, distance, collectibles) {
    const difficulty = Math.min(1, distance / 2000);
    const minRecovery = Math.max(240, speed * (0.62 - difficulty * 0.14));

    const pool = ['spike', 'barrier', 'gap', 'platformCoins'];
    if (distance > 120) pool.push('doubleSpike', 'laser');
    if (distance > 260) pool.push('droneLow', 'droneMid', 'spikeThenBarrier');
    if (distance > 480) pool.push('blade', 'gapThenSpike', 'barrierThenSpike');
    if (distance > 900) pool.push('tripleChallenge', 'platformOverHazard');

    const pick = pool[Math.floor(Math.random() * pool.length)];
    let patternEnd = startX;

    switch (pick) {
      case 'spike': {
        this.addSpike(startX, groundY, 44, 54);
        collectibles.spawnArc(startX + 22, groundY - 125, 3, 42);
        patternEnd = startX + 44;
        break;
      }
      case 'doubleSpike': {
        this.addSpike(startX, groundY, 84, 56);
        collectibles.spawnArc(startX + 42, groundY - 132, 4, 38);
        patternEnd = startX + 84;
        break;
      }
      case 'barrier': {
        this.addBarrier(startX, groundY, 96);
        collectibles.spawnLine(startX + 12, groundY - 22, 3, 36);
        patternEnd = startX + 96;
        break;
      }
      case 'gap': {
        const gapW = Math.min(195, Math.max(115, speed * 0.25));
        this.addGap(startX, groundY, gapW);
        collectibles.spawnArc(startX + gapW * 0.5, groundY - 115, 4, 36);
        patternEnd = startX + gapW;
        break;
      }
      case 'laser': {
        this.addLaser(startX, groundY, 34, 62);
        collectibles.spawnDoma(startX + 17, groundY - 135);
        patternEnd = startX + 34;
        break;
      }
      case 'droneLow': {
        this.addDrone(startX, groundY - 54, 48, 36, 10, 4.5);
        collectibles.spawnArc(startX + 24, groundY - 135, 3, 40);
        patternEnd = startX + 48;
        break;
      }
      case 'droneMid': {
        // High enough to cleanly slide under
        this.addDrone(startX, groundY - 94, 52, 36, 10, 4.0);
        collectibles.spawnLine(startX + 6, groundY - 22, 3, 28);
        patternEnd = startX + 52;
        break;
      }
      case 'blade': {
        this.addBlade(startX, groundY, 120);
        collectibles.spawnArc(startX + 60, groundY - 130, 3, 44);
        patternEnd = startX + 120;
        break;
      }
      case 'platformCoins': {
        this.addPlatform(startX, groundY - 98, 220);
        collectibles.spawnLine(startX + 25, groundY - 132, 5, 42);
        if (Math.random() < 0.45) {
          collectibles.spawnDoma(startX + 110, groundY - 168);
        }
        patternEnd = startX + 220;
        break;
      }
      case 'spikeThenBarrier': {
        const gapBetween = Math.max(250, speed * 0.52);
        this.addSpike(startX, groundY, 44, 52);
        this.addBarrier(startX + 44 + gapBetween, groundY, 96);
        collectibles.spawnLine(startX + 44 + gapBetween + 14, groundY - 22, 3, 34);
        patternEnd = startX + 44 + gapBetween + 96;
        break;
      }
      case 'barrierThenSpike': {
        const gapBetween = Math.max(230, speed * 0.48);
        this.addBarrier(startX, groundY, 90);
        this.addSpike(startX + 90 + gapBetween, groundY, 44, 52);
        patternEnd = startX + 90 + gapBetween + 44;
        break;
      }
      case 'gapThenSpike': {
        const gapW = Math.min(175, Math.max(110, speed * 0.23));
        const landPad = Math.max(230, speed * 0.48);
        this.addGap(startX, groundY, gapW);
        this.addSpike(startX + gapW + landPad, groundY, 44, 52);
        patternEnd = startX + gapW + landPad + 44;
        break;
      }
      case 'platformOverHazard': {
        this.addPlatform(startX, groundY - 96, 230);
        this.addSpike(startX + 90, groundY, 56, 52);
        collectibles.spawnLine(startX + 35, groundY - 132, 4, 44);
        collectibles.spawnDoma(startX + 195, groundY - 132);
        patternEnd = startX + 230;
        break;
      }
      case 'tripleChallenge': {
        const step = Math.max(245, speed * 0.5);
        this.addLaser(startX, groundY, 32, 58);
        this.addBarrier(startX + 32 + step, groundY, 90);
        this.addDrone(startX + 32 + step + 90 + step, groundY - 56, 48, 34, 8, 4.2);
        collectibles.spawnDoma(startX + 32 + step + 45, groundY - 22);
        patternEnd = startX + 32 + step + 90 + step + 48;
        break;
      }
      default:
        break;
    }

    // Power-up chance in open breathing room after pattern
    if (Math.random() < 0.24) {
      collectibles.spawnPowerup(patternEnd + minRecovery * 0.5, groundY - 62);
    } else if (Math.random() < 0.45) {
      collectibles.spawnLine(patternEnd + minRecovery * 0.3, groundY - 32, 3, 38);
    }

    this.nextSpawnX = patternEnd + minRecovery + Math.random() * 110;
  }

  addSpike(x, groundY, width, height) {
    this.obstacles.push({
      id: this.idCounter += 1,
      type: 'spike',
      x,
      y: groundY - height,
      width,
      height,
      age: 0,
      smashed: false,
    });
  }

  addBarrier(x, groundY, width) {
    // Clearance = 48px above ground (safe for 34px slide hitbox, blocks 74px stand hitbox)
    const clearance = 48;
    const height = 165;
    this.obstacles.push({
      id: this.idCounter += 1,
      type: 'barrier',
      x,
      y: groundY - clearance - height,
      width,
      height,
      clearance,
      groundY,
      age: 0,
      smashed: false,
    });
  }

  addGap(x, groundY, width) {
    this.obstacles.push({
      id: this.idCounter += 1,
      type: 'gap',
      x,
      y: groundY,
      width,
      height: 120,
      age: 0,
    });
  }

  addLaser(x, groundY, width, height) {
    this.obstacles.push({
      id: this.idCounter += 1,
      type: 'laser',
      x,
      y: groundY - height,
      width,
      height,
      age: 0,
      smashed: false,
    });
  }

  addDrone(x, baseY, width, height, oscAmp, oscSpeed) {
    this.obstacles.push({
      id: this.idCounter += 1,
      type: 'drone',
      x,
      y: baseY,
      baseY,
      width,
      height,
      oscAmp,
      oscSpeed,
      phase: Math.random() * Math.PI * 2,
      age: 0,
      smashed: false,
    });
  }

  addBlade(x, groundY, railWidth) {
    this.obstacles.push({
      id: this.idCounter += 1,
      type: 'blade',
      x,
      y: groundY - 48,
      width: railWidth,
      height: 48,
      groundY,
      slideRange: railWidth * 0.34,
      bladeOffset: 0,
      phase: Math.random() * Math.PI * 2,
      age: 0,
      smashed: false,
    });
  }

  addPlatform(x, y, width) {
    this.obstacles.push({
      id: this.idCounter += 1,
      type: 'platform',
      x,
      y,
      width,
      height: 16,
      age: 0,
    });
  }

  getHazardHitbox(o) {
    if (o.type === 'blade') {
      const cx = o.x + o.width * 0.5 + o.bladeOffset;
      return {
        x: cx - 18,
        y: o.y + 8,
        width: 36,
        height: 36,
      };
    }
    return {
      x: o.x + 5,
      y: o.y + 5,
      width: Math.max(8, o.width - 10),
      height: Math.max(8, o.height - 8),
    };
  }

  draw(ctx, time) {
    for (const o of this.obstacles) {
      if (o.smashed || o.type === 'gap') continue;

      ctx.save();
      if (o.type === 'spike') {
        const count = Math.max(1, Math.round(o.width / 24));
        const sw = o.width / count;
        ctx.fillStyle = '#1b0b2e';
        ctx.strokeStyle = '#ff2a6d';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = '#ff2a6d';
        ctx.shadowBlur = 12;

        for (let i = 0; i < count; i += 1) {
          const sx = o.x + i * sw;
          ctx.beginPath();
          ctx.moveTo(sx + 2, o.y + o.height);
          ctx.lineTo(sx + sw * 0.5, o.y);
          ctx.lineTo(sx + sw - 2, o.y + o.height);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ff7096';
          ctx.beginPath();
          ctx.moveTo(sx + sw * 0.35, o.y + o.height);
          ctx.lineTo(sx + sw * 0.5, o.y + 12);
          ctx.lineTo(sx + sw * 0.65, o.y + o.height);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#1b0b2e';
        }
      } else if (o.type === 'barrier') {
        // Overhead high laser gate (slide under!)
        ctx.fillStyle = '#16113a';
        ctx.strokeStyle = '#ff2a6d';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#ff2a6d';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.roundRect(o.x, o.y, o.width, o.height, 8);
        ctx.fill();
        ctx.stroke();

        // Warning stripes along bottom edge
        const bottomY = o.y + o.height;
        ctx.fillStyle = '#ff2a6d';
        ctx.fillRect(o.x + 6, bottomY - 12, o.width - 12, 8);

        // Downward chevron cue
        ctx.fillStyle = '#00f5ff';
        ctx.font = '800 12px "Cascadia Code", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SLIDE ▼', o.x + o.width * 0.5, bottomY - 22);
      } else if (o.type === 'laser') {
        const pulse = 0.7 + 0.3 * Math.sin(time * 18);
        ctx.fillStyle = '#1c1538';
        ctx.strokeStyle = '#00f5ff';
        ctx.lineWidth = 2;
        ctx.fillRect(o.x + 4, o.y + o.height - 14, o.width - 8, 14);
        ctx.strokeRect(o.x + 4, o.y + o.height - 14, o.width - 8, 14);

        ctx.shadowColor = '#ff2a6d';
        ctx.shadowBlur = 18;
        ctx.fillStyle = `rgba(255, 42, 109, ${pulse})`;
        ctx.fillRect(o.x + o.width * 0.5 - 5, o.y, 10, o.height - 14);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(o.x + o.width * 0.5 - 1.5, o.y, 3, o.height - 14);
      } else if (o.type === 'drone') {
        const cx = o.x + o.width * 0.5;
        const cy = o.y + o.height * 0.5;
        ctx.shadowColor = '#ff6b35';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#1b1433';
        ctx.strokeStyle = '#ff6b35';
        ctx.lineWidth = 2.2;

        ctx.beginPath();
        ctx.ellipse(cx, cy, o.width * 0.5, o.height * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Drone eye
        ctx.fillStyle = '#ff2a6d';
        ctx.beginPath();
        ctx.arc(cx - 8, cy, 6, 0, Math.PI * 2);
        ctx.fill();

        // Rotor glow
        ctx.strokeStyle = '#00f5ff';
        ctx.beginPath();
        ctx.moveTo(cx - 18, o.y + 2);
        ctx.lineTo(cx + 18, o.y + 2);
        ctx.stroke();
      } else if (o.type === 'blade') {
        // Track rail on ground
        ctx.fillStyle = 'rgba(0, 245, 255, 0.35)';
        ctx.fillRect(o.x, o.groundY - 5, o.width, 5);

        // Spinning cyber saw
        const cx = o.x + o.width * 0.5 + o.bladeOffset;
        const cy = o.y + 26;
        ctx.translate(cx, cy);
        ctx.rotate(-time * 12);
        ctx.shadowColor = '#ff2a6d';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#250b29';
        ctx.strokeStyle = '#ff2a6d';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const teeth = 8;
        for (let i = 0; i < teeth * 2; i += 1) {
          const r = i % 2 === 0 ? 22 : 13;
          const a = (i / (teeth * 2)) * Math.PI * 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#00f5ff';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (o.type === 'platform') {
        ctx.shadowColor = '#00f5ff';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#0d1e4a';
        ctx.strokeStyle = '#00f5ff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(o.x, o.y, o.width, o.height, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#00f5ff';
        ctx.fillRect(o.x + 8, o.y + 3, o.width - 16, 3);
      }
      ctx.restore();
    }
  }
}