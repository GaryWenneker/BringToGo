import { test } from 'node:test';
import assert from 'node:assert/strict';
import { body } from '../src/lib/http';

function request(origin: string | undefined, data: unknown = { dish: 'Mini-quiches' }, contentType = 'application/json') {
  return new Request('https://netlify-internal-runtime.example/api/events/fixture/contributions', {
    method: 'POST',
    headers: {
      ...(origin ? { origin } : {}),
      'content-type': contentType,
    },
    body: typeof data === 'string' ? data : JSON.stringify(data),
  });
}

test('a contribution from the main site URL is accepted, whatever URL the runtime reports', async () => {
  const previous = process.env.URL;
  process.env.URL = 'https://bringtogo.netlify.app';
  try {
    assert.deepEqual(await body(request('https://buurtjes-tussen-de-kerken.netlify.app')), { dish: 'Mini-quiches' });
    assert.deepEqual(await body(request('https://main--buurtjes-tussen-de-kerken.netlify.app')), { dish: 'Mini-quiches' });
    assert.deepEqual(await body(request(undefined)), { dish: 'Mini-quiches' });
  } finally {
    if (previous === undefined) delete process.env.URL;
    else process.env.URL = previous;
  }
});

test('non-JSON posts are still rejected, so other sites cannot submit plain forms', async () => {
  await assert.rejects(body(request('https://other-example.invalid', 'dish=x', 'application/x-www-form-urlencoded')), { status: 400 });
  await assert.rejects(body(request(undefined, 'dish=x', 'text/plain')), { status: 400 });
});
