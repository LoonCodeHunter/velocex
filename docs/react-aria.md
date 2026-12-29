# React Aria integration

Pass the installed component and hook namespaces to `AriaAdapter`. Optional package namespaces can be supplied by their exact package names.

```ts
import * as Components from 'react-aria-components';
import * as Hooks from 'react-aria';
import * as Focus from '@react-aria/focus';
import { AriaAdapter } from 'velocex/react-aria';

const aria = AriaAdapter({
  components: Components,
  hooks: Hooks,
  packages: { '@react-aria/focus': Focus }
});
```

`supports()`, `get()`, `require()` and `bind()` operate on the namespaces provided. `require()` throws a clear error when the supplied package version does not expose a requested export.

The adapter does not recreate React Aria components, hooks, keyboard behaviour, focus management, accessible names, screen-reader semantics or prop-merging logic. Keep those behaviours in React Aria and coordinate motion around them.
