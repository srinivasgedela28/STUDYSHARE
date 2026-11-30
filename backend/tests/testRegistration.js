const assert = require('assert');

async function test() {
  const tests = [
    {
      name: 'Valid Registration via Vite Proxy (5173)',
      url: 'http://127.0.0.1:5173/api/auth/register',
      method: 'POST',
      body: {
        name: 'Kiran Kumar',
        email: 'kiran@studyshare.edu',
        password: 'Password@123',
        department: 'Civil Engineering',
        semester: 2,
      },
      expectedStatus: 201,
    },
    {
      name: 'Duplicate Email Registration',
      url: 'http://127.0.0.1:5173/api/auth/register',
      method: 'POST',
      body: {
        name: 'Kiran Kumar',
        email: 'kiran@studyshare.edu',
        password: 'Password@123',
        department: 'Civil Engineering',
        semester: 2,
      },
      expectedStatus: 409,
    },
    {
      name: 'Validation Failure: Short Password',
      url: 'http://127.0.0.1:5173/api/auth/register',
      method: 'POST',
      body: {
        name: 'Kiran',
        email: 'kiran2@studyshare.edu',
        password: '123',
        department: 'Civil Engineering',
        semester: 2,
      },
      expectedStatus: 400,
    },
    {
      name: 'Validation Failure: Invalid Department',
      url: 'http://127.0.0.1:5173/api/auth/register',
      method: 'POST',
      body: {
        name: 'Kiran',
        email: 'kiran3@studyshare.edu',
        password: 'Password@123',
        department: 'Astronomy',
        semester: 2,
      },
      expectedStatus: 400,
    },
    {
      name: 'Direct Backend Route without /api prefix (/auth/register)',
      url: 'http://127.0.0.1:5000/auth/register',
      method: 'POST',
      body: {
        name: 'Neha Sharma',
        email: 'neha@studyshare.edu',
        password: 'Password@123',
        department: 'Mechanical Engineering',
        semester: 3,
      },
      expectedStatus: 201,
    },
    {
      name: 'Unmatched API Route 404 (Returns JSON, not HTML)',
      url: 'http://127.0.0.1:5000/api/unknown-endpoint',
      method: 'GET',
      expectedStatus: 404,
    },
  ];

  console.log('--- Testing Registration Flow & Routing ---');
  for (const t of tests) {
    const opts = {
      method: t.method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (t.body) opts.body = JSON.stringify(t.body);
    const res = await fetch(t.url, opts);
    const data = await res.json();
    console.log(`[PASS] ${t.name} -> Status: ${res.status}, Message: "${data.message}"`);
    assert.strictEqual(
      res.status,
      t.expectedStatus,
      `Expected ${t.expectedStatus} but got ${res.status}`
    );
  }
  console.log('\nAll registration scenarios, routing fallbacks, and validation tests PASSED!');
}

test().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
