// input.js — keyboard and mouse state for the human player.
// Move with WASD or the arrow keys, sprint with Shift, pass with X or K,
// shoot with Space or J. A mouse click shoots toward the pointer when your
// player has the ball and sends him running there when he does not.

const MOVE_KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export class Input {
  constructor(canvas) {
    this.dir = { up: false, down: false, left: false, right: false };
    this.sprint = false;
    this.passPressed = false; // edge-triggered, consumed by the match
    this.shootHeld = false;
    this.shootReleased = false; // edge-triggered, consumed by the match
    this.startPressed = false; // Enter / click to kick off or restart
    this.clickTarget = null; // {x, y} in canvas pixels, or null
    this.pointer = { x: 0, y: 0 };

    window.addEventListener('keydown', (e) => {
      const move = MOVE_KEYS[e.code];
      if (move) { this.dir[move] = true; e.preventDefault(); }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.sprint = true;
      if (e.code === 'KeyX' || e.code === 'KeyK') this.passPressed = true;
      if (e.code === 'Space' || e.code === 'KeyJ') {
        if (!e.repeat) { this.shootHeld = true; }
        e.preventDefault();
      }
      if (e.code === 'Enter') this.startPressed = true;
    });
    window.addEventListener('keyup', (e) => {
      const move = MOVE_KEYS[e.code];
      if (move) this.dir[move] = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.sprint = false;
      if (e.code === 'Space' || e.code === 'KeyJ') {
        if (this.shootHeld) this.shootReleased = true;
        this.shootHeld = false;
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.pointer.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    });
    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.clickTarget = {
        x: (e.clientX - rect.left) * (canvas.width / rect.width),
        y: (e.clientY - rect.top) * (canvas.height / rect.height),
      };
      this.startPressed = true;
    });
  }

  // Movement as a unit vector; diagonals are normalised so they are not faster.
  moveVector() {
    let x = (this.dir.right ? 1 : 0) - (this.dir.left ? 1 : 0);
    let y = (this.dir.down ? 1 : 0) - (this.dir.up ? 1 : 0);
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  }

  consumePass() { const p = this.passPressed; this.passPressed = false; return p; }
  consumeShootRelease() { const s = this.shootReleased; this.shootReleased = false; return s; }
  consumeStart() { const s = this.startPressed; this.startPressed = false; return s; }
  consumeClick() { const c = this.clickTarget; this.clickTarget = null; return c; }
}
