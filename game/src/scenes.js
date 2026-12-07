// scenes.js — fixed scenes for the screenshots (game/?shot=play and so on).
// Each one poses the game's own players and ball exactly where a real
// match would put them, freezes the simulation and lets render.js draw
// the frame: kickoff, open play, a goal celebration and full time.

import { MATCH_REAL_SECONDS } from './config.js';

function clockToElapsed(mm, ss) {
  return ((mm * 60 + ss) / (90 * 60)) * MATCH_REAL_SECONDS;
}

function place(player, x, y, faceX, faceY) {
  player.x = x;
  player.y = y;
  player.vx = 0;
  player.vy = 0;
  player.faceX = faceX;
  player.faceY = faceY;
}

export function applyScene(match, name) {
  const [comets, waves] = match.teams;
  const byRole = (team, role) => team.find((p) => p.role === role);
  match.resetPositions(0);

  if (name === 'start') {
    match.phase = 'title';
    match.scores = [0, 0];
    match.elapsed = 0;
    return;
  }

  if (name === 'play') {
    match.phase = 'play';
    match.scores = [1, 0];
    match.elapsed = clockToElapsed(37, 24);
    match.ball.owner = null;
    match.ball.x = 806;
    match.ball.y = 326;
    match.ball.z = 30; // a rising shot, shadow left behind on the grass
    match.ball.vx = 390;
    match.ball.vy = -36;
    place(byRole(comets, 'GK'), 226, 388, 1, 0);
    place(byRole(comets, 'DF'), 428, 246, 1, 0.2);
    place(byRole(comets, 'DF'), 452, 524, 1, -0.2);
    place(byRole(comets, 'MF'), 706, 352, 1, -0.1);
    place(byRole(comets, 'FW'), 884, 296, 1, 0);
    place(byRole(waves, 'GK'), 1052, 356, -1, 0);
    place(byRole(waves, 'DF'), 948, 272, -1, 0.2);
    place(byRole(waves, 'DF'), 928, 472, -1, -0.2);
    place(byRole(waves, 'MF'), 764, 428, -0.6, -0.8);
    place(byRole(waves, 'FW'), 596, 486, -1, 0);
    match.controlled = byRole(comets, 'MF');
    match.controlled.isHuman = true;
    return;
  }

  if (name === 'goal') {
    match.phase = 'goal';
    match.phaseTimer = 1.7;
    match.lastScorer = 0;
    match.scores = [2, 1];
    match.elapsed = clockToElapsed(78, 10);
    match.crowdExcitement = 1;
    match.ball.owner = null;
    match.ball.x = 1112; // resting in the right-hand net
    match.ball.y = 392;
    match.ball.z = 0;
    place(byRole(comets, 'FW'), 1006, 366, 0, -1);
    place(byRole(comets, 'MF'), 924, 318, 1, 0.3);
    place(byRole(comets, 'DF'), 706, 392, 1, 0);
    place(byRole(comets, 'DF'), 520, 500, 1, -0.3);
    place(byRole(comets, 'GK'), 232, 388, 1, 0);
    place(byRole(waves, 'GK'), 1060, 438, -0.4, 1);
    place(byRole(waves, 'DF'), 976, 292, -1, 0.4);
    place(byRole(waves, 'DF'), 902, 502, -1, -0.4);
    place(byRole(waves, 'MF'), 780, 430, -1, 0);
    place(byRole(waves, 'FW'), 560, 250, -1, 0.2);
    return;
  }

  // 'end' and anything else: the final whistle.
  match.phase = 'fulltime';
  match.scores = [3, 2];
  match.elapsed = MATCH_REAL_SECONDS;
  match.ball.owner = null;
  match.ball.x = 640;
  match.ball.y = 388;
}
