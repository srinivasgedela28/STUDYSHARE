const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const { seedData } = require('../seed');
const { buildPdfBuffer } = require('../utils/generateSamplePdfs');

const startTestServer = () =>
  new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}/api` });
    });
  });

const requestJson = async (url, options = {}) => {
  const res = await fetch(url, options);
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, headers: res.headers, data };
};

const run = async () => {
  let memoryServer;
  let server;

  try {
    memoryServer = await MongoMemoryServer.create({ instance: { dbName: 'studyshare_test' } });
    await mongoose.connect(memoryServer.getUri());
    await seedData({ reset: true });

    const started = await startTestServer();
    server = started.server;
    const { baseUrl } = started;

    console.log('1. Testing /api/health and /api/notes/meta...');
    const health = await requestJson(`${baseUrl}/health`);
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.status, 'ok');

    const meta = await requestJson(`${baseUrl}/notes/meta`);
    assert.strictEqual(meta.status, 200);
    assert.strictEqual(meta.data.totalNotes, 6);
    assert(meta.data.popularSubjects.length >= 4);

    console.log('2. Testing student registration & validation...');
    const regFail = await requestJson(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'A',
        email: 'bad-email',
        password: '123',
        department: 'Computer Science',
        semester: 2,
      }),
    });
    assert.strictEqual(regFail.status, 400);

    const regOk = await requestJson(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rohan Verma',
        email: 'rohan@studyshare.edu',
        password: 'Password@123',
        department: 'Computer Science',
        semester: 3,
      }),
    });
    assert.strictEqual(regOk.status, 201);
    assert(regOk.data.token);
    const studentToken = regOk.data.token;

    console.log('3. Testing /api/auth/me and profile update...');
    const meRes = await requestJson(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(meRes.data.user.email, 'rohan@studyshare.edu');

    const profRes = await requestJson(`${baseUrl}/auth/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({ name: 'Rohan K. Verma', semester: 4 }),
    });
    assert.strictEqual(profRes.status, 200);
    assert.strictEqual(profRes.data.user.semester, 4);

    console.log('4. Testing PDF-only validation and note upload...');
    const badForm = new FormData();
    badForm.append('title', 'Fake Text Note');
    badForm.append('subject', 'Testing');
    badForm.append('department', 'Computer Science');
    badForm.append('semester', '4');
    badForm.append('description', 'Should fail because it is not a PDF file.');
    badForm.append('file', new Blob(['not a pdf'], { type: 'text/plain' }), 'fake.txt');

    const badUpload = await requestJson(`${baseUrl}/notes`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: badForm,
    });
    assert.strictEqual(badUpload.status, 400);

    const validPdf = buildPdfBuffer({
      title: 'Compiler Design: Lexical & Syntax Analysis',
      subject: 'Compiler Design',
      department: 'Computer Science',
      semester: 6,
      author: 'Rohan K. Verma',
      lines: ['## Lexical Analysis', '- Regular expressions & Finite Automata (DFA/NFA).'],
    });

    const goodForm = new FormData();
    goodForm.append('title', 'Compiler Design: Lexical & Syntax Analysis');
    goodForm.append('subject', 'Compiler Design');
    goodForm.append('department', 'Computer Science');
    goodForm.append('semester', '6');
    goodForm.append(
      'description',
      'Comprehensive lecture notes covering DFA minimization, LL(1) parsing, and LR parsers.'
    );
    goodForm.append('file', new Blob([validPdf], { type: 'application/pdf' }), 'compiler.pdf');

    const goodUpload = await requestJson(`${baseUrl}/notes`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: goodForm,
    });
    assert.strictEqual(goodUpload.status, 201);
    const uploadedNoteId = goodUpload.data.note._id;

    // Also verify PDF with BOM + application/octet-stream MIME type succeeds and cleans up
    const bomPdf = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), validPdf]);
    const bomForm = new FormData();
    bomForm.append('title', 'Compiler Design BOM Copy');
    bomForm.append('subject', 'Compiler Design');
    bomForm.append('department', 'Computer Science');
    bomForm.append('semester', '6');
    bomForm.append('description', 'Valid PDF exported with UTF-8 BOM and octet-stream MIME.');
    bomForm.append('file', new Blob([bomPdf], { type: 'application/octet-stream' }), 'bom.pdf');

    const bomUpload = await requestJson(`${baseUrl}/notes`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: bomForm,
    });
    assert.strictEqual(bomUpload.status, 201);
    const delBom = await requestJson(`${baseUrl}/notes/${bomUpload.data.note._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(delBom.status, 200);

    console.log('5. Testing Explore search, filters, sorting, preview & download...');
    const exploreSearch = await requestJson(
      `${baseUrl}/notes?search=Compiler&department=Computer+Science&semester=6&sort=newest`
    );
    assert.strictEqual(exploreSearch.status, 200);
    assert.strictEqual(exploreSearch.data.notes.length, 1);

    const previewRes = await fetch(`${baseUrl}/notes/${uploadedNoteId}/file?mode=preview`);
    assert.strictEqual(previewRes.status, 200);
    assert.strictEqual(previewRes.headers.get('content-type'), 'application/pdf');
    const previewBuf = Buffer.from(await previewRes.arrayBuffer());
    assert.strictEqual(previewBuf.subarray(0, 5).toString('ascii'), '%PDF-');

    const dlRes = await fetch(`${baseUrl}/notes/${uploadedNoteId}/file?mode=download`);
    assert.strictEqual(dlRes.status, 200);
    const noteAfterDl = await requestJson(`${baseUrl}/notes/${uploadedNoteId}`);
    assert.strictEqual(noteAfterDl.data.note.downloads, 1);

    console.log('6. Testing Bookmarks toggle & My Uploads edit/delete...');
    const bmToggle1 = await requestJson(`${baseUrl}/bookmarks/${uploadedNoteId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(bmToggle1.status, 201);
    assert.strictEqual(bmToggle1.data.bookmarked, true);

    const bmList = await requestJson(`${baseUrl}/bookmarks`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(bmList.status, 200);
    assert.strictEqual(bmList.data.bookmarks.length, 1);

    const editRes = await requestJson(`${baseUrl}/notes/${uploadedNoteId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        description: 'Updated description with LL(1), SLR(1), and LALR(1) parser examples.',
      }),
    });
    assert.strictEqual(editRes.status, 200);
    assert(editRes.data.note.description.includes('LALR(1)'));

    console.log('7. Testing RBAC and Admin Dashboard endpoints...');
    const studentAdminTry = await requestJson(`${baseUrl}/admin/stats`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(studentAdminTry.status, 403);

    const adminLogin = await requestJson(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@studyshare.edu',
        password: 'Admin@123',
      }),
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminToken = adminLogin.data.token;

    const adminStats = await requestJson(`${baseUrl}/admin/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminStats.status, 200);
    assert.strictEqual(adminStats.data.stats.totalStudents, 3);
    assert.strictEqual(adminStats.data.stats.totalNotes, 7);

    const adminDeleteNote = await requestJson(`${baseUrl}/admin/notes/${uploadedNoteId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminDeleteNote.status, 200);

    const adminUsers = await requestJson(`${baseUrl}/admin/users?search=Rohan`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminUsers.data.users.length, 1);
    const rohanId = adminUsers.data.users[0]._id;

    const suspendRes = await requestJson(`${baseUrl}/admin/users/${rohanId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ isActive: false }),
    });
    assert.strictEqual(suspendRes.status, 200);
    assert.strictEqual(suspendRes.data.user.isActive, false);

    const suspendedMe = await requestJson(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.strictEqual(suspendedMe.status, 403);

    console.log('ALL END-TO-END API & SECURITY CHECKS PASSED!');
  } finally {
    if (server) server.close();
    await mongoose.disconnect();
    if (memoryServer) await memoryServer.stop();
  }
};

run().catch((err) => {
  console.error('E2E Verification failed:', err);
  process.exit(1);
});
