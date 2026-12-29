import vc, {
  AdapterRegistry,
  ReactAdapter,
  DOMAdapter,
  AriaAdapter,
  createMotionDriver,
  MotionAdapter,
  V,
  computed,
  constrain,
  ifElse,
  integrate,
  signal,
  table,
  vec
} from 'velocex';
import { clamp, lerp } from 'velocex/math';
import { computed as computedFromCore } from 'velocex/core';
import { vecND } from 'velocex/nd';
import { frame, keyframes, sequence } from 'velocex/motion';
import { bind } from 'velocex/adapters';
import { DOMAdapter as DOMSubpath } from 'velocex/react-dom';
import { AriaAdapter as AriaSubpath } from 'velocex/react-aria';

const count = signal(2);
const doubled = computed(() => count.value * 2, [count]);
const limited = constrain(count, { min: 0, max: 10 });
interface NodeRow { id: number; name: string }
const rows = table<NodeRow>([{ id: 1, name: 'one' }]);
const vector = vec.nd(3, 1);
const next = integrate(vector, vecND(3, 0), vecND(3, 1), 0.016);
const states = V({ idle: { opacity: 0 }, active: { opacity: 1 } });
const motion = MotionAdapter();
const reactBridge = ReactAdapter({ version: '19.x', useState: () => [] });
const domBridge = DOMAdapter({ client: { createRoot: () => ({}) } });
const ariaBridge = AriaAdapter({ components: { Button: () => null }, hooks: { useButton: () => ({}) } });
const ariaSubpath = AriaSubpath({ components: { Button: () => null } });
const domSubpath = DOMSubpath({ dom: { createPortal: () => null } });
const sparseVector = vec.sparse({ dimensions: 1_000_000_000, entries: [[5, 2]] });
const customDriver = createMotionDriver('custom', async () => ({ finished: Promise.resolve() }));
const keyframeDriver = createMotionDriver(
  'custom-keyframes',
  async () => ({ finished: Promise.resolve() }),
  (_target, frames) => ({ finished: Promise.resolve(frames[0]?.offset) })
);
motion.register('custom', customDriver);
const customMotion = motion.useDriver('custom');
const entranceFrames = keyframes(frame({ opacity: 0 }, 0), frame({ opacity: 1 }, 1));
const keyframeAnimation = motion.animateKeyframes({}, entranceFrames, { duration: 240 });
const keyframeTimeline = motion.timeline().addKeyframes({}, entranceFrames, { duration: 240 });
const variationOpacity: number = states.active.opacity;
const clamped: number = clamp(5, 0, 3);
const interpolated: number = lerp(0, 10, 0.5);
const conditional: string = ifElse(true, () => 'yes', () => 'no');
const registry = new AdapterRegistry();
registry.register({ id: 'test', capabilities: ['motion'] });
const descriptor = bind(() => undefined, { kind: 'function' });
const chainedDescriptor = descriptor.bind(() => undefined);
const boundVariation = chainedDescriptor.V({ on: { opacity: 1 } });
const computedAgain = computedFromCore(() => count.value + 1, [count]);
const sequenceRun = sequence().wait(0);
const namespaceValue: number = vc.math.clamp(4, 0, 2);

void [doubled, limited, rows, next, motion, variationOpacity, clamped, interpolated, conditional,
  boundVariation, computedAgain, sequenceRun, namespaceValue, reactBridge, domBridge, ariaBridge, ariaSubpath, domSubpath, sparseVector, customMotion,
  keyframeAnimation, keyframeTimeline, keyframeDriver];
