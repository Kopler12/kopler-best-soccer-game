// player.js — one footballer: where he stands on the pitch, the way he is
// facing, his stamina tank and the small decisions he makes for himself
// (take a touch, hold a run). Team-wide thinking lives in team-ai.js.

import { PITCH, PLAYER_RADIUS, PLAYER_SPEED, SPRINT_MULTIPLIER, STAMINA_DRAIN, STAMINA_REGEN, TIRED_SPEED } from './config.js';

export class Player {
  constructor(team, spot, home) {
    this.team = team; // index into TEAMS
    this.role = spot.role;
    this.home = home; // {x, y} formation spot in pitch pixels
    this.x = home.x;
    this.y = home.y;
    this.vx = 0;
    this.vy = 0;
    this.faceX = team === 0 ? 1 : -1;
    this.faceY = 0;
    this.stamina = 100;
    this.sprintWanted = false;
    this.tackleCooldown = 0;
    this.kickCooldown = 0;
    this.isHuman = false;
  }

  resetToFormation() {
    this.x = this.home.x;
    this.y = this.home.y;
    this.vx = 0;
    this.vy = 0;
    this.stamina = Math.min(100, this.stamina + 25);
  }

  distanceTo(x, y) {
    return Math.hypot(x - this.x, y - this.y);
  }

  topSpeed() {
    let speed = PLAYER_SPEED;
    if (this.role === 'GK') speed *= 0.92;
    if (this.role === 'FW') speed *= 1.05;
    if (this.stamina <= 1) speed *= TIRED_SPEED;
    if (this.sprintWanted && this.stamina > 1) speed *= SPRINT_MULTIPLIER;
    return speed;
  }

  // Steer toward a point at a fraction of top speed; arrives softly.
  moveToward(tx, ty, dt, effort = 1) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 2) { this.vx = 0; this.vy = 0; return; }
    const speed = this.topSpeed() * effort * Math.min(1, dist / 26);
    this.vx = (dx / dist) * speed;
    this.vy = (dy / dist) * speed;
    this.faceX = dx / dist;
    this.faceY = dy / dist;
    this.integrate(dt);
  }

  // Direct velocity control (the human's stick, or a set-piece shuffle).
  moveWithVector(mx, my, dt) {
    const speed = this.topSpeed();
    this.vx = mx * speed;
    this.vy = my * speed;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my) || 1;
      this.faceX = mx / len;
      this.faceY = my / len;
    }
    this.integrate(dt);
  }

  integrate(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const pad = PLAYER_RADIUS;
    this.x = Math.max(PITCH.x - 14, Math.min(PITCH.x + PITCH.width + 14, this.x));
    this.y = Math.max(PITCH.y + pad, Math.min(PITCH.y + PITCH.height - pad, this.y));
    const sprinting = this.sprintWanted && this.stamina > 1 && (Math.abs(this.vx) > 1 || Math.abs(this.vy) > 1);
    this.stamina = sprinting
      ? Math.max(0, this.stamina - STAMINA_DRAIN * dt)
      : Math.min(100, this.stamina + STAMINA_REGEN * dt);
    this.tackleCooldown = Math.max(0, this.tackleCooldown - dt);
    this.kickCooldown = Math.max(0, this.kickCooldown - dt);
  }

  // Can this player take the loose ball right now?
  canCollect(ball) {
    return this.kickCooldown <= 0 && this.distanceTo(ball.x, ball.y) < PLAYER_RADIUS + 11 && ball.z < 26;
  }
}
