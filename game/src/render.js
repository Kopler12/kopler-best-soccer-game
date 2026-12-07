// render.js — everything the eye sees, drawn on one canvas: the crowd in
// the stands, the striped pitch with its markings and goals, the players,
// the ball with its shadow, the scoreboard and clock across the top, and
// the banners for kickoff, goals and full time.

import { VIEW, PITCH, GOAL_MOUTH, GOAL_DEPTH, TEAMS, PLAYER_RADIUS, BALL_RADIUS } from './config.js';
import { mulberry32 } from './random.js';

// The crowd is baked once from a seed: rows of coloured dots in the apron
// around the pitch, each with its own bounce phase for goal celebrations.
const crowd = [];
{
  const rng = mulberry32(987654);
  const colours = ['#e8e3d9', '#c94f4f', '#4f79c9', '#e9c46a', '#7fb069', '#f4a261', '#9d8bd0', '#d9d9d9'];
  for (let y = 84; y < VIEW.height - 12; y += 15) {
    for (let x = 14; x < VIEW.width - 10; x += 14) {
      const inPitch = x > PITCH.x - 34 && x < PITCH.x + PITCH.width + 34 && y > PITCH.y - 30 && y < PITCH.y + PITCH.height + 30;
      if (inPitch) continue;
      crowd.push({ x: x + rng() * 6, y: y + rng() * 5, c: colours[Math.floor(rng() * colours.length)], ph: rng() * Math.PI * 2 });
    }
  }
}

export function render(ctx, match, now) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSurround(ctx);
  drawCrowd(ctx, match, now);
  drawPitch(ctx);
  drawGoals(ctx);
  for (const team of match.teams) for (const p of team) drawPlayer(ctx, p, match);
  drawBall(ctx, match.ball);
  drawScoreboard(ctx, match);
  if (match.phase === 'goal') drawGoalBanner(ctx, match, now);
  if (match.phase === 'title') drawTitleBanner(ctx, match);
  if (match.phase === 'fulltime') drawFulltimeBanner(ctx, match);
  if (match.phase === 'play') drawControlsHint(ctx);
}

function drawSurround(ctx) {
  ctx.fillStyle = '#23272e';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#2e6b34';
  ctx.fillRect(PITCH.x - 34, PITCH.y - 30, PITCH.width + 68, PITCH.height + 60);
}

function drawCrowd(ctx, match, now) {
  const bounce = match.crowdExcitement;
  for (const fan of crowd) {
    const hop = bounce > 0.02 ? Math.abs(Math.sin(now * 9 + fan.ph)) * 5 * bounce : 0;
    ctx.fillStyle = fan.c;
    ctx.fillRect(fan.x, fan.y - hop, 5, 5);
  }
}

function drawPitch(ctx) {
  const { x, y, width, height } = PITCH;
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3d8b40' : '#35913a';
    ctx.fillRect(x + (width / 10) * i, y, width / 10, height);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + width / 2, y);
  ctx.lineTo(x + width / 2, y + height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Boxes at both ends.
  drawBox(ctx, x, y, height, 1);
  drawBox(ctx, x + width, y, height, -1);
}

function drawBox(ctx, lineX, y, height, dir) {
  const midY = y + height / 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(dir === 1 ? lineX : lineX - 150, midY - 150, 150, 300); // penalty box
  ctx.strokeRect(dir === 1 ? lineX : lineX - 58, midY - 84, 58, 168); // six-yard box
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(lineX + dir * 104, midY, 4, 0, Math.PI * 2); // penalty spot
  ctx.fill();
  ctx.beginPath(); // the D
  ctx.arc(lineX + dir * 104, midY, 62, dir === 1 ? -0.93 : Math.PI - 0.93, dir === 1 ? 0.93 : Math.PI + 0.93, dir !== 1);
  ctx.stroke();
}

function drawGoals(ctx) {
  const midY = PITCH.y + PITCH.height / 2;
  for (const side of [0, 1]) {
    const lineX = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
    const out = side === 0 ? -GOAL_DEPTH : GOAL_DEPTH;
    // Net box.
    ctx.fillStyle = 'rgba(240,244,248,0.30)';
    ctx.fillRect(Math.min(lineX, lineX + out), midY - GOAL_MOUTH / 2, GOAL_DEPTH, GOAL_MOUTH);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const gx = lineX + (out / 4) * i;
      ctx.beginPath(); ctx.moveTo(gx, midY - GOAL_MOUTH / 2); ctx.lineTo(gx, midY + GOAL_MOUTH / 2); ctx.stroke();
    }
    for (let i = 1; i < 5; i++) {
      const gy = midY - GOAL_MOUTH / 2 + (GOAL_MOUTH / 5) * i;
      ctx.beginPath(); ctx.moveTo(Math.min(lineX, lineX + out), gy); ctx.lineTo(Math.max(lineX, lineX + out), gy); ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    for (const end of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(lineX, midY + end * (GOAL_MOUTH / 2), 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlayer(ctx, p, match) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_RADIUS - 2, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The human's man wears a golden ring; a charging shot fills it.
  if (p.isHuman) {
    ctx.strokeStyle = '#ffd83d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 5, 0, Math.PI * 2);
    ctx.stroke();
    if (match.shootCharge > 0) {
      ctx.strokeStyle = '#ff7847';
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_RADIUS + 9, -Math.PI / 2, -Math.PI / 2 + (match.shootCharge / 0.7) * Math.PI * 2);
      ctx.stroke();
    }
  }
  // Body in kit colours with a trim band, head in front.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.trim;
  ctx.fillRect(p.x - PLAYER_RADIUS, p.y - 2.5, PLAYER_RADIUS * 2, 5);
  const hx = p.x + p.faceX * 5;
  const hy = p.y + p.faceY * 5;
  ctx.fillStyle = team.skin;
  ctx.beginPath();
  ctx.arc(hx, hy, 5.6, 0, Math.PI * 2);
  ctx.fill();
  // Stamina sliver under the human's player.
  if (p.isHuman) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(p.x - 12, p.y + PLAYER_RADIUS + 7, 24, 4);
    ctx.fillStyle = p.stamina > 30 ? '#7be382' : '#ff7847';
    ctx.fillRect(p.x - 12, p.y + PLAYER_RADIUS + 7, 24 * (p.stamina / 100), 4);
  }
}

function drawBall(ctx, ball) {
  // Shadow stays on the grass; the ball itself climbs with its height.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 7, BALL_RADIUS + 1, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z * 0.55;
  const r = BALL_RADIUS + ball.z * 0.035;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22242a';
  ctx.beginPath();
  ctx.arc(ball.x, by, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  for (const a of [0.4, 2.5, 4.6]) {
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * r * 0.68, by + Math.sin(a) * r * 0.68, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, match) {
  ctx.fillStyle = '#14161c';
  ctx.fillRect(0, 0, VIEW.width, 66);
  ctx.fillStyle = '#1e2129';
  ctx.fillRect(0, 66, VIEW.width, 3);
  const cy = 33;
  // Home chip, name and score.
  ctx.fillStyle = TEAMS[0].kit;
  ctx.fillRect(28, cy - 14, 30, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(TEAMS[0].name, 70, cy);
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(match.scores[0]), 520, cy);
  // Clock in the middle.
  ctx.fillStyle = '#0b0c10';
  ctx.fillRect(548, 10, 184, 46);
  ctx.strokeStyle = '#3a3f4a';
  ctx.lineWidth = 2;
  ctx.strokeRect(548, 10, 184, 46);
  ctx.fillStyle = '#ffd83d';
  ctx.font = 'bold 32px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(match.clockText(), 640, cy + 1);
  // Away score, name and chip.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(match.scores[1]), 760, cy);
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(TEAMS[1].name, 1210, cy);
  ctx.fillStyle = TEAMS[1].kit;
  ctx.fillRect(1222, cy - 14, 30, 28);
}

function bannerPanel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(10,12,16,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = accent;
  ctx.fillRect(340, 218, 600, 6);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 640, 300);
  ctx.font = '22px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, 640, 356 + i * 34));
}

function drawTitleBanner(ctx, match) {
  bannerPanel(ctx, 'TURBO TURF CUP', [
    'Crimson Comets vs Azure Waves — five-a-side, ninety minutes, one winner',
    'Press ENTER or click to kick off',
    'Move: WASD / arrows · Sprint: Shift · Pass: X · Shoot: hold & release Space',
  ], TEAMS[0].kit);
}

function drawGoalBanner(ctx, match, now) {
  const scorer = TEAMS[match.lastScorer];
  // Confetti: a pure function of how long the celebration has run.
  const t = 2.8 - match.phaseTimer;
  const rng = mulberry32(4242);
  const colours = [scorer.kit, scorer.trim, '#ffd83d', '#7be382', '#ffffff'];
  for (let i = 0; i < 110; i++) {
    const x = 340 + rng() * 600;
    const speed = 60 + rng() * 130;
    const drift = (rng() - 0.5) * 60;
    const y = 150 + speed * t + 130 * t * t + rng() * 30;
    if (y > 560) continue;
    ctx.fillStyle = colours[i % colours.length];
    ctx.fillRect(x + drift * t, y, 6, 9);
  }
  ctx.fillStyle = 'rgba(10,12,16,0.55)';
  ctx.fillRect(290, 236, 700, 150);
  ctx.fillStyle = scorer.kit;
  ctx.fillRect(290, 236, 700, 6);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 74px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOAL!', 640, 292);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${scorer.name} score!  ${match.scores[0]} — ${match.scores[1]}`, 640, 352);
}

function drawFulltimeBanner(ctx, match) {
  const [a, b] = match.scores;
  const result = a === b ? 'It ends level — honours shared' : `${a > b ? TEAMS[0].name : TEAMS[1].name} win the Turbo Turf Cup!`;
  bannerPanel(ctx, 'FULL TIME', [
    `Crimson Comets ${a} — ${b} Azure Waves`,
    result,
    'Press ENTER or click to play again',
  ], '#ffd83d');
}

function drawControlsHint(ctx) {
  ctx.fillStyle = 'rgba(10,12,16,0.55)';
  ctx.fillRect(190, 688, 900, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / arrows move · Shift sprint · X pass · hold Space to charge a shot, release to fire · click shoots at the pointer', 640, 700);
}
