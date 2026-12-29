import { MotionAdapter, frame, keyframes } from 'velocex';

const panel = {
  animate(frames, options) {
    console.log('Web Animations request:', { frames, options });
    return {
      finished: Promise.resolve(),
      play() {},
      pause() {},
      cancel() {},
      finish() {},
      reverse() {}
    };
  }
};

const entrance = keyframes(
  frame({ opacity: 0, transform: 'translateY(8px)' }, 0),
  { state: { opacity: 0.6, transform: 'translateY(2px)' }, offset: 0.7, easing: 'ease-out' },
  frame({ opacity: 1, transform: 'translateY(0)' }, 1)
);

const motion = MotionAdapter({ duration: 280, reducedMotion: 'never' });
try {
  await motion.timeline()
    .addKeyframes(panel, entrance)
    .add(panel, { transform: 'translateY(0)' }, { at: 280, duration: 160 })
    .play();
} finally {
  motion.dispose();
}
