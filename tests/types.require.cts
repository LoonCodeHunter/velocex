import velocex = require('velocex');
import { MotionAdapter } from 'velocex/motion';
import { vecND } from 'velocex/nd';
const motion = MotionAdapter({ duration: 120 });
const vector = vecND(3, 1);
const clampResult: number = velocex.clamp(3, 0, 2);
void [motion, vector, clampResult, velocex.default];
