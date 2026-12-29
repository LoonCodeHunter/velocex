import { MotionAdapter, V } from 'velocex';

const motion = MotionAdapter({ duration: 280, easing: 'ease-out' });
const states = V({
  hidden: { opacity: 0, transform: 'translateY(12px)' },
  visible: { opacity: 1, transform: 'translateY(0px)' }
});

const target = document.querySelector('[data-velocex-card]');
if (!target) throw new Error('Add an element with data-velocex-card before running this example.');

const intro = motion.sequence()
  .animate(target, states.visible)
  .wait(160)
  .task(async signal => {
    if (!signal.aborted) target.setAttribute('data-intro-complete', 'true');
  });

await intro.play();
