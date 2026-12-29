export * from './core/index.js';
export { MAX_VECTOR_DIMENSIONS, vec, vecND, vectorFrom, vec1, vec2, vec3, vec4, add, subtract, multiply, divide, dot, cross, lerpVector, interpolateVector, project, reflect, integrate, integrateArray, integrateScalar, integrateVelocity, integratePosition, differentiate, matrix, identity, transpose, multiplyMatrices, applyMatrix, rotation2D, translation2D, scale2D, rotate, translate } from './nd/index.js';
export { magnitude as vectorMagnitude, distance as vectorDistance, normalizeVector, scaleVector as vectorScale } from './nd/vector.js';
export * from './physics/index.js';
export * from './motion/index.js';
export * from './motion-driver/index.js';
export * from './adapters/index.js';
export * from './strings/index.js';
export * from './collections/index.js';
export * from './events/index.js';
export { shape, point, rect, containsPoint, intersects, area, center } from './geometry/index.js';
export type { Point2D, Rect } from './geometry/index.js';
export * from './interaction/index.js';
export * from './ui/index.js';
export * from './performance/index.js';
export * from './devtools/index.js';
export { chain, repeatTask, repeat, loop } from './sequences/index.js';
export { variation, variants, createVariation, mergeVariations, resolveVariation, applyVariation } from './variations/index.js';
import * as core from './core/index.js';
import * as nd from './nd/index.js';
import * as physics from './physics/index.js';
import * as motion from './motion/index.js';
import * as motionDriver from './motion-driver/index.js';
import * as adapters from './adapters/index.js';
import * as strings from './strings/index.js';
import * as collections from './collections/index.js';
import * as events from './events/index.js';
import * as geometry from './geometry/index.js';
import * as interaction from './interaction/index.js';
import * as ui from './ui/index.js';
import * as performanceTools from './performance/index.js';
import * as devtools from './devtools/index.js';
import { enableDebug, inspect as inspectTarget, profile, profileReport } from './devtools/debug.js';

/** Public convenience namespace; every member is backed by an exported implementation. */
export const vc = Object.freeze({
  ...core, ...physics, ...motion, ...adapters,
  math: Object.freeze({ ...core }),
  strings: Object.freeze({ ...strings }),
  collections: Object.freeze({ ...collections }),
  events: Object.freeze({ ...events }),
  vec: nd.vec,
  nd: Object.freeze({ ...nd }),
  physics: Object.freeze({ ...physics }),
  motion: Object.freeze({ ...motion }),
  motionDriver: Object.freeze({ ...motionDriver }),
  adapters: Object.freeze({ ...adapters }),
  geometry: Object.freeze({ ...geometry }),
  interaction: Object.freeze({ ...interaction }),
  ui: Object.freeze({ ...ui }),
  performance: Object.freeze({ ...performanceTools }),
  debug: Object.freeze({ ...devtools, enable: enableDebug, inspect: inspectTarget, profile, profileReport })
});
export default vc;
