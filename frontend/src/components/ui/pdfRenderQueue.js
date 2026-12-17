// React-PDF's layout engine is shared between previews. Keep layout jobs serial,
// including a job whose component has unmounted while it was rendering.
let pending = Promise.resolve();
export function queuePdfRender(render, isCurrent = () => true) {
  const job = pending.then(() => (isCurrent() ? render() : null));
  pending = job.then(
    () => undefined,
    () => undefined,
  );
  return job;
}
