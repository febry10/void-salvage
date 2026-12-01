// Starlight Salvage — keyboard and mouse input. One clear job: turn raw
// browser events into a small, frame-stable input state the world reads.
export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    fire: false,
    firePressed: false,
    restartPressed: false,
    startPressed: false,
    mouseX: 640,
    mouseY: 400,
    mouseDown: false,
    mouseActive: false,
    anyKey: false,
  };

  const keyMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'fire',
  };

  function toGameCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 800,
    };
  }

  window.addEventListener('keydown', (event) => {
    const field = keyMap[event.code];
    if (field) {
      if (field === 'fire' && !input.fire) input.firePressed = true;
      input[field] = true;
      event.preventDefault();
    }
    if (event.code === 'KeyR') input.restartPressed = true;
    if (event.code === 'Enter' || event.code === 'Space') input.startPressed = true;
    if (event.code === 'KeyM') input.mutePressed = true;
    input.anyKey = true;
  });
  window.addEventListener('keyup', (event) => {
    const field = keyMap[event.code];
    if (field) input[field] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toGameCoords(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseActive = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toGameCoords(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.firePressed = true;
    input.startPressed = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  // Edge-triggered flags are consumed once per frame by the world.
  input.consumeFrame = function consumeFrame() {
    const pressed = { fire: input.firePressed, restart: input.restartPressed, start: input.startPressed, mute: !!input.mutePressed };
    input.firePressed = false;
    input.restartPressed = false;
    input.startPressed = false;
    input.mutePressed = false;
    return pressed;
  };

  return input;
}
