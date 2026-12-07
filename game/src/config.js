// config.js — every constant that shapes a Turbo Turf Cup match lives here:
// the ground, the teams, the clock and the feel of the ball.

export const VIEW = { width: 1280, height: 720 };

// The pitch is drawn inside the crowd apron; goals sit on its left/right edges.
export const PITCH = { x: 190, y: 118, width: 900, height: 540 };
export const GOAL_MOUTH = 132; // opening in each end line the ball can score through
export const GOAL_DEPTH = 30; // how far the net box sticks out behind the line

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 8;

export const TEAMS = [
  {
    id: 'comets',
    name: 'Crimson Comets',
    short: 'COM',
    kit: '#d92638',
    trim: '#ffffff',
    skin: '#f2c79b',
    attacksRight: true,
  },
  {
    id: 'waves',
    name: 'Azure Waves',
    short: 'WAV',
    kit: '#1668c7',
    trim: '#ffe45e',
    skin: '#8a5a34',
    attacksRight: false,
  },
];

// Formation spots as fractions of the pitch (x from own goal, y across),
// one goalkeeper, two defenders, one midfielder, one forward.
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.50 },
  { role: 'DF', x: 0.26, y: 0.28 },
  { role: 'DF', x: 0.26, y: 0.72 },
  { role: 'MF', x: 0.48, y: 0.50 },
  { role: 'FW', x: 0.68, y: 0.42 },
];

// A match lasts MATCH_REAL_SECONDS of real time and the stadium clock shows
// it stretched over a full ninety minutes; when the clock runs out, it ends.
export const MATCH_REAL_SECONDS = 150;
export const MATCH_MINUTES = 90;

export const PLAYER_SPEED = 196; // px per second at full stamina
export const SPRINT_MULTIPLIER = 1.38;
export const STAMINA_DRAIN = 30; // per second while sprinting
export const STAMINA_REGEN = 17; // per second while not sprinting
export const TIRED_SPEED = 0.72; // speed factor on an empty tank

export const BALL_FRICTION = 0.35; // velocity kept per second on the grass (^dt)
export const DRIBBLE_OFFSET = 17; // how far ahead of the owner the ball sits
export const PASS_SPEED = 430;
export const SHOT_SPEED = 640;
export const SHOT_LIFT = 265; // vertical launch that makes a shot rise
