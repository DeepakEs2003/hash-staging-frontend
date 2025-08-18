export type AppEvent = 'app:refresh' | 'analysis:completed';

export type EventPayload = any;

type Listener = (payload?: EventPayload) => void;

const listenersMap: Map<AppEvent, Set<Listener>> = new Map();

function ensureSet(event: AppEvent): Set<Listener> {
  let set = listenersMap.get(event);
  if (!set) {
    set = new Set();
    listenersMap.set(event, set);
  }
  return set;
}

export const eventBus = {
  on(event: AppEvent, listener: Listener) {
    ensureSet(event).add(listener);
  },
  off(event: AppEvent, listener: Listener) {
    const set = listenersMap.get(event);
    if (set) set.delete(listener);
  },
  emit(event: AppEvent, payload?: EventPayload) {
    const set = listenersMap.get(event);
    if (!set || set.size === 0) return;
    // Call listeners inside a setTimeout to avoid blocking UI thread
    setTimeout(() => {
      set.forEach((fn) => {
        try {
          fn(payload);
        } catch (err) {
          // eslint-disable-next-line no-console
          console.error('eventBus listener error for', event, err);
        }
      });
    }, 0);
  },
  clear(event?: AppEvent) {
    if (event) listenersMap.delete(event);
    else listenersMap.clear();
  },
}; 