// Tunables shared by the simulation and the UI. Units: metres, seconds, radians.
export const STEP = 1 / 60;
export const LAPS = 3;
export const CARS = {
  marazul:   { year: 57, driver: 'lola',  top: 25.94, acc: 11.8, turn: 2.42, grip: 8.6, drift: 1.18, mass: 1.15, bars: [3, 3, 3, 5], colors: ['#2fb5b0', '#ef8f86', '#8f7fc4', '#f2c14b'] },
  trovao:    { year: 69, driver: 'duque', top: 26.88, acc: 12.2, turn: 2.26, grip: 7.8, drift: 1.08, mass: 1.2,  bars: [5, 4, 2, 4], colors: ['#2556a8', '#e2711d', '#3c8a4e', '#7a2136'] },
  andorinha: { year: 61, driver: 'bia',   top: 26.13, acc: 11.6, turn: 2.62, grip: 10.0, drift: 0.96, mass: 0.95, bars: [4, 3, 5, 2], colors: ['#d32c22', '#f0ead8', '#1f6f63', '#5aa3d8'] },
  foguete:   { year: 32, driver: 'nico',  top: 26.23, acc: 14.4, turn: 2.36, grip: 7.9, drift: 1.10, mass: 0.98, bars: [4, 5, 2, 4], colors: ['#24222b', '#7a1f5c', '#c9302a', '#1f4f8a'] },
  pipoca:    { year: 76, driver: 'tati',  top: 25.38, acc: 13.5, turn: 2.80, grip: 9.6, drift: 1.05, mass: 0.85, bars: [2, 4, 5, 3], colors: ['#f6b92c', '#7cc5b0', '#f07f5a', '#9fb7dd'] },
  jatoba:    { year: 51, driver: 'juca',  top: 25.85, acc: 12.3, turn: 2.46, grip: 9.2, drift: 1.02, mass: 1.35, offroad: 0.45, bars: [3, 4, 4, 3], colors: ['#3f7a47', '#b4472f', '#4a88a8', '#d9a441'] },
};
// how the player's car drifts; rivals keep the plain model. ease: seconds to slide in and out. hold/lean: drift yaw at rest and what the wheel adds. grip: share of grip kept while sliding
export const PLAYER = { ease: .26, hold: .84, lean: .84, grip: .50 };
export const CAR_IDS = Object.keys(CARS);
// rival pace multipliers, best rival first
// pace: each rival's own best. want: where they like to sit relative to the player (metres). band / wait: how hard they push / ease off to get there.
/** what the picker shows, 0..1, taken from the very numbers above and stretched so small differences can be seen */
export const STATS = Object.fromEntries(Object.entries({ speed: c => c.top, accel: c => c.acc, handling: c => c.turn, grip: c => c.grip, drift: c => c.drift, weight: c => c.mass }).map(([k, f]) => { const v = Object.values(CARS).map(f), a = Math.min(...v), b = Math.max(...v); return [k, id => .36 + .62 * (f(CARS[id]) - a) / (b - a)]; }));
export const LEVELS = {
  easy: { pace: [0.92, 0.90, 0.88, 0.86, 0.84], want: [11, 1, -8, -17, -26], band: 0.03, wait: 0.46, assist: { steer: .95, brake: 1 } },
  race: { pace: [0.975, 0.955, 0.935, 0.915, 0.895], want: [20, 9, -1, -10, -20], band: 0.04, wait: 0.44, assist: { steer: .75, brake: .7 } },
  pro:  { pace: [1.005, 0.99, 0.975, 0.96, 0.945], want: [40, 26, 13, 1, -12], band: 0.03, wait: 0.16, assist: { steer: 0, brake: 0 } },
};
export const BOOST_TIME = 1.15, BOOST_MUL = 1.34, SEGMENTS = 3;
export const PICK = { grip: 6, bubble: 8, confettiLife: 8, confettiSlow: 1.5, respawn: 4.5 };
