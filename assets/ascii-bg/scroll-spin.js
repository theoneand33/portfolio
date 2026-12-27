import { Raycaster, Vector2 } from 'three';

const TURN = 2 * Math.PI;

export function scrollSpin({ canvas, camera, model, resize, draw }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  let turn;
  let inside = false;
  let frame;

  function schedule() {
    frame ??= requestAnimationFrame(render);
  }

  function render() {
    frame = null;
    if (reduced.matches) {
      turn?.cancel();
      turn = null;
      inside = false;
      draw(0);
      return;
    }
    // Two screens per revolution. Keep the tilt tied to scroll even during a hover turn.
    const angle = Math.max(0, scrollY) / innerHeight * Math.PI;
    if (turn?.playState === 'finished') turn = null;
    draw(angle, (turn?.effect.getComputedTiming().progress ?? 0) * TURN);
    if (turn) schedule();
  }

  new ResizeObserver(() => { resize(); schedule(); }).observe(canvas);
  reduced.addEventListener('change', schedule);
  window.addEventListener('scroll', () => {
    if (!reduced.matches) schedule();
  });

  // Hit-test the mesh without making the background canvas intercept portfolio links.
  const ray = new Raycaster();
  const pointer = new Vector2();
  window.addEventListener('pointermove', event => {
    if (turn || reduced.matches || !fine.matches || event.pointerType === 'touch') return;
    const { left, top, width, height } = canvas.getBoundingClientRect();
    pointer.set(2 * (event.clientX - left) / width - 1, 1 - 2 * (event.clientY - top) / height);
    ray.setFromCamera(pointer, camera);
    const wasInside = inside;
    inside = ray.intersectObject(model).length > 0;
    if (wasInside || !inside) return;

    // Sample the kit's image timing on the 3D model, leaving the glyph grid fixed.
    const style = getComputedStyle(canvas);
    turn = new Animation(new KeyframeEffect(null, [], {
      duration: parseFloat(style.getPropertyValue('--m-image')),
      easing: style.getPropertyValue('--m-ease-io'),
    }), document.timeline);
    turn.play();
    schedule();
  });
  document.documentElement.addEventListener('pointerleave', () => { inside = false; });
}
