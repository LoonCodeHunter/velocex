# React DOM integration

Import React DOM entry points separately and pass the namespaces to `DOMAdapter`. The adapter does not render components or replace React DOM.

```ts
import * as ReactDOM from 'react-dom';
import * as Client from 'react-dom/client';
import * as Server from 'react-dom/server';
import { DOMAdapter } from 'velocex/react-dom';

const dom = DOMAdapter({ dom: ReactDOM, client: Client, server: Server });
console.log(dom.supports('clientRendering'));
```

The bridge detects the exports present in each supplied namespace. Client, server and static capabilities remain separated. Browser-only `observe()` and `observeLifecycle()` require the corresponding platform APIs and a live DOM element. Call `dispose()` when the adapter's owner is finished.

Velocex does not implement `createRoot`, hydration, portals, server streaming or any React DOM renderer API. It returns the exact references supplied by the application through `namespaces`.
