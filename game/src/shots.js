// The screenshot scenes behind ?shot=start|play|survey|end. Each one plays the
// real rules forward from a fresh world, steered by an autopilot that flies to the
// nearest unfinished world, scans it, mines its ore, and returns to the station
// when its hold is full or its fuel runs low — so every frame is what a real
// game looks like, and the same seed always gives the same frame.
import { SHIP, STATION, ORE_GOAL } from './config.js';
import { EVENT_LOST, EVENT_WON } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 35;
const SURVEY_SECONDS = 55;
const END_LIMIT_SECONDS = 600;

/**
 * What the autopilot wants this step: a thrust direction, whether to hold the
 * work key, and a mouse-style target (null when thrusting by hand). It picks
 * the nearest unsurveyed world, then the nearest world with ore left, then the
 * station when the hold is full or fuel is low.
 */
function autopilot(world) {
  const state = world.state;
  const ship = state.ship;
  const station = { x: STATION.x, y: STATION.y };
  const distStation = Math.hypot(ship.x - station.x, ship.y - station.y);

  // Moored and still refuelling: stay put until the tanks are full.
  if (ship.docked && ship.fuel < SHIP.fuelMax - 0.5) {
    return { thrust: { x: 0, y: 0 }, work: false, target: null };
  }
  const needsFuel = ship.fuel < 30;
  const holdFull = ship.ore >= SHIP.oreCap - 1;
  const allSurveyed = state.surveyedCount === state.planets.length;

  // Near a world: work it (scan, then mine) until it is done or the hold is full.
  const near = world.nearestPlanet();
  if (near.planet !== null && near.gap < SHIP.scanRange - 6 && !ship.docked) {
    const planet = near.planet;
    const wantsWork = !planet.surveyed || (planet.oreLeft > 0 && ship.ore < SHIP.oreCap);
    if (wantsWork && !(needsFuel && planet.surveyed && planet.oreLeft <= 0)) {
      // Hold station against the planet's drift while working.
      const dx = planet.x - ship.x;
      const dy = planet.y - ship.y;
      const d = Math.hypot(dx, dy) || 1;
      const want = 30;
      const thrust = d > want + 8
        ? { x: dx / d, y: dy / d }
        : d < want - 8
          ? { x: -dx / d, y: -dy / d }
          : { x: -ship.vx / 60, y: -ship.vy / 60 };
      return { thrust, work: true, target: null };
    }
  }

  // Pick a destination.
  let destination = null;
  if ((needsFuel || holdFull || (allSurveyed && state.deliveredOre < ORE_GOAL)) && distStation > 30) {
    // Close in on the station, then drift the last stretch so the ship can dock.
    if (distStation < STATION.radius + SHIP.dockRange + 30) {
      return { thrust: { x: 0, y: 0 }, work: false, target: null };
    }
    destination = station;
  } else {
    let best = null;
    let bestDistance = Infinity;
    for (const planet of state.planets) {
      if (planet.surveyed && planet.oreLeft <= 0) continue;
      const d = Math.hypot(ship.x - planet.x, ship.y - planet.y);
      if (d < bestDistance) {
        bestDistance = d;
        best = planet;
      }
    }
    if (best !== null) destination = { x: best.x, y: best.y };
    else if (distStation > 30) destination = station;
  }
  if (destination === null) return { thrust: { x: 0, y: 0 }, work: false, target: null };
  return { thrust: { x: 0, y: 0 }, work: false, target: destination };
}

function playFor(world, seconds) {
  let events = 0;
  const steps = Math.floor(seconds / (1 / 60));
  for (let index = 0; index < steps; index += 1) {
    const pilot = autopilot(world);
    events = world.step(1 / 60, pilot.thrust, pilot.work, pilot.target);
    if (events & (EVENT_WON | EVENT_LOST)) break;
  }
  return events;
}

/**
 * Set `world` to the named scene (start, play, survey or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'survey' && name !== 'end') {
    playFor(world, START_SECONDS);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    playFor(world, PLAY_SECONDS);
    return { screen: world.state.status === 'won' ? SCREEN_WON : world.state.status === 'lost' ? SCREEN_OVER : SCREEN_PLAY, best: 0 };
  }
  if (name === 'survey') {
    playFor(world, SURVEY_SECONDS);
    return { screen: world.state.status === 'won' ? SCREEN_WON : world.state.status === 'lost' ? SCREEN_OVER : SCREEN_PLAY, best: 0 };
  }
  const events = playFor(world, END_LIMIT_SECONDS);
  const won = (events & EVENT_WON) !== 0 || world.state.status === 'won';
  return { screen: won ? SCREEN_WON : SCREEN_OVER, best: world.score() };
}
