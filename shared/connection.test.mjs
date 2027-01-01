import test from "node:test";
import assert from "node:assert/strict";
import { connectionProblem, retryDelay, wrongAnswer } from "./connection.js";

test("only a request without an answer may be the internet", () => {
  assert.equal(connectionProblem(new Error("Network Error")), "offline");
  assert.equal(connectionProblem({ code: "ECONNABORTED" }), "offline");
  for (const [status, problem] of [[401, "server"], [403, "server"], [404, "missing"], [429, "busy"], [500, "server"], [200, "server"]]) {
    assert.equal(connectionProblem({ response: { status } }), problem);
  }
});

test("an answer we cannot read is our problem, and never called the internet", () => {
  assert.equal(connectionProblem(wrongAnswer("Invalid catalog response")), "server");
});

test("the app waits longer after each failure, and as long as the server asks", () => {
  assert.deepEqual([1, 2, 3, 20].map((n) => retryDelay(n, null, 0)), [10_000, 20_000, 40_000, 300_000]);
  assert.equal(retryDelay(1, null, 1), 13_000);
  assert.equal(retryDelay(1, { response: { status: 429, headers: { "retry-after": "60" } } }, 0), 60_000);
});
