// Keyboard + mouse + touch input. One job: turn raw events into game
// actions (jump / duck / start / restart / pause / mute) and expose the
// currently held keys. No game logic lives here.
export function createInput(canvas, hooks) {
  const keys = new Set();
  const held = { jump: false, duck: false };

  function pressJump() {
    held.jump = true;
    hooks.onJump();
  }
  function releaseJump() {
    held.jump = false;
    hooks.onJumpRelease();
  }

  function onKeyDown(e) {
    if (e.repeat) return;
    const k = e.code;
    keys.add(k);
    if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW') {
      e.preventDefault();
      pressJump();
    } else if (k === 'ArrowDown' || k === 'KeyS') {
      e.preventDefault();
      held.duck = true;
      hooks.onDuck(true);
    } else if (k === 'KeyR') {
      hooks.onRestart();
    } else if (k === 'KeyP' || k === 'Escape') {
      hooks.onPause();
    } else if (k === 'KeyM') {
      hooks.onMute();
    } else if (k === 'Enter') {
      hooks.onStart();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      releaseJump();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      held.duck = false;
      hooks.onDuck(false);
    }
  }

  function onPointerDown(e) {
    e.preventDefault();
    // Clicking the mute corner toggles sound instead of jumping.
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    if (x > canvas.width - 90 && y < 70) {
      hooks.onMute();
      return;
    }
    pressJump();
  }

  function onPointerUp() {
    releaseJump();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    isDuckHeld() {
      return held.duck;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
    },
  };
}
