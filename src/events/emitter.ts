export type EventMap = Record<string, unknown>;
export type EventListener<T> = (payload: T) => void;
export class Emitter<TEvents extends EventMap = EventMap> {
  #listeners = new Map<keyof TEvents, Set<EventListener<unknown>>>();
  on<K extends keyof TEvents>(type: K, listener: EventListener<TEvents[K]>): () => void { if (typeof listener !== 'function') throw new TypeError('listener must be a function'); let set = this.#listeners.get(type); if (!set) { set = new Set(); this.#listeners.set(type, set); } set.add(listener as EventListener<unknown>); return () => this.off(type, listener); }
  once<K extends keyof TEvents>(type: K, listener: EventListener<TEvents[K]>): () => void { let stop = () => {}; stop = this.on(type, payload => { stop(); listener(payload); }); return stop; }
  off<K extends keyof TEvents>(type: K, listener: EventListener<TEvents[K]>): boolean { const set = this.#listeners.get(type); if (!set) return false; const removed = set.delete(listener as EventListener<unknown>); if (!set.size) this.#listeners.delete(type); return removed; }
  emit<K extends keyof TEvents>(type: K, payload: TEvents[K]): void { const errors: unknown[] = []; for (const listener of [...(this.#listeners.get(type) ?? [])]) { try { listener(payload); } catch (error) { errors.push(error); } } if (errors.length) throw new AggregateError(errors, `Listeners for event ${String(type)} failed`); }
  clear(type?: keyof TEvents): void { if (type === undefined) this.#listeners.clear(); else this.#listeners.delete(type); }
  listenerCount(type: keyof TEvents): number { return this.#listeners.get(type)?.size ?? 0; }
}
