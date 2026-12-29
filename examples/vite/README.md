# Vite integration

The example targets Velocex 0.1.0. The npm registry does not currently have a `velocex` release. To use the local source checkout, build it first:

```bash
npm ci
npm run build
```

Then, from the Vite application beside the package checkout, install that local package:

```bash
npm install ../velocex
```

```ts
import { signal, MotionAdapter } from 'velocex';
import { vecND } from 'velocex/nd';

const count = signal(0);
const motion = MotionAdapter({ duration: 240 });
const worldPosition = vecND(3, 0);
```

Velocex's core is framework-agnostic. Add `react` only when using `velocex/react` hooks.
