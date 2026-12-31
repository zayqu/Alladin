import test from "node:test";
import assert from "node:assert/strict";
import { connectionProblem } from "./connection.js";

test("only a request without an answer may be the internet", () => {
  assert.equal(connectionProblem(new Error("Network Error")), "offline");
  assert.equal(connectionProblem({ code: "ECONNABORTED" }), "offline");
  for (const [status, problem] of [[401, "server"], [403, "server"], [404, "missing"], [429, "busy"], [500, "server"], [200, "server"]]) {
    assert.equal(connectionProblem({ response: { status } }), problem);
  }
});
