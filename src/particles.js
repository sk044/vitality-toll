const MAX_PARTICLES = 180;

function rand(min, max) {
  return min + Math.random() * (max - min);
}

export function createParticleSystem(canvas) {
  const ctx = canvas ? canvas.getContext('2d') : null;
  let width = 320;
  let height = 440;
  let particles = [];

  function resize() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, rect.width || 320);
    height = Math.max(1, rect.height || 440);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(p) {
    if (particles.length >= MAX_PARTICLES) {
      particles.shift();
    }
    particles.push(p);
  }

  function emit(effectName, origin) {
    const ox = origin ? origin.x : width * 0.52;
    const oy = origin ? origin.y : height * 0.31;

    switch (effectName) {
      case 'smoke':
        for (let i = 0; i < 16; i++) {
          spawn({
            kind: i % 4 === 0 ? 'ring' : 'puff',
            x: ox + rand(-10, 18),
            y: oy + rand(-6, 6),
            vx: rand(-18, 28),
            vy: rand(-62, -26),
            size: rand(7, 15),
            grow: rand(12, 24),
            life: 0,
            maxLife: rand(0.95, 1.75),
            color: i % 3 === 0 ? '#9ca3af' : '#64748b',
          });
        }
        break;
      case 'vapor':
        for (let i = 0; i < 18; i++) {
          spawn({
            kind: 'puff',
            x: ox + rand(-12, 16),
            y: oy + rand(-6, 6),
            vx: rand(-35, 35),
            vy: rand(-55, -20),
            size: rand(10, 20),
            grow: rand(18, 30),
            life: 0,
            maxLife: rand(0.8, 1.4),
            color: '#93c5fd',
          });
        }
        break;
      case 'gulp':
      case 'shot': {
        const count = effectName === 'shot' ? 20 : 14;
        for (let i = 0; i < count; i++) {
          spawn({
            kind: i % 3 === 0 ? 'star' : 'bubble',
            x: width * 0.5 + rand(-34, 34),
            y: height * 0.24 + rand(-16, 20),
            vx: rand(-48, 48),
            vy: rand(-75, -18),
            size: rand(4, 9),
            grow: 0,
            life: 0,
            maxLife: rand(0.75, 1.35),
            color: effectName === 'shot' ? '#fb923c' : '#fbbf24',
          });
        }
        break;
      }
      case 'crunch':
        for (let i = 0; i < 18; i++) {
          spawn({
            kind: 'crumb',
            x: ox + rand(-14, 14),
            y: oy + rand(-6, 10),
            vx: rand(-70, 70),
            vy: rand(-60, 10),
            gravity: 170,
            size: rand(3, 6),
            grow: 0,
            life: 0,
            maxLife: rand(0.6, 1.1),
            color: i % 2 === 0 ? '#f59e0b' : '#b45309',
          });
        }
        break;
      case 'fizz':
        for (let i = 0; i < 20; i++) {
          spawn({
            kind: 'spark',
            x: width * 0.5 + rand(-28, 28),
            y: height * 0.38 + rand(-35, 35),
            vx: rand(-95, 95),
            vy: rand(-95, 65),
            size: rand(2.5, 5),
            grow: 0,
            life: 0,
            maxLife: rand(0.4, 0.8),
            color: i % 2 === 0 ? '#fde047' : '#38bdf8',
          });
        }
        break;
      case 'yawn':
      case 'slump':
        for (let i = 0; i < 6; i++) {
          spawn({
            kind: 'text',
            text: effectName === 'yawn' ? 'Z' : '…',
            x: width * 0.56 + rand(-14, 24),
            y: height * 0.2 + rand(-10, 14),
            vx: rand(6, 22),
            vy: rand(-46, -24),
            size: rand(13, 20),
            grow: 4,
            life: 0,
            maxLife: rand(1.0, 1.6),
            color: '#a78bfa',
          });
        }
        break;
      case 'heal':
        for (let i = 0; i < 18; i++) {
          spawn({
            kind: i % 3 === 0 ? 'plus' : 'bubble',
            x: width * 0.5 + rand(-48, 48),
            y: height * 0.58 + rand(-60, 40),
            vx: rand(-18, 18),
            vy: rand(-75, -30),
            size: rand(4, 9),
            grow: 0,
            life: 0,
            maxLife: rand(0.8, 1.4),
            color: i % 2 === 0 ? '#34d399' : '#38bdf8',
          });
        }
        break;
      default:
        break;
    }
  }

  function step(dt) {
    if (!ctx) return;
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    ctx.clearRect(0, 0, width, height);

    const alive = [];
    for (const p of particles) {
      p.life += safeDt;
      if (p.life >= p.maxLife) continue;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      if (p.gravity) p.vy += p.gravity * safeDt;
      p.size += (p.grow || 0) * safeDt;

      const progress = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - progress);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;

      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'puff') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'bubble') {
        ctx.strokeStyle = p.color;
        ctx.fillStyle = p.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'star') {
        ctx.fillStyle = p.color;
        ctx.font = `bold ${Math.round(p.size * 2)}px system-ui, sans-serif`;
        ctx.fillText('✦', p.x, p.y);
      } else if (p.kind === 'plus') {
        ctx.fillStyle = p.color;
        ctx.font = `bold ${Math.round(p.size * 2)}px system-ui, sans-serif`;
        ctx.fillText('+', p.x, p.y);
      } else if (p.kind === 'text') {
        ctx.fillStyle = p.color;
        ctx.font = `700 ${Math.round(p.size)}px system-ui, sans-serif`;
        ctx.fillText(p.text, p.x, p.y);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.restore();
      alive.push(p);
    }
    particles = alive;
  }

  function clear() {
    particles = [];
    if (ctx) ctx.clearRect(0, 0, width, height);
  }

  return {
    resize,
    emit,
    step,
    clear,
    count() {
      return particles.length;
    },
  };
}
