/** Run the same steps synchronously in review tools, or in short slices in the game. */
export function finishSteps<T>(steps: Generator<void, T>): T {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

interface BackgroundScheduler {
  postTask?<T>(task: () => Promise<T>, options: { priority: "background" }): Promise<T>;
  yield?(): Promise<void>;
}

export function finishInSlices<T>(steps: Generator<void, T>): Promise<T> {
  const scheduler = (globalThis as typeof globalThis & { scheduler?: BackgroundScheduler }).scheduler;
  if (typeof scheduler?.postTask === "function" && typeof scheduler.yield === "function") {
    // Continuations inherit background priority instead of delaying narration downloads.
    const yieldToMain = scheduler.yield.bind(scheduler);
    return scheduler.postTask(() => runSlices(steps, yieldToMain), { priority: "background" });
  }
  return runSlices(steps, () => new Promise((resolve) => setTimeout(resolve, 0)));
}

async function runSlices<T>(steps: Generator<void, T>, yieldToMain: () => Promise<void>): Promise<T> {
  const budgetMs = 5;
  await yieldToMain();
  let deadline = performance.now() + budgetMs;
  let step = steps.next();
  while (!step.done) {
    if (performance.now() >= deadline) {
      await yieldToMain();
      deadline = performance.now() + budgetMs;
    }
    step = steps.next();
  }
  return step.value;
}
