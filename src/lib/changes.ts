/** Anything the learner saved on this device (progress, settings, profiles): the cloud sync listens here. */
const listeners = new Set<() => void>();
export const onLocalChange = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));
export const notifyLocalChange = () => listeners.forEach((fn) => fn());
