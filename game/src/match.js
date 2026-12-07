// match.js — the match itself: two teams of five, the clock, the score,
// kickoffs, tackles, keeper saves, goals and full time. Phases run
// title -> play -> goal (celebration) -> play ... -> fulltime.

import { PITCH, FORMATION, TEAMS, MATCH_REAL_SECONDS, MATCH_MINUTES, SHOT_SPEED } from './config.js';
import { Ball } from './ball.js';
import { Player } from './player.js';
import { steerPlayer, passBall, shootBall, bestPassTarget } from './team-ai.js';

function formationHome(teamIndex, spot) {
  if (TEAMS[teamIndex].attacksRight) {
    return { x: PITCH.x + spot.x * PITCH.width, y: PITCH.y + spot.y * PITCH.height };
  }
  return { x: PITCH.x + (1 - spot.x) * PITCH.width, y: PITCH.y + (1 - spot.y) * PITCH.height };
}

export class Match {
  constructor(sound, rng) {
    this.sound = sound;
    this.rng = rng;
    this.ball = new Ball();
    this.teams = TEAMS.map((team, i) =>
      FORMATION.map((spot) => new Player(i, spot, formationHome(i, spot))),
    );
    this.scores = [0, 0];
    this.elapsed = 0; // real seconds of play
    this.phase = 'title';
    this.phaseTimer = 0;
    this.lastScorer = null;
    this.crowdExcitement = 0;
    this.controlled = this.teams[0][3];
    this.shootCharge = 0;
    this.runTarget = null;
    this.resetPositions(0);
  }

  resetPositions(kickoffTeam) {
    for (const team of this.teams) for (const p of team) p.resetToFormation();
    this.ball.resetToCentre();
    const taker = this.teams[kickoffTeam].find((p) => p.role === 'MF');
    this.ball.owner = taker;
    this.ball.lastTouch = kickoffTeam;
    taker.kickCooldown = 0.5;
    this.runTarget = null;
  }

  clockText() {
    const shown = Math.min(MATCH_MINUTES * 60, Math.floor((this.elapsed / MATCH_REAL_SECONDS) * MATCH_MINUTES * 60));
    const mm = String(Math.floor(shown / 60)).padStart(2, '0');
    const ss = String(shown % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  startMatch() {
    this.scores = [0, 0];
    this.elapsed = 0;
    this.resetPositions(0);
    this.phase = 'play';
    this.sound.whistle(1);
  }

  update(dt, input) {
    this.crowdExcitement = Math.max(0, this.crowdExcitement - dt * 0.25);
    if (this.phase === 'title') {
      if (input.consumeStart()) { this.sound.unlock(); this.startMatch(); }
      input.consumeClick();
      return;
    }
    if (this.phase === 'fulltime') {
      if (input.consumeStart()) { this.sound.unlock(); this.startMatch(); }
      input.consumeClick();
      return;
    }
    if (this.phase === 'goal') {
      this.phaseTimer -= dt;
      this.ball.update(dt);
      for (const team of this.teams) for (const p of team) p.integrate(dt * 0.2);
      if (this.phaseTimer <= 0) {
        this.resetPositions(this.lastScorer === 0 ? 1 : 0);
        this.phase = 'play';
      }
      return;
    }

    // phase === 'play'
    this.elapsed += dt;
    if (this.elapsed >= MATCH_REAL_SECONDS) {
      this.phase = 'fulltime';
      this.ball.owner = null;
      this.sound.whistle(3);
      return;
    }
    this.pickControlled();
    this.steerHuman(dt, input);
    for (let t = 0; t < 2; t++) {
      for (const p of this.teams[t]) {
        if (p === this.controlled) continue;
        steerPlayer(p, {
          ball: this.ball,
          mates: this.teams[t],
          foes: this.teams[1 - t],
          attacksRight: TEAMS[t].attacksRight,
          sound: this.sound,
          rng: this.rng,
        }, dt);
      }
    }
    this.resolveTackles(dt);
    this.ball.update(dt);
    this.resolveCollections();
    this.resolveKeeperSaves();
    const goal = this.ball.goalScored();
    if (goal) this.onGoal(goal);
  }

  pickControlled() {
    const mine = this.teams[0];
    if (this.ball.owner && this.ball.owner.team === 0) {
      this.controlled = this.ball.owner;
    } else if (!this.controlled || this.controlled.team !== 0 || this.controlled.role === 'GK') {
      let best = null;
      let bestDist = Infinity;
      for (const p of mine) {
        if (p.role === 'GK') continue;
        const d = p.distanceTo(this.ball.x, this.ball.y);
        if (d < bestDist) { bestDist = d; best = p; }
      }
      this.controlled = best;
    }
    for (const team of this.teams) for (const p of team) p.isHuman = p === this.controlled;
  }

  steerHuman(dt, input) {
    const p = this.controlled;
    if (!p) return;
    const click = input.consumeClick();
    if (click) {
      if (this.ball.owner === p) {
        this.ball.strikeToward(click.x, click.y, SHOT_SPEED * 0.95, 150);
        this.ball.lastTouch = 0;
        p.kickCooldown = 0.55;
        this.sound.kick(0.8);
        return;
      }
      this.runTarget = click;
    }
    const move = input.moveVector();
    p.sprintWanted = input.sprint;
    if (move.x !== 0 || move.y !== 0) {
      this.runTarget = null;
      p.moveWithVector(move.x, move.y, dt);
    } else if (this.runTarget) {
      if (p.distanceTo(this.runTarget.x, this.runTarget.y) < 8) this.runTarget = null;
      else p.moveToward(this.runTarget.x, this.runTarget.y, dt, 1);
    } else {
      p.moveWithVector(0, 0, dt);
    }

    if (this.ball.owner !== p) { this.shootCharge = 0; return; }
    if (input.consumePass()) {
      const target = bestPassTarget(p, this.teams[0], this.teams[1], true);
      if (target) passBall(this.ball, p, target, this.sound);
      return;
    }
    if (input.shootHeld) {
      this.shootCharge = Math.min(0.7, this.shootCharge + dt);
    } else if (input.consumeShootRelease() || this.shootCharge >= 0.7) {
      const power = 0.35 + 0.65 * (this.shootCharge / 0.7);
      shootBall(this.ball, p, true, power, this.sound);
      this.shootCharge = 0;
    }
  }

  resolveTackles(dt) {
    const owner = this.ball.owner;
    if (!owner) return;
    const foes = this.teams[1 - owner.team];
    for (const foe of foes) {
      if (foe.tackleCooldown > 0 || foe.role === 'GK') continue;
      if (foe.distanceTo(owner.x, owner.y) < 24 && this.rng() < 2.6 * dt) {
        // Poked loose: the ball squirts away from the challenge.
        this.ball.owner = null;
        const away = Math.atan2(owner.y - foe.y, owner.x - foe.x);
        this.ball.vx = Math.cos(away) * 170;
        this.ball.vy = Math.sin(away) * 170;
        this.ball.lastTouch = foe.team;
        owner.kickCooldown = 0.5;
        foe.tackleCooldown = 1.0;
        return;
      }
    }
  }

  resolveCollections() {
    const ball = this.ball;
    if (ball.owner || ball.speed() > 330) return;
    for (const team of this.teams) {
      for (const p of team) {
        if (p.canCollect(ball)) {
          ball.owner = p;
          ball.lastTouch = p.team;
          p.kickCooldown = 0.35;
          return;
        }
      }
    }
  }

  resolveKeeperSaves() {
    const ball = this.ball;
    if (ball.owner || ball.z > 55) return;
    for (const team of this.teams) {
      const keeper = team.find((p) => p.role === 'GK');
      if (keeper.distanceTo(ball.x, ball.y) < 36 && ball.speed() > 120) {
        // Parried: knocked back out of the goal he guards (a keeper whose
        // team attacks right defends the left goal, so he knocks it right).
        const dir = TEAMS[keeper.team].attacksRight ? 1 : -1;
        ball.vx = dir * (140 + this.rng() * 120);
        ball.vy = (this.rng() < 0.5 ? -1 : 1) * (120 + this.rng() * 140);
        ball.vz = 120;
        ball.lastTouch = keeper.team;
        keeper.kickCooldown = 0.4;
        this.sound.kick(0.4);
        return;
      }
    }
  }

  onGoal(side) {
    const scorer = side === 'right' ? 0 : 1;
    this.scores[scorer]++;
    this.lastScorer = scorer;
    this.phase = 'goal';
    this.phaseTimer = 2.8;
    this.crowdExcitement = 1;
    this.sound.goalCheer();
  }
}
