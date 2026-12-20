/**
 * Runs the one testdoc posted to it and posts back what the run produced.
 * `runInWorker` in `test-docs.ts` starts a fresh one for each testdoc.
 *
 * @module
 */
import { runInProcess, type TestdocEntry } from "./test-docs.ts";

self.onmessage = async (event: MessageEvent<TestdocEntry>) => {
  self.postMessage(await runInProcess(event.data));
};
