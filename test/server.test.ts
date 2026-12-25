import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {createRequestHandler} from "../src/server.ts";

test("only authenticated service requests reach the directory, without caching account data", async t => {
  const serviceToken = "a".repeat(48);
  let calls = 0;
  const server = createServer(createRequestHandler({
    async signIn() { calls++; return {username:"example"}; }
  },{serviceToken}));
  await new Promise<void>(resolve => server.listen(0,"127.0.0.1",resolve));
  t.after(() => { server.close(); });
  const addr = server.address();
  assert.ok(addr && typeof addr !== "string");
  const post = headers => fetch("http://127.0.0.1:"+addr.port+"/sign-in",{
    method:"POST",headers:{...headers,"content-type":"application/json"},
    body:JSON.stringify({email:"user@example.com"})
  });
  const authorization = "Bearer " + serviceToken;
  for (const headers of [{},{authorization:"Bearer wrong"},{authorization,origin:"https://lumaris.test"}]) {
    assert.equal((await post(headers)).status,403);
  }
  assert.equal(calls,0);
  const response = await post({authorization});
  assert.equal(calls,1);
  assert.equal(response.headers.get("access-control-allow-origin"),null);
  assert.match(response.headers.get("cache-control"),/no-store/);
  assert.deepEqual(await response.json(),{username:"example"});
});
