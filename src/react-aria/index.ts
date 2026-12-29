import { bind, type BindingDescriptor, type BindingOptions } from '../adapters/binding.js';
import { createNamespaceBridge, type NamespaceBridge } from '../adapters/namespace.js';

export interface AriaAdapterInput {
  readonly components?: object;
  readonly hooks?: object;
  readonly packages?: Readonly<Record<string, object>>;
}
export interface AriaBridge {
  readonly id: 'react-aria';
  readonly capabilities: readonly string[];
  readonly components?: NamespaceBridge;
  readonly hooks?: NamespaceBridge;
  readonly packages: Readonly<Record<string, NamespaceBridge>>;
  supports(capabilityOrExport: string): boolean;
  get<T = unknown>(name: string): T | undefined;
  require<T = unknown>(name: string): T;
  bind(name: string, options?: BindingOptions): BindingDescriptor<Function>;
}
const COMPONENT_GROUPS = {
  collections: ['GridList','ListBox','ListBoxItem','Table','TagGroup'], menus: ['Menu','MenuItem','MenuSection','MenuTrigger','SubmenuTrigger'],
  forms: ['Checkbox','CheckboxGroup','NumberField','RadioGroup','SearchField','Slider','Switch','TextField','ComboBox','Select'],
  dates: ['Calendar','RangeCalendar','DateField','DatePicker','DateRangePicker','TimeField'],
  overlays: ['Dialog','Modal','Popover','Tooltip','MenuTrigger'], navigation: ['Breadcrumbs','Link','Tabs'],
  interaction: ['Button','ToggleButton','Autocomplete'], semantics: ['Header','Keyboard','Separator','Text']
} as const;
const HOOK_GROUPS = {
  buttons: ['useButton','useToggleButton'], forms: ['useCheckbox','useSlider','useComboBox','useSelect','useNumberField','useSwitch'],
  focus: ['useFocusRing'], dates: ['useDateRangePicker','useCalendar'], collections: ['useGridList'],
  propComposition: ['mergeProps'], renderProps: ['useRenderProps','useContextProps']
} as const;

/** Bridges only the exact React Aria namespaces supplied by the consumer. */
export function AriaAdapter(input: AriaAdapterInput): AriaBridge {
  if (!input || typeof input !== 'object') throw new TypeError('AriaAdapter expects { components, hooks, packages }');
  if (!input.components && !input.hooks && !Object.keys(input.packages ?? {}).length) throw new TypeError('AriaAdapter requires at least one supplied React Aria namespace');
  const components = input.components ? createNamespaceBridge('react-aria-components', input.components, COMPONENT_GROUPS) : undefined;
  const hooks = input.hooks ? createNamespaceBridge('react-aria', input.hooks, HOOK_GROUPS) : undefined;
  const packages: Record<string, NamespaceBridge> = {};
  for (const [name, namespace] of Object.entries(input.packages ?? {})) {
    if (!name.startsWith('@react-aria/') && name !== 'react-aria' && name !== 'react-aria-components') throw new TypeError(`Unsupported package namespace key: ${name}`);
    const packageCapability = name.slice('@react-aria/'.length);
    packages[name] = createNamespaceBridge(name, namespace, { package: Object.keys(namespace) }, { groups: { [packageCapability]: Object.keys(namespace) } });
  }
  const packageMap = Object.freeze(packages);
  const packageBridges = Object.values(packageMap);
  const capabilities = new Set<string>();
  for (const bridge of [components, hooks, ...packageBridges]) for (const cap of bridge?.capabilities ?? []) capabilities.add(cap);
  const getExport = <T>(name: string): T | undefined => components?.get<T>(name) ?? hooks?.get<T>(name) ?? packageBridges.map(bridge => bridge.get<T>(name)).find(value => value !== undefined);
  return Object.freeze({
    id: 'react-aria' as const, capabilities: Object.freeze([...capabilities].sort()),
    ...(components ? { components } : {}), ...(hooks ? { hooks } : {}), packages: packageMap,
    supports(value: string) { return capabilities.has(value) || !!components?.supports(value) || !!hooks?.supports(value) || packageBridges.some(bridge => bridge.supports(value)); },
    get: getExport,
    require<T = unknown>(name: string) { const value = getExport<T>(name); if (value === undefined) throw new Error(`React Aria integration does not expose "${name}" in the supplied package namespaces`); return value; },
    bind(name: string, options: BindingOptions = {}) { const value = getExport<unknown>(name); if (value === undefined) throw new Error(`React Aria integration does not expose "${name}" in the supplied package namespaces`); if (typeof value !== 'function') throw new TypeError(`${name} is not a function`); return bind(value, { ...options, kind: options.kind ?? 'react-aria-function', capabilities: [...(options.capabilities ?? []), 'accessibility'] }); }
  });
}
export function ariaCapabilities(input?: AriaAdapterInput): readonly string[] {
  return input ? AriaAdapter(input).capabilities : Object.freeze([]);
}
export { AriaAdapter as ReactAriaAdapter };
