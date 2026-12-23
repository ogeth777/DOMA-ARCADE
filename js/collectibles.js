export const POWERUP_TYPES = [
  { type: 'shield', label: 'SHIELD', glyph: 'S', color: '#00f5ff' },
  { type: 'magnet', label: 'MAGNET', glyph: 'M', color: '#c77dff' },
  { type: 'doubleScore', label: '2X SCORE', glyph: '2X', color: '#ffd166' },
  { type: 'speedBoost', label: 'BOOST', glyph: '>>', color: '#38bdf8' },
  { type: 'invincible', label: 'PHASE', glyph: '★', color: '#ffffff' },
];

export class CollectibleManager {
  constructor() {
    this.items = [];
  }

  reset() {
    this.items = [];
  }

  spawnLine(startX, y, count, spacing) {
    for (let i = 0; i < count; i += 1) {
      this.items.push({
        kind: 'coin',
        x: startX + i * spacing,
        y,
        radius: 11,
        phase: i * 0.4,
        collected: false,
      });
    }
  }

  spawnArc(centerX, peakY, count, spacing) {
    const half = (count - 1) * 0.5;
    for (let i = 0; i < count; i += 1) {
      const dx = (i - half) * spacing;
      const arch = Math.pow((i - half) / Math.max(1, half), 2) * 32;
      this.items.push({
        kind: 'coin',
        x: centerX + dx,
        y: peakY + arch,
        radius: 11,
        phase: i * 0.5,
        collected: false,
      });
    }
  }

  spawnDoma(x, y) {
    this.items.push({
      kind: 'doma',
      x,
      y,
      radius: 15,
      phase: Math.random() * Math.PI * 2,
      collected: false,
    });
  }

  spawnPowerup(x, y) {
    const def = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    this.items.push({
      kind: 'powerup',
      powerType: def.type,
      label: def.label,
      glyph: def.glyph,
      color: def.color,
      x,
      y,
      radius: 17,
      phase: Math.random() * Math.PI * 2,
      collected: false,
    });
  }

  update(dt, speed, player) {
    const center = player.getCenter();
    const magnetOn = player.powerups.magnet > 0;
    const magnetRange = 240;

    for (let i = this.items.length - 1; i >= 0; i -= 1) {
      const item = this.items[i];
      if (item.collected) {
        this.items.splice(i, 1);
        continue;
      }

      item.x -= speed * dt;

      if (magnetOn && (item.kind === 'coin' || item.kind === 'doma')) {
        const dx = center.x - item.x;
        const dy = center.y - item.y;
        const dist = Math.hypot(dx, dy);
        if (dist < magnetRange && dist > 1) {
          const pull = 760 * dt;
          item.x += (dx / dist) * pull;
          item.y += (dy / dist) * pull;
        }
      }

      if (item.x + 50 < 0) {
        this.items.splice(i, 1);
      }
    }
  }

  draw(ctx, time) {
    for (const item of this.items) {
      if (item.collected) continue;
      const bob = Math.sin(time * 5 + item.phase) * 4;
      const y = item.y + bob;

      ctx.save();
      if (item.kind === 'coin') {
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(item.x, y, item.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#fff3b0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(item.x, y, item.radius - 3.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (item.kind === 'doma') {
        ctx.translate(item.x, y);
        ctx.rotate(Math.sin(time * 3 + item.phase) * 0.25);
        ctx.shadowColor = '#00f5ff';
        ctx.shadowBlur = 16;

        const grad = ctx.createLinearGradient(0, -15, 0, 15);
        grad.addColorStop(0, '#00f5ff');
        grad.addColorStop(1, '#9d4edd');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;

        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.lineTo(12, 0);
        ctx.lineTo(0, 15);
        ctx.lineTo(-12, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (item.kind === 'powerup') {
        const pulse = 1 + 0.08 * Math.sin(time * 6 + item.phase);
        ctx.translate(item.x, y);
        ctx.scale(pulse, pulse);

        ctx.shadowColor = item.color;
        ctx.shadowBlur = 16;
        ctx.fillStyle = 'rgba(7, 13, 34, 0.9)';
        ctx.strokeStyle = item.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = item.color;
        ctx.font = '900 12px "Cascadia Code", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.glyph, 0, 1);
      }
      ctx.restore();
    }
  }
}