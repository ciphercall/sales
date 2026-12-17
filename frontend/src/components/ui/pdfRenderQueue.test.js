import { expect, it } from "vitest";
import { queuePdfRender } from "./pdfRenderQueue";
it("does not overlap layout jobs when a new preview supersedes an active one", async () => {
  let finish;
  const events = [];
  const first = queuePdfRender(() => {
    events.push("first");
    return new Promise((resolve) => {
      finish = resolve;
    });
  });
  const second = queuePdfRender(() => {
    events.push("second");
    return "pdf2";
  });
  await Promise.resolve();
  expect(events).toEqual(["first"]);
  finish("pdf1");
  expect(await first).toBe("pdf1");
  expect(await second).toBe("pdf2");
  expect(events).toEqual(["first", "second"]);
});
it("skips stale queued previews and recovers after renderer failures", async () => {
  await expect(
    queuePdfRender(() => {
      throw new Error("layout failed");
    }),
  ).rejects.toThrow("layout failed");
  let invoked = false;
  expect(
    await queuePdfRender(
      () => {
        invoked = true;
      },
      () => false,
    ),
  ).toBeNull();
  expect(invoked).toBe(false);
  expect(await queuePdfRender(() => "next PDF")).toBe("next PDF");
});
