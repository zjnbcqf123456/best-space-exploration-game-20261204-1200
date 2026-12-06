// All drawing: the star system, the ship, the HUD (fuel, hull, ore, data,
// credits, survey progress), the discovery log, and the title, pause, mission
// complete and lost screens. One canvas, one logical 1280x720 field, scaled to
// the window. The renderer only reads state; it never changes it.
import { FIELD, FONT, PALETTE, SHIP, STATION, TITLE_FONT, ORE_GOAL } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_WON = 4;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    for (let i = 0; i < 70 + layer * 40; i += 1) {
      stars.push({
        x: ((i * 7919 + layer * 104729) % 1280) / 1,
        y: ((i * 104729 + layer * 7919) % 720) / 1,
        r: 0.6 + layer * 0.45 + ((i * 37) % 10) / 18,
        tw: ((i * 13) % 100) / 100,
        layer,
      });
    }
  }

  function fit() {
    const scale = Math.min(canvas.clientWidth / FIELD.width, canvas.clientHeight / FIELD.height);
    const w = Math.floor(FIELD.width * scale);
    const h = Math.floor(FIELD.height * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
  }

  function bar(x, y, w, h, fraction, colour, label, value) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = colour;
    ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, fraction))), h - 2);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 6, y + h / 2 + 0.5);
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 6, y + h / 2 + 0.5);
  }

  function drawBackground(time) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.backdropTop);
    g.addColorStop(1, PALETTE.backdropBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const nebA = ctx.createRadialGradient(300, 160, 10, 300, 160, 320);
    nebA.addColorStop(0, PALETTE.nebulaA);
    nebA.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = nebA;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const nebB = ctx.createRadialGradient(1050, 560, 10, 1050, 560, 300);
    nebB.addColorStop(0, PALETTE.nebulaB);
    nebB.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = nebB;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of stars) {
      const alpha = 0.45 + 0.55 * Math.abs(Math.sin(time * 0.7 + star.tw * 6.28));
      ctx.globalAlpha = alpha * (0.5 + star.layer * 0.25);
      ctx.fillStyle = '#dfeaff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSun(time) {
    const cx = FIELD.width / 2;
    const cy = FIELD.height / 2;
    const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 120);
    glow.addColorStop(0, PALETTE.sunGlow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 120, 0, Math.PI * 2);
    ctx.fill();
    const core = ctx.createRadialGradient(cx - 6, cy - 6, 2, cx, cy, 34);
    core.addColorStop(0, '#fff6d8');
    core.addColorStop(0.6, PALETTE.sunCore);
    core.addColorStop(1, '#ff9a3c');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('HELIOS', cx + 48, cy + 4);
    void time;
  }

  function drawPlanet(planet, time) {
    const g = ctx.createRadialGradient(
      planet.x - planet.radius * 0.35, planet.y - planet.radius * 0.35, planet.radius * 0.1,
      planet.x, planet.y, planet.radius,
    );
    g.addColorStop(0, planet.base);
    g.addColorStop(1, planet.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    // Night side: a soft shadow on the far side from the sun.
    const sunAngle = Math.atan2(planet.y - FIELD.height / 2, planet.x - FIELD.width / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius, sunAngle - Math.PI / 2, sunAngle + Math.PI / 2);
    ctx.fill();
    if (planet.ring) {
      ctx.strokeStyle = 'rgba(230, 210, 170, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(planet.x, planet.y, planet.radius * 1.8, planet.radius * 0.45, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Surveyed worlds wear a gold ring; a world being scanned shows its progress arc.
    if (planet.surveyed) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, planet.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (planet.scanProgress > 0) {
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, planet.radius + 6, -Math.PI / 2, -Math.PI / 2 + planet.scanProgress * Math.PI * 2);
      ctx.stroke();
    }
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = planet.surveyed ? PALETTE.gold : PALETTE.text;
    ctx.fillText(planet.surveyed ? `✓ ${planet.name}` : planet.name, planet.x, planet.y - planet.radius - 12);
    ctx.font = `10px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(planet.surveyed ? `ORE ${Math.floor(planet.oreLeft)}` : planet.kind, planet.x, planet.y + planet.radius + 14);
    void time;
  }

  function drawStation(time) {
    const blink = Math.sin(time * 3) > 0;
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(STATION.x, STATION.y, STATION.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(110,193,255,0.4)';
    ctx.beginPath();
    ctx.arc(STATION.x, STATION.y, STATION.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(STATION.x - 16, STATION.y - 6, 32, 12);
    ctx.fillStyle = blink ? PALETTE.good : PALETTE.warn;
    ctx.beginPath();
    ctx.arc(STATION.x, STATION.y - 12, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('ORBITAL GATE', STATION.x, STATION.y + STATION.radius + 14);
    ctx.font = `10px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('DOCK TO REFUEL + SELL ORE', STATION.x, STATION.y + STATION.radius + 28);
  }

  function drawAsteroids(state) {
    for (const rock of state.asteroids) {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.rot);
      ctx.fillStyle = '#8b93a3';
      ctx.strokeStyle = '#5b6373';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const points = 7;
      for (let i = 0; i < points; i += 1) {
        const a = (i / points) * Math.PI * 2;
        const r = rock.radius * (0.75 + 0.25 * Math.sin(rock.seed + i * 2.4));
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawShip(state) {
    const ship = state.ship;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      const flicker = 12 + Math.random() * 8;
      ctx.fillStyle = PALETTE.flame;
      ctx.beginPath();
      ctx.moveTo(-SHIP.radius, 5);
      ctx.lineTo(-SHIP.radius - flicker, 0);
      ctx.lineTo(-SHIP.radius, -5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = ship.invulnerable > 0 && Math.floor(ship.invulnerable * 12) % 2 === 0 ? 'rgba(232,244,255,0.4)' : PALETTE.ship;
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(SHIP.radius + 4, 0);
    ctx.lineTo(-SHIP.radius, 8);
    ctx.lineTo(-SHIP.radius * 0.5, 0);
    ctx.lineTo(-SHIP.radius, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawTarget(target) {
    if (target === null) return;
    ctx.strokeStyle = 'rgba(110,193,255,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(target.x, target.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(target.x - 15, target.y);
    ctx.lineTo(target.x - 5, target.y);
    ctx.moveTo(target.x + 5, target.y);
    ctx.lineTo(target.x + 15, target.y);
    ctx.moveTo(target.x, target.y - 15);
    ctx.lineTo(target.x, target.y - 5);
    ctx.moveTo(target.x, target.y + 5);
    ctx.lineTo(target.x, target.y + 15);
    ctx.stroke();
  }

  function drawHud(state, score) {
    const ship = state.ship;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 46);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(0, 46.5);
    ctx.lineTo(FIELD.width, 46.5);
    ctx.stroke();
    const fuelColour = ship.fuel > 30 ? PALETTE.good : ship.fuel > 12 ? PALETTE.warn : PALETTE.bad;
    const hullColour = ship.hull > 50 ? PALETTE.good : ship.hull > 25 ? PALETTE.warn : PALETTE.bad;
    bar(14, 12, 210, 22, ship.fuel / SHIP.fuelMax, fuelColour, 'FUEL', `${Math.ceil(ship.fuel)}`);
    bar(238, 12, 210, 22, ship.hull / SHIP.hullMax, hullColour, 'HULL', `${Math.ceil(ship.hull)}`);
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`⛏ ORE ${Math.floor(ship.ore)}/${SHIP.oreCap}`, 470, 23);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText(`◈ DATA ${ship.data}`, 620, 23);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`₡ ${ship.credits}`, 750, 23);
    ctx.fillStyle = state.surveyedCount === 6 ? PALETTE.gold : PALETTE.text;
    ctx.fillText(`◎ SURVEY ${state.surveyedCount}/6`, 850, 23);
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE ${score}`, FIELD.width - 14, 23);
    // Objective line under the bar.
    ctx.textAlign = 'left';
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = state.surveyedCount === 6 ? PALETTE.gold : PALETTE.accent;
    const objective = state.surveyedCount < 6
      ? `MISSION: survey ${6 - state.surveyedCount} more world${state.surveyedCount === 5 ? '' : 's'}, then deliver ${Math.max(0, ORE_GOAL - state.deliveredOre)} ore`
      : `MISSION: deliver ${Math.max(0, ORE_GOAL - state.deliveredOre)} more ore to Orbital Gate`;
    ctx.fillText(objective, 14, 64);
  }

  function drawLog(state) {
    const width = 390;
    const x = FIELD.width - width - 12;
    const y = 76;
    const height = 22 + state.log.length * 17 + 8;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(x + 0.5, y + 0.5, width, height);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('— EXPEDITION LOG —', x + 10, y + 15);
    ctx.font = `11px ${FONT}`;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    state.log.forEach((entry, i) => {
      ctx.fillStyle = i === state.log.length - 1 ? PALETTE.text : PALETTE.muted;
      ctx.fillText(`${entry.time}  ${entry.text}`, x + 10, y + 34 + i * 17);
    });
    ctx.restore();
  }

  function drawHint(state, nearest) {
    ctx.font = `11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    const near = nearest;
    let hint = 'WASD / arrows: thrust · Click: autopilot · Hold SPACE near a world: scan / mine';
    if (near && near.gap < SHIP.scanRange && !near.planet.surveyed) hint = `HOLD SPACE — scanning ${near.planet.name}… ${Math.floor(near.planet.scanProgress * 100)}%`;
    else if (near && near.gap < SHIP.scanRange && near.planet.surveyed && near.planet.oreLeft > 0) hint = `HOLD SPACE — mining ${near.planet.name} ore (${Math.floor(near.planet.oreLeft)} left)`;
    else if (state.ship.docked) hint = 'DOCKED — refuelling and selling ore. Thrust to undock.';
    ctx.fillText(hint, 14, FIELD.height - 12);
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(4, 8, 16, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = `bold 54px ${TITLE_FONT}`;
    ctx.fillText(title, FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `17px ${FONT}`;
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 300 + i * 30));
  }

  function draw(state, screen, best, score, target, nearest) {
    fit();
    const time = state.elapsed;
    drawBackground(time);
    // Orbit rings.
    ctx.strokeStyle = PALETTE.orbit;
    ctx.lineWidth = 1;
    for (const planet of state.planets) {
      ctx.beginPath();
      ctx.ellipse(FIELD.width / 2, FIELD.height / 2, planet.rx, planet.ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawSun(time);
    drawStation(time);
    for (const planet of state.planets) drawPlanet(planet, time);
    drawAsteroids(state);
    if (screen === SCREEN_TITLE) {
      drawShip(state);
      drawHud(state, score);
      overlay('STARFALL EXPEDITION', [
        'Chart the Helios system: survey all 6 worlds, mine 60 ore, bring it home.',
        'WASD / arrows to fly · click to set a course · hold SPACE to scan and mine',
        'Dock at Orbital Gate to refuel and sell ore · mind the asteroid belt',
        '',
        'Press SPACE or click to launch',
      ], PALETTE.accent);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `13px ${FONT}`;
      if (best > 0) ctx.fillText(`BEST SCORE ${best}`, FIELD.width / 2, 470);
      return;
    }
    drawTarget(target);
    drawShip(state);
    drawHud(state, score);
    drawLog(state);
    drawHint(state, nearest);
    if (screen === SCREEN_PAUSED) {
      overlay('PAUSED', ['The expedition waits.', 'Press P or SPACE to resume'], PALETTE.muted);
    } else if (screen === SCREEN_OVER) {
      overlay('EXPEDITION LOST', [
        state.lostReason,
        `Surveyed ${state.surveyedCount}/6 worlds · delivered ${state.deliveredOre} ore · score ${score}`,
        '',
        'Press SPACE to fly again',
      ], PALETTE.bad);
    } else if (screen === SCREEN_WON) {
      const minutes = Math.floor(state.wonAt / 60);
      const seconds = Math.floor(state.wonAt % 60);
      overlay('MISSION COMPLETE', [
        `All 6 worlds surveyed · ${state.deliveredOre} ore delivered in ${minutes}:${String(seconds).padStart(2, '0')}`,
        `Credits ${state.ship.credits} · Data ${state.ship.data} · Final score ${score}`,
        best > 0 ? `Best score ${best}` : '',
        '',
        'The Helios system is charted. Press SPACE to fly again.',
      ], PALETTE.gold);
    }
  }

  return { draw };
}
