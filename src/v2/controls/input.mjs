export function drivingInput(reset) {
  const keys = new Set();
  const mapped = ['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyR'];
  let resetDown = false;
  window.addEventListener('keydown', e => {
    if (!mapped.includes(e.code) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code==='Space' && e.target.closest?.('button,summary')) return;
    e.preventDefault();
    if (e.code==='KeyR' && !e.repeat) reset();
    keys.add(e.code);
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  const down = (...codes) => Number(codes.some(code => keys.has(code)));
  return () => {
    const pad = Array.from(navigator.getGamepads?.() || []).find(p => p?.mapping==='standard');
    const value = i => pad?.buttons[i]?.value || 0;
    if (value(3)>.5 && !resetDown) reset();
    resetDown = value(3)>.5;
    const stick = pad?.axes[0] || 0;
    const keyboardSteer = down('KeyA','ArrowLeft')-down('KeyD','ArrowRight');
    return { pad:!!pad, forward:Math.max(down('KeyW','ArrowUp'),value(7)),
      backward:Math.max(down('KeyS','ArrowDown'),value(6)), brake:Math.max(down('Space'),value(0)),
      steer:keyboardSteer || -Math.sign(stick)*Math.max(0,(Math.abs(stick)-.09)/.91) };
  };
}

export function pedals(input,sample) {
  const reverse = sample.gear < 0;
  const opposite = reverse ? input.forward : input.backward;
  const current = reverse ? input.backward : input.forward;
  if (opposite > 0 && current===0 && sample.speed < .5) {
    return {direction:reverse ? 1 : -1, throttle:opposite, brake:input.brake, steer:input.steer};
  }
  return {throttle:current, brake:Math.max(input.brake,opposite), steer:input.steer};
}
