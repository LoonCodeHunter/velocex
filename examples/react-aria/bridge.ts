import * as Components from 'react-aria-components';
import * as Hooks from 'react-aria';
import * as Focus from '@react-aria/focus';
import { AriaAdapter } from 'velocex/react-aria';

export const aria = AriaAdapter({ components: Components, hooks: Hooks, packages: { '@react-aria/focus': Focus } });
export const focusScopeAvailable = aria.supports('focus');
