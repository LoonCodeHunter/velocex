import vc, {
  velo, computed, table, vec, vecND, integrate,
  V, MotionAdapter, AdapterRegistry
} from 'velocex';

const speed = velo(240);
const label = computed(() => speed.value > 200 ? 'fast' : 'steady', [speed]);
speed.value = 120;
console.log('derived speed label:', label.value);

const nodes = table([{ id: 1, label: 'A' }]);
nodes.insert({ id: 2, label: 'B' });
console.log('table rows:', nodes.rows.length);

const position = vec.nd(386, 0);
const next = integrate(position, vecND(386, 2), vecND(386, 0), 0.016);
console.log('386D next position, first coordinate:', next.position.toArray()[0]);

const states = V({ hidden: { opacity: 0 }, visible: { opacity: 1 } });
const sequence = MotionAdapter().sequence()
  .task(async signal => {
    if (!signal.aborted) console.log('variation:', states.get('visible'));
  })
  .wait(5)
  .parallel(
    async signal => { if (!signal.aborted) console.log('parallel branch A'); },
    async signal => { if (!signal.aborted) console.log('parallel branch B'); }
  );
await sequence.play();

const registry = new AdapterRegistry();
registry.register({ id: 'demo', capabilities: ['example'] });
console.log('namespace math clamp:', vc.math.clamp(12, 0, 10));
console.log('registered adapter:', registry.has('demo'));

label.dispose();
speed.dispose();
nodes.dispose();
registry.clear();
