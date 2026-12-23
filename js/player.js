export class Player {
  constructor(x, groundY) {
    this.x = x;
    this.groundY = groundY;
    this.y = groundY;
    this.vy = 0;

    this.standW = 36;
    this.standH = 74;
    this.slideW = 54;
    this.slideH = 34;

    this.gravity = 2650;
    this.jumpVelocity = -905;

    this.onGround = true;
    this.isSliding = false;
    this.slideTimer = 0;
    this.holdingDown = false;
    this.fastFalling = false;

    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.runTime = 0;

    this.powerups = {
      shield: false,
      magnet: 0,
      doubleScore: 0,
      speedBoost: 0,
      invincible: 0,
    };

    this.postHitInvuln = 0;
    this.hoverRescueTimer = 0;
    this.afterimages = [];
    this.afterimageCooldown = 0;
  }

  reset(x, groundY) {
    this.x = x;
    this.groundY = groundY;
    this.y = groundY;
    this.vy = 0;
    this.onGround = true;
    this.isSliding = false;
    this.slideTimer = 0;
    this.holdingDown = false;
    this.fastFalling = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.runTime = 0;
    this.powerups = {
      shield: false,
      magnet: 0,
      doubleScore: 0,
      speedBoost: 0,
      invincible: 0,
    };
    this.postHitInvuln = 0;
    this.hoverRescueTimer = 0;
    this.afterimages = [];
  }

  getHitbox() {
    const w = this.isSliding ? this.slideW : this.standW;
    const h = this.isSliding ? this.slideH : this.standH;
    // Slight inset for fair, forgiving collision feel
    return {
      x: this.x - w * 0.5 + 4,
      y: this.y - h + 4,
      width: w - 8,
      height: h - 6,
    };
  }

  getCenter() {
    const h = this.isSliding ? this.slideH : this.standH;
    return { x: this.x, y: this.y - h * 0.5 };
  }

  requestJump(audio) {
    this.jumpBufferTimer = 0.13;
    return this.tryConsumeJump(audio);
  }

  tryConsumeJump(audio) {
    if (this.jumpBufferTimer > 0 && (this.onGround || this.coyoteTimer > 0)) {
      this.vy = this.jumpVelocity;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.isSliding = false;
      this.slideTimer = 0;
      this.fastFalling = false;
      if (audio) audio.playJump();
      return true;
    }
    return false;
  }

  startSlide(audio, fromKeyHold = false) {
    if (fromKeyHold) this.holdingDown = true;

    if (!this.onGround) {
      // Fast-fall mid-air straight into slide on touchdown
      this.fastFalling = true;
      this.vy = Math.max(this.vy, 760);
      return false;
    }

    if (!this.isSliding) {
      this.isSliding = true;
      this.slideTimer = 0.64;
      if (audio) audio.playSlide();
      return true;
    }
    this.slideTimer = Math.max(this.slideTimer, 0.35);
    return false;
  }

  stopHoldDown() {
    this.holdingDown = false;
  }

  update(dt, groundY, speed, obstacles, particles, audio) {
    this.groundY = groundY;
    this.runTime += dt * (speed / 430);

    if (this.coyoteTimer > 0) this.coyoteTimer -= dt;
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;
    if (this.postHitInvuln > 0) this.postHitInvuln -= dt;
    if (this.hoverRescueTimer > 0) this.hoverRescueTimer -= dt;

    // Power-up countdowns
    if (this.powerups.magnet > 0) this.powerups.magnet = Math.max(0, this.powerups.magnet - dt);
    if (this.powerups.doubleScore > 0) this.powerups.doubleScore = Math.max(0, this.powerups.doubleScore - dt);
    if (this.powerups.speedBoost > 0) this.powerups.speedBoost = Math.max(0, this.powerups.speedBoost - dt);
    if (this.powerups.invincible > 0) this.powerups.invincible = Math.max(0, this.powerups.invincible - dt);

    // Slide duration
    if (this.isSliding) {
      if (!this.holdingDown) {
        this.slideTimer -= dt;
        if (this.slideTimer <= 0) {
          this.isSliding = false;
        }
      } else {
        this.slideTimer = 0.25;
      }
      if (this.onGround && Math.random() < 0.7) {
        particles.emitSpark(this.x - 16, this.y - 4, '#00f5ff', -speed * 0.4, -35);
      }
    }

    const prevY = this.y;
    const hoverActive =
      this.powerups.speedBoost > 0 ||
      this.powerups.invincible > 0 ||
      this.hoverRescueTimer > 0;

    // Check if player is over an abyss gap
    const hb = this.getHitbox();
    const footLeft = hb.x + 6;
    const footRight = hb.x + hb.width - 6;
    const overGap = obstacles.some(
      (o) => o.type === 'gap' && footLeft >= o.x + 4 && footRight <= o.x + o.width - 4
    );

    if (this.onGround && overGap && !hoverActive) {
      this.onGround = false;
      this.coyoteTimer = 0.08;
    }

    // Apply gravity
    if (!this.onGround) {
      const gravMult = this.fastFalling ? 2.1 : 1;
      this.vy += this.gravity * gravMult * dt;
      this.y += this.vy * dt;
    }

    // Platform collision (landing from above)
    let landedOnPlatform = false;
    if (this.vy >= 0) {
      for (const o of obstacles) {
        if (o.type !== 'platform') continue;
        const horizontallyAligned = footRight > o.x + 4 && footLeft < o.x + o.width - 4;
        if (horizontallyAligned && prevY <= o.y + 10 && this.y >= o.y) {
          this.y = o.y;
          this.vy = 0;
          if (!this.onGround) {
            this.onGround = true;
            this.onTouchDown(particles, audio);
          }
          landedOnPlatform = true;
          break;
        }
      }
    }

    // Ground collision (unless falling inside a gap)
    if (!landedOnPlatform) {
      if (overGap && !hoverActive) {
        // Walked off edge or falling into gap
        if (this.y > groundY + 12) {
          this.onGround = false;
        }
      } else if (this.y >= groundY && prevY <= groundY + 18) {
        this.y = groundY;
        this.vy = 0;
        if (!this.onGround) {
          this.onGround = true;
          this.onTouchDown(particles, audio);
        }
      } else if (overGap && hoverActive && this.y >= groundY) {
        this.y = groundY;
        this.vy = 0;
        this.onGround = true;
      }
    }

    // Try buffered jump right after landing
    this.tryConsumeJump(audio);

    // Afterimages during speed boost or invincibility
    for (let i = this.afterimages.length - 1; i >= 0; i -= 1) {
      const img = this.afterimages[i];
      img.life -= dt;
      img.x -= speed * dt;
      if (img.life <= 0) this.afterimages.splice(i, 1);
    }

    if (this.powerups.speedBoost > 0 || this.powerups.invincible > 0) {
      this.afterimageCooldown -= dt;
      if (this.afterimageCooldown <= 0) {
        this.afterimageCooldown = 0.045;
        this.afterimages.push({
          x: this.x,
          y: this.y,
          isSliding: this.isSliding,
          life: 0.22,
          maxLife: 0.22,
        });
      }
    }
  }

  onTouchDown(particles, audio) {
    if (this.fastFalling) {
      this.fastFalling = false;
      this.isSliding = true;
      this.slideTimer = 0.6;
      if (audio) audio.playSlide();
      particles.emitBurst(this.x, this.y - 6, '#00f5ff', 10, 200, 3);
    } else if (audio) {
      audio.playLand();
    }
  }

  draw(ctx, skin, time) {
    // Draw afterimages first
    for (const img of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = (img.life / img.maxLife) * 0.35;
      this.drawRunnerBody(ctx, img.x, img.y, img.isSliding, skin, time, true);
      ctx.restore();
    }

    // Flicker during post-hit i-frames
    if (this.postHitInvuln > 0 && Math.floor(time * 22) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      this.drawRunnerBody(ctx, this.x, this.y, this.isSliding, skin, time, false);
      ctx.restore();
    } else {
      this.drawRunnerBody(ctx, this.x, this.y, this.isSliding, skin, time, false);
    }

    // Power-up auras
    const center = this.getCenter();

    if (this.powerups.magnet > 0) {
      ctx.save();
      ctx.strokeStyle = '#c77dff';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(time * 8);
      ctx.beginPath();
      ctx.arc(center.x, center.y, 48 + Math.sin(time * 6) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.powerups.shield) {
      ctx.save();
      const grad = ctx.createRadialGradient(center.x, center.y, 18, center.x, center.y, 52);
      grad.addColorStop(0, 'rgba(0, 245, 255, 0.04)');
      grad.addColorStop(0.8, 'rgba(0, 245, 255, 0.24)');
      grad.addColorStop(1, 'rgba(0, 245, 255, 0.72)');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#00f5ff';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#00f5ff';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(center.x, center.y, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (this.powerups.invincible > 0) {
      ctx.save();
      const hue = (time * 320) % 360;
      ctx.strokeStyle = `hsl(${hue}, 100%, 68%)`;
      ctx.lineWidth = 3;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(center.x, center.y, 52, time * 4, time * 4 + Math.PI * 1.65);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawRunnerBody(ctx, x, y, sliding, skin, time, silhouetteOnly) {
    ctx.save();
    let primary = skin.primary;
    let accent = skin.accent;
    if (skin.prismatic && !silhouetteOnly) {
      const hue = (time * 180) % 360;
      primary = `hsl(${hue}, 100%, 72%)`;
      accent = `hsl(${(hue + 90) % 360}, 100%, 62%)`;
    }

    ctx.shadowColor = primary;
    ctx.shadowBlur = silhouetteOnly ? 4 : 12;

    if (sliding) {
      // Aerodynamic cyber slide pose
      ctx.translate(x, y - 14);
      ctx.rotate(-0.28);

      // Rear leg extended
      ctx.strokeStyle = skin.secondary;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(6, 4);
      ctx.lineTo(28, 12);
      ctx.stroke();

      // Torso
      ctx.fillStyle = skin.secondary;
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-18, -10, 32, 18, 6);
      ctx.fill();
      ctx.stroke();

      // Glowing core stripe
      ctx.fillStyle = primary;
      ctx.fillRect(-10, -4, 16, 4);

      // Helmet
      ctx.fillStyle = skin.secondary;
      ctx.beginPath();
      ctx.arc(-16, -15, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Visor
      ctx.fillStyle = skin.visor;
      ctx.fillRect(-13, -18, 10, 5);
      ctx.restore();
      return;
    }

    // Running / Airborne pose
    const phase = this.onGround ? this.runTime * 11 : 0.7;
    const bob = this.onGround ? Math.abs(Math.sin(phase)) * -3.5 : 0;
    const lean = this.onGround ? 0.16 : this.vy < 0 ? 0.08 : 0.22;

    ctx.translate(x, y - 34 + bob);
    ctx.rotate(lean);

    const legA = this.onGround ? Math.sin(phase) * 0.75 : -0.55;
    const legB = this.onGround ? Math.sin(phase + Math.PI) * 0.75 : 0.65;

    // Back arm & back leg
    this.drawLimb(ctx, 0, 6, legB, 26, accent, primary);
    this.drawLimb(ctx, 0, -14, -legB * 0.7, 20, skin.secondary, accent);

    // Thruster pack
    ctx.fillStyle = '#0a122e';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.fillRect(-15, -16, 8, 22);
    ctx.strokeRect(-15, -16, 8, 22);

    // Jet flame
    if (!silhouetteOnly) {
      const flameLen = this.powerups.speedBoost > 0 ? 22 : 10 + Math.sin(time * 40) * 3;
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(-15, -8);
      ctx.lineTo(-15 - flameLen, -3);
      ctx.lineTo(-15, 2);
      ctx.closePath();
      ctx.fill();
    }

    // Torso armor
    ctx.fillStyle = skin.secondary;
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-8, -18, 18, 28, 6);
    ctx.fill();
    ctx.stroke();

    // Chest reactor line
    ctx.fillStyle = primary;
    ctx.fillRect(-2, -11, 8, 4);

    // Helmet
    ctx.fillStyle = skin.secondary;
    ctx.beginPath();
    ctx.arc(3, -28, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Neon visor
    ctx.fillStyle = skin.visor;
    ctx.fillRect(4, -32, 11, 5.5);

    // Front leg & front arm
    this.drawLimb(ctx, 1, 8, legA, 26, skin.secondary, primary);
    this.drawLimb(ctx, 2, -13, -legA * 0.75, 20, skin.secondary, primary);

    ctx.restore();
  }

  drawLimb(ctx, ox, oy, angle, length, fill, stroke) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(angle);
    ctx.strokeStyle = fill;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, length);
    ctx.stroke();

    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, length * 0.45);
    ctx.lineTo(0, length);
    ctx.stroke();
    ctx.restore();
  }
}