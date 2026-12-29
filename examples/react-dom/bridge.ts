import * as ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';
import * as ReactDOMServer from 'react-dom/server';
import { DOMAdapter } from 'velocex/react-dom';

export const dom = DOMAdapter({ dom: ReactDOM, client: ReactDOMClient, server: ReactDOMServer });
export const canHydrate = dom.supports('clientRendering') && dom.namespaces.client?.has('hydrateRoot') === true;
