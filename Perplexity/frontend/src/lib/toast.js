// Minimal toast bus: call toast("message") from anywhere, <Toaster /> renders them.
const listeners = new Set();
let nextId = 1;

export function toast(message, { tone = "default", duration = 3200 } = {}) {
  const item = { id: nextId++, message, tone, duration };
  listeners.forEach((listener) => listener(item));
}

toast.error = (message, options) => toast(message, { ...options, tone: "error" });

export function subscribeToasts(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
