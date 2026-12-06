// The game's rules and state, with no drawing and no browser in it: the ship's
// Newtonian flight, the planets on their orbits, scanning and mining, docking and
// delivery at the station, the asteroid belt, the discovery log, and the win/lose
// conditions. step() advances one fixed step and returns what happened as bit flags,
// so the caller can react without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns.
import { ASTEROIDS, FIELD, ORE_GOAL, ORE_PRICE, PLANETS, SHIP, STATION } from './config.js';

export const EVENT_SURVEYED = 1;
export const EVENT_MINED = 2;
export const EVENT_DELIVERED = 4;
export const EVENT_HIT = 8;
export const EVENT_WON = 16;
export const EVENT_LOST = 32;
export const EVENT_DOCKED = 64;

/** How many log lines the expedition keeps. */
export const LOG_MAX = 6;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const ship = {
    x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: SHIP.fuelMax, hull: SHIP.hullMax, ore: 0, data: 0, credits: 0,
    invulnerable: 0, thrusting: false, docked: false,
  };
  const planets = PLANETS.map((def) => ({
    ...def, x: 0, y: 0, surveyed: false, scanProgress: 0, oreLeft: def.ore,
  }));
  const asteroids = [];
  for (let index = 0; index < ASTEROIDS.count; index += 1) {
    asteroids.push({ angle: 0, radius: 0, rx: 0, ry: 0, x: 0, y: 0, spin: 0, rot: 0, seed: 0 });
  }
  const log = [];
  const state = {
    ship, planets, asteroids, log,
    elapsed: 0, surveyedCount: 0, deliveredOre: 0, minedTotal: 0,
    status: 'playing', lostReason: '', wonAt: 0,
  };

  function addLog(text) {
    const minutes = Math.floor(state.elapsed / 60);
    const seconds = Math.floor(state.elapsed % 60);
    log.push({ time: `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`, text });
    while (log.length > LOG_MAX) log.shift();
  }

  function planetPosition(planet) {
    const cx = FIELD.width / 2;
    const cy = FIELD.height / 2;
    return { x: cx + planet.rx * Math.cos(planet.angle), y: cy + planet.ry * Math.sin(planet.angle) };
  }

  function reset() {
    ship.x = STATION.x + 115;
    ship.y = STATION.y - 60;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.fuel = SHIP.fuelMax;
    ship.hull = SHIP.hullMax;
    ship.ore = 0;
    ship.data = 0;
    ship.credits = 0;
    ship.invulnerable = 0;
    ship.thrusting = false;
    ship.docked = false;
    for (const planet of planets) {
      planet.surveyed = false;
      planet.scanProgress = 0;
      planet.oreLeft = planet.ore;
    }
    for (const asteroid of asteroids) {
      asteroid.angle = random() * Math.PI * 2;
      asteroid.radius = ASTEROIDS.radiusMin + random() * (ASTEROIDS.radiusMax - ASTEROIDS.radiusMin);
      asteroid.rx = ASTEROIDS.beltRx + (random() - 0.5) * 44;
      asteroid.ry = ASTEROIDS.beltRy + (random() - 0.5) * 30;
      asteroid.spin = (random() - 0.5) * 1.2;
      asteroid.rot = random() * Math.PI * 2;
      asteroid.seed = random() * 100;
    }
    log.length = 0;
    state.elapsed = 0;
    state.surveyedCount = 0;
    state.deliveredOre = 0;
    state.minedTotal = 0;
    state.status = 'playing';
    state.lostReason = '';
    state.wonAt = 0;
    addLog('Expedition launched from Orbital Gate.');
    addLog('Mission: survey 6 worlds, deliver 60 ore.');
  }

  function nearestPlanet() {
    let best = null;
    let bestDistance = Infinity;
    for (const planet of planets) {
      const d = distance(ship.x, ship.y, planet.x, planet.y) - planet.radius;
      if (d < bestDistance) {
        bestDistance = d;
        best = planet;
      }
    }
    return { planet: best, gap: bestDistance };
  }

  function dock() {
    const d = distance(ship.x, ship.y, STATION.x, STATION.y);
    return d < STATION.radius + SHIP.dockRange;
  }

  function score() {
    return state.surveyedCount * 100 + state.deliveredOre * 10 + ship.credits + ship.data;
  }

  /**
   * One fixed step. `thrust` is {x, y} in -1..1 (keyboard thrust or autopilot
   * steering); `work` is true while the scan/mine key is held. `target` is a
   * mouse click the ship steers toward, or null. Returns event flags.
   */
  function step(dt, thrust, work, target) {
    if (state.status !== 'playing') return 0;
    let events = 0;
    state.elapsed += dt;

    for (const planet of planets) {
      planet.angle += planet.speed * dt;
      const pos = planetPosition(planet);
      planet.x = pos.x;
      planet.y = pos.y;
    }
    for (const asteroid of asteroids) {
      asteroid.angle += 0.02 * dt;
      asteroid.rot += asteroid.spin * dt;
      asteroid.x = FIELD.width / 2 + asteroid.rx * Math.cos(asteroid.angle);
      asteroid.y = FIELD.height / 2 + asteroid.ry * Math.sin(asteroid.angle);
    }

    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    // Steering intent, worked out before docking: thrust in the given direction,
    // or toward the mouse target (braking as it arrives). Only a real thrust
    // counts as an intent to leave, so a ship hovering at its target can dock.
    let tx = thrust.x;
    let ty = thrust.y;
    if (target !== null) {
      const dx = target.x - ship.x;
      const dy = target.y - ship.y;
      const d = Math.hypot(dx, dy);
      const stopping = Math.hypot(ship.vx, ship.vy) * 0.55;
      if (d > 26 + stopping) {
        tx = dx / d;
        ty = dy / d;
      } else {
        tx = -ship.vx / Math.max(1, Math.hypot(ship.vx, ship.vy));
        ty = -ship.vy / Math.max(1, Math.hypot(ship.vx, ship.vy));
      }
    }
    const thrustIntent = Math.hypot(tx, ty) > 0.05;

    // Docking: moored at the station, the ship refuels and unloads ore for credits.
    // Any real thrust undocks first, so a docked ship can always leave.
    const atStation = dock();
    if (atStation && !ship.docked && !thrustIntent) {
      ship.docked = true;
      events |= EVENT_DOCKED;
      addLog('Docked at Orbital Gate. Refuelling…');
    }
    if (!atStation || thrustIntent) ship.docked = false;
    if (ship.docked) {
      ship.vx *= 0.8;
      ship.vy *= 0.8;
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.refuelRate * dt);
      if (ship.ore > 0) {
        const paid = ship.ore * ORE_PRICE;
        state.deliveredOre += ship.ore;
        ship.credits += paid;
        addLog(`Delivered ${ship.ore} ore — +${paid} credits.`);
        ship.ore = 0;
        events |= EVENT_DELIVERED;
      }
    }

    // Steering: apply the thrust worked out above.
    const thrusting = thrustIntent && ship.fuel > 0 && !ship.docked;
    ship.thrusting = thrusting;
    if (thrusting) {
      const mag = Math.hypot(tx, ty) || 1;
      ship.vx += (tx / mag) * SHIP.accel * dt;
      ship.vy += (ty / mag) * SHIP.accel * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.thrustBurn * dt);
      ship.angle = Math.atan2(ship.vy, ship.vx);
    }
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x = Math.min(FIELD.width - SHIP.radius, Math.max(SHIP.radius, ship.x + ship.vx * dt));
    ship.y = Math.min(FIELD.height - SHIP.radius, Math.max(SHIP.radius, ship.y + ship.vy * dt));

    // Scanning and mining: hold the work key near a planet.
    const near = nearestPlanet();
    if (work && near.planet !== null && near.gap < SHIP.scanRange && !ship.docked) {
      const planet = near.planet;
      if (!planet.surveyed) {
        planet.scanProgress += dt / SHIP.scanTime;
        if (planet.scanProgress >= 1) {
          planet.surveyed = true;
          planet.scanProgress = 1;
          state.surveyedCount += 1;
          ship.data += planet.data;
          events |= EVENT_SURVEYED;
          addLog(`Surveyed ${planet.name} — ${planet.kind}. +${planet.data} data.`);
          addLog(`${planet.name}: ${planet.blurb}`);
        }
      } else if (planet.oreLeft > 0 && ship.ore < SHIP.oreCap) {
        const take = Math.min(SHIP.mineRate * dt, planet.oreLeft, SHIP.oreCap - ship.ore);
        planet.oreLeft -= take;
        ship.ore += take;
        state.minedTotal += take;
        events |= EVENT_MINED;
        if (planet.oreLeft <= 0) addLog(`${planet.name} ore veins exhausted.`);
      }
    } else if (near.planet !== null && !near.planet.surveyed) {
      planetScanDecay(near.planet, dt);
    }

    // Asteroid impacts.
    if (ship.invulnerable === 0) {
      for (const asteroid of asteroids) {
        if (distance(ship.x, ship.y, asteroid.x, asteroid.y) < asteroid.radius + SHIP.radius) {
          ship.hull -= ASTEROIDS.hitDamage;
          ship.invulnerable = SHIP.invulnerable;
          ship.vx = -ship.vx * 0.4;
          ship.vy = -ship.vy * 0.4;
          events |= EVENT_HIT;
          addLog(`Hull hit by an asteroid! −${ASTEROIDS.hitDamage} hull.`);
          break;
        }
      }
    }

    // Win: every world surveyed and the ore quota delivered.
    if (state.surveyedCount === planets.length && state.deliveredOre >= ORE_GOAL) {
      state.status = 'won';
      state.wonAt = state.elapsed;
      events |= EVENT_WON;
      addLog('MISSION COMPLETE — the Helios system is charted!');
      return events;
    }
    // Lose: hull gone, or out of fuel adrift far from the station.
    if (ship.hull <= 0) {
      state.status = 'lost';
      state.lostReason = 'Your ship was torn apart by the asteroid belt.';
      events |= EVENT_LOST;
      addLog('Ship destroyed. The expedition ends here.');
    } else if (ship.fuel <= 0 && !ship.docked && distance(ship.x, ship.y, STATION.x, STATION.y) > STATION.radius + SHIP.dockRange + 40) {
      state.status = 'lost';
      state.lostReason = 'Out of fuel, adrift in the dark between worlds.';
      events |= EVENT_LOST;
      addLog('Fuel exhausted. The ship drifts, silent.');
    }
    return events;
  }

  /** A half-finished scan cools off when the ship leaves. */
  function planetScanDecay(planet, dt) {
    if (planet.scanProgress > 0) planet.scanProgress = Math.max(0, planet.scanProgress - dt / (SHIP.scanTime * 2));
  }

  reset();
  return { state, reset, step, score, nearestPlanet, dock };
}
