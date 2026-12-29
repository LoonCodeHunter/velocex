import { useButton } from 'react-aria';
import { useVelocexMotion } from 'velocex/react';
import { AriaAdapter } from 'velocex/react-aria';

// Descriptor only: the adapter records a hook capability, it does not invoke hooks.
export const ariaButtonBinding = AriaAdapter(useButton);

export function AccessiblePress() {
  const motion = useVelocexMotion<HTMLButtonElement>({ duration: 120 });
  const { buttonProps } = useButton({
    onPress() {
      motion.animate({ transform: 'scale(0.97)' });
    }
  }, motion.ref);

  return <button {...buttonProps} ref={motion.ref}>Press me</button>;
}
