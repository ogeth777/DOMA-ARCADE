export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.popups = [];
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.popups.length = 0;
  }

  emitBurst(x, y, color, count = 14, speed = 260, size = 4) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 40,
        life: 0.32 + Math.random() * 0.36,
        maxLife: 0.68,
        size: size * (0.6 + Math.random() * 0.8),
        color,
        gravity: 650,
      });
    }
  }

  emitSpark(x, y, color, vxBase = -180, vyBase = -60) {
    this.particles.push({
      x,
      y,
      vx: vxBase + (Math.random() - 0.5) * 90,
      vy: vyBase + (Math.random() - 0.5) * 80,
      life: 0.22 + Math.random() * 0.2,
      maxLife: 0.42,
      size: 2.5 + Math.random() * 2.5,
      color,
      gravity: 420,
    });
  }

  emitRing(x, y, color, maxRadius = 70) {
    this.rings.push({
      x,
      y,
      radius: 8,
      maxRadius,
      life: 0.36,
      maxLife: 0.36,
      color,
    });
  }

  addPopup(x, y, text, color = '#00f5ff') {
    this.popups.push({
      x,
      y,
      vy: -68,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  update(dt, worldScrollSpeed) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += (p.vx - worldScrollSpeed * 0.25) * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const progress = 1 - r.life / r.maxLife;
      r.radius = 8 + (r.maxRadius - 8) * progress;
    }

    for (let i = this.popups.length - 1; i >= 0; i -= 1) {
      const pop = this.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= 0.96;
    }
  }

  draw(ctx) {
    ctx.save();
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    }

    for (const r of this.rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
      ctx.shadowColor = r.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    ctx.textAlign = 'center';
    ctx.font = '800 15px "Cascadia Code", monospace';
    for (const pop of this.popups) {
      const alpha = Math.max(0, pop.life / pop.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pop.color;
      ctx.shadowColor = pop.color;
      ctx.shadowBlur = 8;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();
  }
}