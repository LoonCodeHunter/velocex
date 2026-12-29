import { useState } from 'react';
import { useVelocexMotion } from 'velocex/react';

export function AnimatedPanel() {
  const [open, setOpen] = useState(false);
  const motion = useVelocexMotion<HTMLDivElement>({ duration: 220, easing: 'ease-out' });

  function toggle() {
    const next = !open;
    setOpen(next);
    motion.animate({
      opacity: next ? 1 : 0.72,
      transform: next ? 'translateY(0px)' : 'translateY(8px)'
    });
  }

  return <section>
    <button type="button" aria-expanded={open} onClick={toggle}>Toggle panel</button>
    <div ref={motion.ref} data-animating={motion.isAnimating}>
      Velocex coordinates the visual transition; React owns the UI state.
    </div>
    <button type="button" onClick={motion.cancel}>Cancel motion</button>
  </section>;
}
