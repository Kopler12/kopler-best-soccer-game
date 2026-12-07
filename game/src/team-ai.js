// team-ai.js — how a team thinks. The player with the ball dribbles at the
// goal, passes when a marker closes in and shoots when the goal is close
// and the angle is kind. Off the ball: the nearest man presses, the next
// covers, everyone else holds a formation that slides toward the ball, and
// the goalkeeper minds his line and his angles.

import { PITCH, GOAL_MOUTH, PASS_SPEED, SHOT_SPEED, SHOT_LIFT } from './config.js';

export function goalMouth(teamAttacksRight) {
  return {
    x: teamAttacksRight ? PITCH.x + PITCH.width : PITCH.x,
    y: PITCH.y + PITCH.height / 2,
  };
}

function nearestOf(players, x, y, skip = null) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (p === skip) continue;
    const d = p.distanceTo(x, y);
    if (d < bestDist) { bestDist = d; best = p; }
  }
  return best;
}

// The teammate a pass should find: open (no foe near), forward of the ball
// and not the goalkeeper, scored on all three.
export function bestPassTarget(owner, mates, foes, attacksRight) {
  const dir = attacksRight ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    if (mate === owner || mate.role === 'GK') continue;
    const nearestFoe = nearestOf(foes, mate.x, mate.y);
    const openness = nearestFoe ? nearestFoe.distanceTo(mate.x, mate.y) : 200;
    const forwardness = (mate.x - owner.x) * dir;
    const distance = owner.distanceTo(mate.x, mate.y);
    if (distance < 30) continue; // too close to be worth a pass
    const score = openness * 1.4 + forwardness * 0.55 - distance * 0.12;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

export function passBall(ball, owner, target, sound) {
  // Lead the runner a little so the pass travels in front of him.
  const leadX = target.x + target.vx * 0.32;
  const leadY = target.y + target.vy * 0.32;
  ball.strikeToward(leadX, leadY, PASS_SPEED, 0);
  ball.lastTouch = owner.team;
  owner.kickCooldown = 0.4;
  if (sound) sound.pass();
}

export function shootBall(ball, shooter, attacksRight, power, sound) {
  const goal = goalMouth(attacksRight);
  // Aim at the far corner from where the shooter stands.
  const midY = PITCH.y + PITCH.height / 2;
  const corner = shooter.y < midY ? 1 : -1;
  const ty = midY + corner * (GOAL_MOUTH / 2 - 16);
  ball.strikeToward(goal.x, ty, SHOT_SPEED * (0.72 + 0.38 * power), SHOT_LIFT * (0.5 + power));
  ball.lastTouch = shooter.team;
  shooter.kickCooldown = 0.55;
  if (sound) sound.kick(power);
}

// One AI brain tick for a single player who is not the human's man.
export function steerPlayer(p, ctx, dt) {
  const { ball, mates, foes, attacksRight, sound, rng } = ctx;
  const myGoal = goalMouth(!attacksRight); // the goal this player defends

  if (ball.owner === p) {
    steerOwner(p, ctx, dt);
    return;
  }

  if (p.role === 'GK') {
    steerKeeper(p, ctx, dt);
    return;
  }

  const ballOwnedByFoe = ball.owner && ball.owner.team !== p.team;
  const ballLoose = !ball.owner;
  const iAmNearest = nearestOf(mates, ball.x, ball.y) === p;
  const iAmSecond = nearestOf(mates, ball.x, ball.y, nearestOf(mates, ball.x, ball.y)) === p;

  if ((ballLoose && iAmNearest) || (ballOwnedByFoe && iAmNearest)) {
    // Chase or press: run at the ball, sprinting only when close and fresh.
    p.sprintWanted = p.distanceTo(ball.x, ball.y) > 130 && p.stamina > 35;
    p.moveToward(ball.x, ball.y, dt, 1);
    return;
  }
  if (ballOwnedByFoe && iAmSecond) {
    // Cover: goal-side of the ball, close enough to matter.
    const gx = ball.x + (myGoal.x - ball.x) * 0.22;
    const gy = ball.y + (myGoal.y - ball.y) * 0.22;
    p.sprintWanted = false;
    p.moveToward(gx, gy, dt, 0.9);
    return;
  }

  // Everyone else: formation spot slid toward the ball, attackers pushing
  // up when their team has it, defenders dropping when they do not.
  const slideX = (ball.x - (PITCH.x + PITCH.width / 2)) * 0.16;
  const slideY = (ball.y - (PITCH.y + PITCH.height / 2)) * 0.22;
  let tx = p.home.x + slideX;
  let ty = p.home.y + slideY;
  if (ball.owner && ball.owner.team === p.team && p.role === 'FW') {
    tx += (attacksRight ? 1 : -1) * 90; // make the run beyond the ball
    ty = ball.y + (p.home.y - (PITCH.y + PITCH.height / 2)) * 0.4;
  }
  p.sprintWanted = false;
  p.moveToward(tx, ty, dt, 0.82);
}

function steerOwner(p, ctx, dt) {
  const { ball, mates, foes, attacksRight, sound, rng } = ctx;
  const goal = goalMouth(attacksRight);
  const distGoal = p.distanceTo(goal.x, goal.y);
  const nearestFoe = nearestOf(foes, p.x, p.y);
  const pressure = nearestFoe ? nearestFoe.distanceTo(p.x, p.y) : Infinity;

  if (p.role === 'GK') {
    // The keeper clears his lines: long toward the far wing.
    if (p.kickCooldown <= 0) {
      const wingY = rng() < 0.5 ? PITCH.y + 70 : PITCH.y + PITCH.height - 70;
      ball.strikeToward(PITCH.x + PITCH.width / 2, wingY, 560, 200);
      ball.lastTouch = p.team;
      p.kickCooldown = 0.8;
      if (sound) sound.kick(0.7);
    }
    return;
  }

  // Shoot when close and the sight of goal is decent.
  const midY = PITCH.y + PITCH.height / 2;
  const angleOk = Math.abs(p.y - midY) < PITCH.height * 0.36;
  if (p.kickCooldown <= 0 && distGoal < 235 && angleOk && rng() < 0.75) {
    shootBall(ball, p, attacksRight, 0.65 + rng() * 0.35, sound);
    return;
  }
  // Pass when a marker gets tight and a mate is worth finding.
  if (p.kickCooldown <= 0 && pressure < 62) {
    const target = bestPassTarget(p, mates, foes, attacksRight);
    if (target && rng() < 0.8) {
      passBall(ball, p, target, sound);
      return;
    }
  }
  // Otherwise dribble at goal, veering away from the nearest marker.
  let tx = goal.x;
  let ty = midY + (p.y - midY) * 0.25;
  if (nearestFoe && pressure < 90) {
    ty += (p.y - nearestFoe.y) * 1.4;
    tx = p.x + (goal.x - p.x) * 0.5;
  }
  p.sprintWanted = pressure > 110 && distGoal > 220 && p.stamina > 30;
  p.moveToward(tx, ty, dt, 1);
}

function steerKeeper(p, ctx, dt) {
  const { ball, attacksRight } = ctx;
  // A loose ball close to his goal is his: come out and claim it.
  if (!ball.owner && p.distanceTo(ball.x, ball.y) < 100) {
    p.sprintWanted = false;
    p.moveToward(ball.x, ball.y, dt, 1);
    return;
  }
  // His own goal is the one his team does NOT attack: a keeper who attacks
  // right defends the left-hand line, and the other way round.
  const lineX = attacksRight ? PITCH.x + 16 : PITCH.x + PITCH.width - 16;
  const midY = PITCH.y + PITCH.height / 2;
  // Track the ball's height across the mouth, shaded toward the ball side.
  const ty = midY + (ball.y - midY) * 0.88;
  const clampedY = Math.max(midY - GOAL_MOUTH / 2 - 6, Math.min(midY + GOAL_MOUTH / 2 + 6, ty));
  // Step out toward the play when the ball is close on his side of the pitch.
  const ballOnMySide = attacksRight ? ball.x < PITCH.x + PITCH.width * 0.38 : ball.x > PITCH.x + PITCH.width * 0.62;
  const out = ballOnMySide ? 20 : 0;
  const tx = attacksRight ? lineX + out : lineX - out;
  p.sprintWanted = false;
  p.moveToward(tx, clampedY, dt, 1);
}
