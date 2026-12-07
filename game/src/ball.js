// ball.js — the ball: position, velocity and a height (z) so a struck shot
// visibly rises off the grass and drops again. The ball bounces off the
// touchlines and the goal posts, rolls through the goal mouth, and settles
// in the net once it crosses the line.

import { PITCH, GOAL_MOUTH, BALL_RADIUS, BALL_FRICTION } from './config.js';

export class Ball {
  constructor() {
    this.resetToCentre();
  }

  resetToCentre() {
    this.x = PITCH.x + PITCH.width / 2;
    this.y = PITCH.y + PITCH.height / 2;
    this.vx = 0;
    this.vy = 0;
    this.z = 0;
    this.vz = 0;
    this.owner = null; // the Player dribbling it, or null while it is loose
    this.lastTouch = null; // team index that touched it last
  }

  speed() {
    return Math.hypot(this.vx, this.vy);
  }

  // Strike the ball toward a point with a flat speed and an optional lift.
  strikeToward(tx, ty, speed, lift = 0) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const len = Math.hypot(dx, dy) || 1;
    this.vx = (dx / len) * speed;
    this.vy = (dy / len) * speed;
    this.vz = lift;
    this.owner = null;
  }

  update(dt) {
    if (this.owner) {
      // Dribbled: sit just ahead of the owner, in the way he is facing.
      const o = this.owner;
      this.x = o.x + o.faceX * 17;
      this.y = o.y + o.faceY * 17;
      this.vx = o.vx;
      this.vy = o.vy;
      this.z = 0;
      this.vz = 0;
      return;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const keep = Math.pow(BALL_FRICTION, dt);
    this.vx *= keep;
    this.vy *= keep;
    if (this.speed() < 6) { this.vx = 0; this.vy = 0; }

    // Height: gravity pulls a lifted ball back to the grass.
    if (this.z > 0 || this.vz > 0) {
      this.vz -= 620 * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) { this.z = 0; this.vz = this.vz < -140 ? -this.vz * 0.35 : 0; }
    }

    const top = PITCH.y + BALL_RADIUS;
    const bottom = PITCH.y + PITCH.height - BALL_RADIUS;
    if (this.y < top) { this.y = top; this.vy = Math.abs(this.vy) * 0.72; }
    if (this.y > bottom) { this.y = bottom; this.vy = -Math.abs(this.vy) * 0.72; }

    // End lines: through the mouth is a goal (match.js spots it), anywhere
    // else the ball thuds off the boards behind the goal and stays live.
    const midY = PITCH.y + PITCH.height / 2;
    const inMouth = Math.abs(this.y - midY) < GOAL_MOUTH / 2 - 4;
    const left = PITCH.x - BALL_RADIUS;
    const right = PITCH.x + PITCH.width + BALL_RADIUS;
    if (this.x < left && !inMouth) { this.x = left; this.vx = Math.abs(this.vx) * 0.72; }
    if (this.x > right && !inMouth) { this.x = right; this.vx = -Math.abs(this.vx) * 0.72; }
    // Inside the net the ball dies quickly against the mesh.
    if (this.x < PITCH.x - 22 || this.x > PITCH.x + PITCH.width + 22) {
      this.vx *= Math.pow(0.02, dt);
      this.vy *= Math.pow(0.02, dt);
      this.x = Math.max(PITCH.x - 26, Math.min(PITCH.x + PITCH.width + 26, this.x));
    }
  }

  // Which goal, if any, the ball has fully entered: 'left' or 'right'.
  goalScored() {
    const midY = PITCH.y + PITCH.height / 2;
    if (Math.abs(this.y - midY) >= GOAL_MOUTH / 2) return null;
    if (this.x < PITCH.x - 6) return 'left';
    if (this.x > PITCH.x + PITCH.width + 6) return 'right';
    return null;
  }
}
