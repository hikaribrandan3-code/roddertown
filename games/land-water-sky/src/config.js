// Tunables shared by the simulation and the screens. Units: metres, seconds, radians.
export const STEP = 1 / 60;
export const LAPS = 2;
// home: how each classic feels on tarmac, dirt, water and in the air (1 = average)
export const CARS = {
  marazul:   { year: 57, driver: 'lola',  top: 33.2, acc: 14.0, turn: 1.86, grip: 7.2, drift: 1.18, mass: 1.15, home: [1, .985, 1.03, .995], bars: [3, 3, 5, 3], colors: ['#2fb5b0', '#ef8f86', '#8f7fc4', '#f2c14b'] },
  trovao:    { year: 69, driver: 'duque', top: 33.4, acc: 14.6, turn: 1.78, grip: 6.8, drift: 1.08, mass: 1.2,  home: [1.03, .99, .99, .99], bars: [5, 3, 3, 3], colors: ['#2556a8', '#e2711d', '#3c8a4e', '#7a2136'] },
  andorinha: { year: 61, driver: 'bia',   top: 33.2, acc: 13.8, turn: 1.96, grip: 8.2, drift: 0.96, mass: 0.95, home: [1.005, .98, .99, 1.03], bars: [4, 2, 3, 5], colors: ['#d32c22', '#f0ead8', '#1f6f63', '#5aa3d8'] },
  foguete:   { year: 32, driver: 'nico',  top: 33.2, acc: 17.0, turn: 1.84, grip: 6.9, drift: 1.10, mass: 0.98, home: [1.01, 1, .985, 1.005], bars: [4, 4, 2, 4], colors: ['#24222b', '#7a1f5c', '#c9302a', '#1f4f8a'] },
  pipoca:    { year: 76, driver: 'tati',  top: 33.0, acc: 16.0, turn: 2.06, grip: 8.0, drift: 1.05, mass: 0.85, home: [.995, 1, 1.01, 1], bars: [3, 4, 4, 4], colors: ['#f6b92c', '#7cc5b0', '#f07f5a', '#9fb7dd'] },
  jatoba:    { year: 51, driver: 'juca',  top: 33.2, acc: 14.6, turn: 1.90, grip: 7.8, drift: 1.02, mass: 1.35, offroad: 0.45, home: [.99, 1.03, 1, .98], bars: [2, 5, 3, 3], colors: ['#3f7a47', '#b4472f', '#4a88a8', '#d9a441'] },
};
// how the player's car behaves on wheels and hull; rivals keep the plain model and wings are untouched.
// turnIn: steering response. ease: seconds to slide in and out of a drift. hold/lean: drift yaw at rest and what the wheel adds. grip: share of grip kept while sliding
export const PLAYER = { turnIn: 7.2, ease: .30, hold: .84, lean: .78, grip: .50 };
export const CAR_IDS = Object.keys(CARS);
/** what the picker shows, 0..1, taken from the very numbers above and stretched so small differences can be seen */
export const STATS = Object.fromEntries(Object.entries({ speed: c => c.top, accel: c => c.acc, handling: c => c.turn * c.grip, weight: c => c.mass, road: c => c.home[0], trail: c => c.home[1], water: c => c.home[2], air: c => c.home[3] }).map(([k, f]) => { const v = Object.values(CARS).map(f), a = Math.min(...v), b = Math.max(...v); return [k, id => .36 + .62 * (f(CARS[id]) - a) / (b - a)]; }));
export const LEVELS = {
  easy: { pace: [0.93, 0.91, 0.89, 0.87, 0.85], want: [14, 1, -12, -24, -36], band: 0.03, wait: 0.40, assist: { steer: .95, brake: 1, fly: 1 } },
  race: { pace: [0.98, 0.965, 0.95, 0.935, 0.915], want: [28, 12, -2, -14, -28], band: 0.04, wait: 0.36, assist: { steer: .7, brake: .7, fly: .9 } },
  pro:  { pace: [1.01, 0.995, 0.98, 0.965, 0.95], want: [55, 36, 18, 2, -16], band: 0.03, wait: 0.14, assist: { steer: 0, brake: 0, fly: .35 } },
};
export const BOOST_TIME = 1.15, BOOST_MUL = 1.32, SEGMENTS = 3;
export const PICK = { grip: 6, bubble: 8, confettiLife: 8, confettiSlow: 1.4, respawn: 4.5 };
