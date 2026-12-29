import { createMotionDriver, MotionAdapter } from 'velocex';

/**
 * A Velocex driver that adds logging while leaving animation execution to WAAPI.
 * This is an example bridge, not a bundled GSAP/Motion/React Spring adapter.
 */
export const loggingDriver = createMotionDriver('logging-waapi', (target, state, options) => {
  const element = typeof target === 'string' ? document.querySelector(target) : target;
  if (!(element instanceof Element) || typeof element.animate !== 'function') {
    throw new TypeError('The logging driver requires a Web Animations API Element target.');
  }
  console.info('[Velocex external driver]', { element, state, options });
  return element.animate([state as Keyframe], options as KeyframeAnimationOptions);
});

const runtime = MotionAdapter();
runtime.register('logging-waapi', loggingDriver);
export const motion = runtime.useDriver('logging-waapi');
