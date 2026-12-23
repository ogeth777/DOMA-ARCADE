export const ENVIRONMENTS = [
  {
    name: 'SECTOR 01 // CYBER GRID',
    minDistance: 0,
    skyTop: '#04081a',
    skyBottom: '#0c1b44',
    accent: '#00f5ff',
    secondary: '#2979ff',
    grid: 'rgba(0, 245, 255, 0.22)',
  },
  {
    name: 'SECTOR 02 // NEON SPIRE',
    minDistance: 500,
    skyTop: '#08051c',
    skyBottom: '#1c1046',
    accent: '#38bdf8',
    secondary: '#9d4edd',
    grid: 'rgba(157, 78, 221, 0.25)',
  },
  {
    name: 'SECTOR 03 // QUANTUM CORE',
    minDistance: 1200,
    skyTop: '#100422',
    skyBottom: '#2d0b4e',
    accent: '#e879f9',
    secondary: '#00f5ff',
    grid: 'rgba(232, 121, 249, 0.26)',
  },
  {
    name: 'SECTOR 04 // SINGULARITY VOID',
    minDistance: 2200,
    skyTop: '#050510',
    skyBottom: '#122245',
    accent: '#ffd166',
    secondary: '#00f5ff',
    grid: 'rgba(255, 209, 102, 0.24)',
  },
];

export class BackgroundRenderer {
  constructor() {
    this.stars = Array.from({ length: 65 }, (_, idx) => ({
      nx: (idx * 97) % 1000 / 1000,
      ny: ((idx * 173) % 1000) / 1000,
      size: 1 + (idx % 3) * 0.7,
      speed: 0.04 + (idx % 5) * 0.015,
      twinkle: idx * 0.7,
    }));

    this.farBuildings = Array.from({ length: 14 }, (_, idx) => ({
      width: 65 + (idx % 4) * 28,
      height: 110 + ((idx * 53) % 150),
      gap: 20 + (idx % 3) * 18,
      spire: idx % 3 === 0,
    }));

    this.midBuildings = Array.from({ length: 16 }, (_, idx) => ({
      width: 48 + (idx % 3) * 24,
      height: 75 + ((idx * 37) % 115),
      gap: 16 + (idx % 4) * 14,
      windows: 2 + (idx % 3),
    }));

    this.scrollFar = 0;
    this.scrollMid = 0;
    this.scrollTrack = 0;
    this.scrollPillar = 0;
    this.currentZoneIndex = 0;
  }

  reset() {
    this.scrollFar = 0;
    this.scrollMid = 0;
    this.scrollTrack = 0;
    this.scrollPillar = 0;
    this.currentZoneIndex = 0;
  }

  getEnvironment(distance) {
    let idx = 0;
    for (let i = ENVIRONMENTS.length - 1; i >= 0; i -= 1) {
      if (distance >= ENVIRONMENTS[i].minDistance) {
        idx = i;
        break;
      }
    }
    const zoneChanged = idx !== this.currentZoneIndex;
    this.currentZoneIndex = idx;
    return { env: ENVIRONMENTS[idx], zoneChanged };
  }

  update(dt, speed) {
    this.scrollFar += speed * 0.12 * dt;
    this.scrollMid += speed * 0.28 * dt;
    this.scrollTrack += speed * dt;
    this.scrollPillar += speed * 0.55 * dt;
  }

  draw(ctx, worldWidth, worldHeight, groundY, time, distance, obstacles) {
    const { env } = this.getEnvironment(distance);

    // 1. Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, env.skyTop);
    skyGrad.addColorStop(1, env.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, worldWidth, groundY);

    // 2. Orbital DOMA Ring / Horizon Sun
    const orbX = worldWidth * 0.72;
    const orbY = groundY - 190;
    const orbRadius = 92;

    const halo = ctx.createRadialGradient(orbX, orbY, 10, orbX, orbY, orbRadius * 2.2);
    halo.addColorStop(0, `${env.accent}33`);
    halo.addColorStop(0.5, `${env.secondary}18`);
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbRadius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = `${env.accent}66`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `${env.secondary}88`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(orbX, orbY, orbRadius * 1.45, orbRadius * 0.28, -0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3. Stars & Data Dust
    ctx.save();
    for (const s of this.stars) {
      const sx = ((s.nx * worldWidth - this.scrollFar * s.speed * 4) % worldWidth + worldWidth) % worldWidth;
      const sy = s.ny * (groundY - 70) + 18;
      const pulse = 0.4 + 0.6 * Math.sin(time * 2.2 + s.twinkle);
      ctx.globalAlpha = pulse * 0.75;
      ctx.fillStyle = s.size > 1.8 ? env.accent : '#dbeafe';
      ctx.fillRect(sx, sy, s.size, s.size);
    }
    ctx.restore();

    // 4. Far Skyline
    this.drawSkyline(ctx, this.farBuildings, this.scrollFar, worldWidth, groundY, '#09112b', `${env.secondary}44`, false);

    // 5. Midground Neon Skyline
    this.drawSkyline(ctx, this.midBuildings, this.scrollMid, worldWidth, groundY, '#0d193d', env.accent, true);

    // 6. Foreground Passing Cyber Pylons
    const pylonSpacing = 340;
    const offset = this.scrollPillar % pylonSpacing;
    ctx.save();
    for (let x = -offset; x < worldWidth + pylonSpacing; x += pylonSpacing) {
      ctx.fillStyle = 'rgba(10, 18, 44, 0.72)';
      ctx.fillRect(x, groundY - 220, 10, 220);
      ctx.fillStyle = env.accent;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x + 3, groundY - 210, 4, 48);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // 7. Ground & Cyber Abyss Gaps
    this.drawGround(ctx, worldWidth, worldHeight, groundY, env, obstacles);
  }

  drawSkyline(ctx, buildings, scroll, worldWidth, groundY, fill, neonColor, withWindows) {
    let totalSpan = 0;
    for (const b of buildings) totalSpan += b.width + b.gap;
    let startX = -(scroll % totalSpan);

    ctx.save();
    while (startX < worldWidth + totalSpan) {
      let cursor = startX;
      for (const b of buildings) {
        if (cursor + b.width >= -20 && cursor <= worldWidth + 20) {
          const topY = groundY - b.height;
          ctx.fillStyle = fill;
          ctx.fillRect(cursor, topY, b.width, b.height);

          ctx.fillStyle = neonColor;
          ctx.globalAlpha = withWindows ? 0.5 : 0.3;
          ctx.fillRect(cursor, topY, b.width, 2);

          if (b.spire) {
            ctx.fillRect(cursor + b.width * 0.5 - 1, topY - 26, 2, 26);
          }

          if (withWindows) {
            ctx.globalAlpha = 0.32;
            const cols = b.windows;
            const cellW = 5;
            const stepX = (b.width - 12) / Math.max(1, cols);
            for (let c = 0; c < cols; c += 1) {
              for (let wy = topY + 14; wy < groundY - 22; wy += 18) {
                ctx.fillRect(cursor + 6 + c * stepX, wy, cellW, 8);
              }
            }
          }
          ctx.globalAlpha = 1;
        }
        cursor += b.width + b.gap;
      }
      startX += totalSpan;
    }
    ctx.restore();
  }

  drawGround(ctx, worldWidth, worldHeight, groundY, env, obstacles) {
    const gaps = obstacles.filter((o) => o.type === 'gap');
    const segments = [];
    let cursor = 0;

    const sortedGaps = [...gaps].sort((a, b) => a.x - b.x);
    for (const gap of sortedGaps) {
      const gx = Math.max(0, gap.x);
      const gxEnd = Math.min(worldWidth, gap.x + gap.width);
      if (gx > cursor) {
        segments.push([cursor, gx]);
      }
      cursor = Math.max(cursor, gxEnd);
    }
    if (cursor < worldWidth) {
      segments.push([cursor, worldWidth]);
    }

    // Abyss void glow inside gaps
    for (const gap of sortedGaps) {
      if (gap.x + gap.width < 0 || gap.x > worldWidth) continue;
      const voidGrad = ctx.createLinearGradient(0, groundY, 0, worldHeight);
      voidGrad.addColorStop(0, '#02030a');
      voidGrad.addColorStop(1, 'rgba(255, 42, 109, 0.25)');
      ctx.fillStyle = voidGrad;
      ctx.fillRect(gap.x, groundY, gap.width, worldHeight - groundY);

      // Edge hazard laser strips
      ctx.fillStyle = '#ff2a6d';
      ctx.fillRect(gap.x - 3, groundY, 3, 28);
      ctx.fillRect(gap.x + gap.width, groundY, 3, 28);
    }

    // Solid cyber ground segments
    for (const [start, end] of segments) {
      const segW = end - start;
      const floorGrad = ctx.createLinearGradient(0, groundY, 0, worldHeight);
      floorGrad.addColorStop(0, '#0a1333');
      floorGrad.addColorStop(0.25, '#060b20');
      floorGrad.addColorStop(1, '#030510');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(start, groundY, segW, worldHeight - groundY);

      // Clip perspective grid to ground segment
      ctx.save();
      ctx.beginPath();
      ctx.rect(start, groundY, segW, worldHeight - groundY);
      ctx.clip();

      ctx.strokeStyle = env.grid;
      ctx.lineWidth = 1;
      for (let row = 1; row <= 4; row += 1) {
        const y = groundY + row * row * 8;
        ctx.beginPath();
        ctx.moveTo(start, y);
        ctx.lineTo(end, y);
        ctx.stroke();
      }

      const gridStep = 64;
      const gxOffset = this.scrollTrack % gridStep;
      for (let gx = -gxOffset; gx < worldWidth + gridStep; gx += gridStep) {
        ctx.beginPath();
        ctx.moveTo(gx, groundY);
        ctx.lineTo(gx - 55, worldHeight);
        ctx.stroke();
      }

      // Top glowing neon track rail
      ctx.fillStyle = env.accent;
      ctx.shadowColor = env.accent;
      ctx.shadowBlur = 14;
      ctx.fillRect(start, groundY, segW, 4);
      ctx.restore();
    }
  }
}