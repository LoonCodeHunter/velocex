import test from 'node:test';
import assert from 'node:assert/strict';
import vc, { ReactAdapter, AriaAdapter, DOMAdapter, MotionAdapter, createMotionDriver, vec } from '../dist/esm/index.js';
import { DOMAdapter as DOMSubpathAdapter } from '../dist/esm/react-dom/index.js';
import { ariaCapabilities } from '../dist/esm/react-aria/index.js';

test('ReactAdapter preserves the supplied namespace and detects only present APIs', () => {
  const useState = () => ['state', () => {}];
  const react = { version: '19.2.0', useState, useEffect: () => {}, createContext: value => ({ value }), startTransition: callback => callback() };
  const bridge = ReactAdapter(react);
  assert.equal(bridge.namespace, react);
  assert.equal(bridge.version, '19.2.0');
  assert.equal(bridge.supports('hooks'), true);
  assert.equal(bridge.supports('context'), true);
  assert.equal(bridge.supports('transitions'), true);
  assert.equal(bridge.supports('useOptimistic'), false);
  assert.equal(bridge.require('useState'), useState);
  assert.equal(bridge.bind('useState').original, useState);
  assert.throws(() => bridge.require('useOptimistic'), /does not expose/);
  assert.throws(() => ReactAdapter(undefined), /requires the installed React namespace/);
});

test('ReactAdapter function overload creates metadata without executing hooks', () => {
  let called = false; function useExample(){called=true;}
  const descriptor=ReactAdapter(useExample);
  assert.equal(called,false); assert.equal(descriptor.original,useExample); assert.equal(descriptor.kind,'react-hook');
});

test('DOMAdapter keeps client and server namespaces distinct and detects exports', () => {
  const createRoot=()=>({render(){},unmount(){}}); const renderToString=()=>'<div />';
  const bridge=DOMAdapter({dom:{createPortal(){}},client:{createRoot},server:{renderToString}});
  assert.equal(bridge.id,'react-dom'); assert.equal(bridge.supports('clientRendering'),true);
  assert.equal(bridge.supports('serverRendering'),true); assert.equal(bridge.namespaces.client.require('createRoot'),createRoot);
  assert.equal(bridge.namespaces.server.require('renderToString'),renderToString);
  assert.equal(bridge.namespaces.client.has('renderToString'),false);
  bridge.dispose(); assert.throws(()=>bridge.observeLifecycle({},()=>{}),/disposed/);
  assert.equal(DOMSubpathAdapter,DOMAdapter);
});

test('AriaAdapter accepts component, hook and scoped package namespaces', () => {
  const Button=()=>null; const useButton=()=>({}); const mergeProps=(...items)=>Object.assign({},...items);
  const aria=AriaAdapter({components:{Button,Dialog:()=>null},hooks:{useButton,mergeProps},packages:{'@react-aria/focus':{FocusScope:()=>null}}});
  assert.equal(aria.supports('interaction'),true); assert.equal(aria.supports('focus'),true);
  assert.equal(aria.require('Button'),Button); assert.equal(aria.require('useButton'),useButton);
  assert.equal(aria.packages['@react-aria/focus'].has('FocusScope'),true);
  assert.equal(aria.bind('useButton').original,useButton);
  assert.throws(()=>AriaAdapter({}),/requires at least one supplied/);
  assert.throws(()=>AriaAdapter({packages:{'not-a-react-aria-package':{x:1}}}),/Unsupported package/);
});

test('ariaCapabilities reports only capabilities present in a supplied namespace', () => {
  assert.deepEqual(ariaCapabilities(), []);
  assert.deepEqual(ariaCapabilities({ hooks: { useFocusRing() {} } }), ['focus']);
});

test('MotionAdapter registers and selects external drivers without normalising their APIs', async () => {
  let calls=0; const driver=createMotionDriver('gsap-test', async (_target,state,options)=>{calls+=1; assert.equal(state.opacity,1); assert.equal(options.duration,120); return {finished:Promise.resolve()};});
  const runtime=MotionAdapter(); runtime.register('gsap-test',driver);
  const selected=runtime.with({driver:'gsap-test',duration:120});
  const handle=selected.animate({}, {opacity:1}); await handle.finished;
  assert.equal(calls,1); selected.dispose(); runtime.dispose();
});

test('sparse vectors operate on huge finite dimensions without dense allocation', () => {
  const a=vec.sparse({dimensions:1_000_000_000,entries:[[5,3],[999_999_999,4]]});
  const b=vec.sparse({dimensions:1_000_000_000,entries:[[5,2],[7,9]]});
  assert.equal(a.nonZeroCount,2); assert.equal(a.get(999_999_999),4);
  assert.equal(a.dot(b),6); assert.equal(a.add(b).get(7),9);
  assert.equal(a.subtract(b).get(5),1); assert.equal(a.scale(2).get(5),6);
  assert.equal(a.magnitude(),5); assert.ok(Math.abs(a.distance(b)-Math.sqrt(98))<1e-10);
  assert.throws(()=>a.toArray(),/Cannot materialise/);
  assert.throws(()=>a.get(1_000_000_000),/index must be an integer/);
  assert.throws(()=>a.divide(b),/non-zero denominator at every coordinate/);
});

test('root vc namespace exposes adapters without importing external UI packages', () => {
  assert.equal(typeof vc.ReactAdapter,'function'); assert.equal(typeof vc.DOMAdapter,'function');
  assert.equal(typeof vc.AriaAdapter,'function'); assert.equal(typeof vec.sparse,'function');
});
