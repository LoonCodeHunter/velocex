import { MotionAdapter, V, vec, velo } from 'velocex';

const value = velo(1);
const variation = V({ visible: { opacity: 1 } });
const motion = MotionAdapter();
const vector = vec.nd(3, 0);
void [value, variation, motion, vector];
