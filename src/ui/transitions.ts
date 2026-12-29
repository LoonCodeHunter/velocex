import type { MotionConfig, MotionState } from '../motion/types.js';
import { transitions } from '../motion/transitions.js';
export interface UITransition { readonly from: MotionState; readonly to: MotionState; readonly config: MotionConfig; }
export function createTransition(from: MotionState, to: MotionState, config: MotionConfig = {}): UITransition { return Object.freeze({ from: Object.freeze({ ...from }), to: Object.freeze({ ...to }), config: Object.freeze({ ...transitions.standard, ...config }) }); }
export function enterExit(enter: MotionState, exit: MotionState, config: MotionConfig = {}): { readonly enter: UITransition; readonly exit: UITransition } { return Object.freeze({ enter: createTransition(exit, enter, config), exit: createTransition(enter, exit, config) }); }
