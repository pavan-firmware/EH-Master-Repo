'use strict';

/**
 * Stage 1 Security & Auth Regression Suite
 * Verifies against real HTTP createApp() handler (no direct router shortcuts):
 *  1. Home OWNER cannot escalate to Platform Admin (403) even with X-Admin-Role spoof header.
 *  2. Public OTA release/operation endpoints reject unauthenticated calls (401) and non-admins (403).
 *  3. Cross-home PATCH /api/v1/rooms/:roomId is blocked (403).
 *  4. HubGateway endpoints enforce home membership and X-Hub-Secret.
 *  5. Logout immediately revokes the Bearer access token (jti blacklist).
 *  6. Authenticated support ticket creation & password reset flow work cleanly.
 */

const assert = require('assert');
const { EventEmitter } = require('events');
const { createApp } = require('../src/app');
const { createDatabaseClient } = require('../src/shared/db-client');

async function callApp(app, method, path, body = null, token = null, headers = {}) {
  return new Promise((resolve) => {
    let status = 200;
    let resBody = '';
    const req = new EventEmitter();
    req.method = method;
    req.url = path;
    req.headers = {};
    for (const [k, v] of Object.entries(headers)) {
      req.headers[k.toLowerCase()] = v;
    }
    if (token) req.headers.authorization = `Bearer ${token}`;
    req.socket = { remoteAddress: '127.0.0.1' };
    req.body = body || undefined;

    const res = {
      headersSent: false,
      setHeader() {},
      writeHead(code) { status = code; this.headersSent = true; },
      end(chunk) {
        if (chunk) resBody += chunk.toString();
        let json = null;
        try { json = JSON.parse(resBody); } catch (_) {}
        resolve({ status, json, text: resBody });
      },
    };
    app.handleRequest(req, res);
  });
}

async function run() {
  const db = createDatabaseClient({ adapter: 'memory' });
  await db.connect();
  const app = createApp({ db, startWorkers: false });

  // Register Alice & Bob
  await callApp(app, 'POST', '/api/v1/auth/register', { email: 'alice_s1@eh.local', password: 'StrongPass123!' });
  await callApp(app, 'POST', '/api/v1/auth/register', { email: 'bob_s1@eh.local', password: 'StrongPass123!' });
  const loginA = await callApp(app, 'POST', '/api/v1/auth/login', { email: 'alice_s1@eh.local', password: 'StrongPass123!' });
  const loginB = await callApp(app, 'POST', '/api/v1/auth/login', { email: 'bob_s1@eh.local', password: 'StrongPass123!' });
  const tokenA = loginA.json.data.accessToken;
  const refreshA = loginA.json.data.refreshToken;
  const tokenB = loginB.json.data.accessToken;

  // Alice creates a home + room (she is OWNER of that home, NOT platform ADMIN)
  const homeA = await callApp(app, 'POST', '/api/v1/homes', { name: 'Alice Home' }, tokenA);
  assert.strictEqual(homeA.status, 201);
  const homeAId = homeA.json.data.id;
  const roomA = await callApp(app, 'POST', `/api/v1/homes/${homeAId}/rooms`, { name: 'Study' }, tokenA);
  assert.strictEqual(roomA.status, 201);
  const roomAId = roomA.json.data.id;

  // 1. Home OWNER must NOT access platform admin endpoints even with spoofed headers
  const obsSpoof = await callApp(app, 'GET', '/api/v1/admin/observability/metrics', null, tokenA, {
    'x-admin-role': 'true',
    'x-operator-role': 'true',
    'x-user-role': 'SUPERADMIN',
  });
  assert.strictEqual(obsSpoof.status, 403);

  const fleetSpoof = await callApp(app, 'GET', '/api/v1/admin/firmware/releases', null, tokenA, {
    'x-admin-role': 'true',
  });
  assert.strictEqual(fleetSpoof.status, 403);

  const recoverySpoof = await callApp(app, 'GET', '/api/v1/admin/recovery/backups', null, tokenA, {
    'x-admin-role': 'true',
    'x-user-role': 'ADMIN',
  });
  assert.strictEqual(recoverySpoof.status, 403);
  console.log('  [PASS] 1. Home OWNER privilege escalation & header spoofing blocked (403)');

  // 2. Public OTA mutations blocked
  assert.strictEqual((await callApp(app, 'POST', '/api/v1/ota/releases', {})).status, 401);
  assert.strictEqual((await callApp(app, 'POST', '/api/v1/ota/operations', {})).status, 401);
  assert.strictEqual((await callApp(app, 'POST', '/api/v1/ota/releases', {}, tokenA)).status, 403);
  console.log('  [PASS] 2. OTA release/operation mutations enforce auth & platform admin role');

  // 3. Cross-home standalone room rename/delete blocked
  const bobRoomEdit = await callApp(app, 'PATCH', `/api/v1/rooms/${roomAId}`, { name: 'Hacked' }, tokenB);
  assert.strictEqual(bobRoomEdit.status, 403);
  console.log('  [PASS] 3. Cross-home PATCH /api/v1/rooms/:roomId blocked (403)');

  // 4. Hub Gateway membership & secret checks
  const hubReg = await callApp(app, 'POST', '/api/v1/hubs/register', {
    hubId: 'hub_s1',
    homeId: homeAId,
  });
  assert.strictEqual(hubReg.status, 200);
  const hubSecret = hubReg.json.hub.hubSecret;
  assert.strictEqual((await callApp(app, 'GET', `/api/v1/hubs?homeId=${homeAId}`, null, tokenB)).status, 403);
  assert.strictEqual((await callApp(app, 'GET', `/api/v1/hubs?homeId=${homeAId}`, null, tokenA)).status, 200);
  assert.strictEqual((await callApp(app, 'POST', '/api/v1/hubs/hub_s1/sync', { devices: [] })).status, 401);
  assert.strictEqual((await callApp(app, 'POST', '/api/v1/hubs/hub_s1/sync', { devices: [] }, null, { 'x-hub-secret': hubSecret })).status, 200);
  console.log('  [PASS] 4. Hub Gateway enforces home membership (403) & X-Hub-Secret (401)');

  // 5. Support ticket & password reset
  const tktRes = await callApp(app, 'POST', '/api/v1/support/tickets', {
    category: 'hub',
    subject: 'Offline sync check',
    message: 'Testing real support persistence.',
  }, tokenA);
  assert.strictEqual(tktRes.status, 201);
  assert.ok(tktRes.json.data.id.startsWith('tkt_'));

  const fpRes = await callApp(app, 'POST', '/api/v1/auth/forgot-password', { email: 'alice_s1@eh.local' });
  assert.strictEqual(fpRes.status, 200);
  console.log('  [PASS] 5. Support tickets & forgot-password endpoint working');

  // 5b. Wave A Cross-Tenant & Privilege Escalation Regression Checks
  const homeB = await callApp(app, 'POST', '/api/v1/homes', { name: 'Bob Home' }, tokenB);
  assert.strictEqual(homeB.status, 201);
  const homeBId = homeB.json.data.id;
  const devBobId = '0194fe23-7a1b-7890-a123-456789bbbbbb';
  await db.insert('devices', devBobId, {
    id: devBobId,
    serial_number: 'SN-BOB-001',
    product_variant_id: 'eh-smart-switch-3x',
    hardware_revision: 'HW_1_0',
    firmware_family: 'esp32c6-switch-platform',
    firmware_version: '1.0.0',
  });
  await db.insert('device_authorizations', devBobId, {
    device_id: devBobId,
    home_id: homeBId,
    claimed_by_user_id: loginB.json.data.user.id,
    claimed_at: new Date().toISOString(),
  });

  // Cross-tenant /commands/send hijack attempt: Alice passes homeAId + Bob's deviceId
  const hijackCmd = await callApp(app, 'POST', '/api/v1/commands/send', {
    homeId: homeAId,
    deviceId: devBobId,
    channelIndex: 1,
    action: 'setPower',
    params: { power: true },
    commandId: '0194fe23-7a1b-7890-a123-456789cccccc',
    idempotencyKey: 'hijack-test-1',
  }, tokenA);
  assert.strictEqual(hijackCmd.status, 403);
  const bobAuthAfter = await db.findById('device_authorizations', devBobId);
  assert.strictEqual(bobAuthAfter.home_id, homeBId, 'Bob device authorization must NEVER rebind to Alice home');

  // OWNER role must not pass DeviceTrust admin endpoint
  const trustAdminAttempt = await callApp(app, 'GET', '/api/v1/admin/device-trust/quarantined', null, tokenA, {
    'x-user-role': 'OWNER',
    'x-admin-role': 'true',
  });
  assert.strictEqual(trustAdminAttempt.status, 403);

  // Unauthenticated and cross-tenant OTA telemetry updates rejected
  assert.strictEqual((await callApp(app, 'POST', '/api/v1/ota/telemetry/success', { deviceId: devBobId, installedVersion: '9.9.9' })).status, 401);
  assert.strictEqual((await callApp(app, 'POST', '/api/v1/ota/telemetry/success', { deviceId: devBobId, installedVersion: '9.9.9' }, tokenA)).status, 403);

  // Matter endpoint rejects cross-tenant device read even with spoofed x-home-id
  const matterSpoof = await callApp(app, 'GET', `/api/v1/devices/${devBobId}/matter`, null, tokenA, {
    'x-home-id': homeAId,
  });
  assert.strictEqual(matterSpoof.status, 403);

  // RealtimeEventBus must never broadcast Home B events to Home A subscribers when Home B has 0 listeners
  const { RealtimeEventBus } = require('../src/services/realtime-event-bus');
  const isoBus = new RealtimeEventBus();
  const aliceStreamEvents = [];
  isoBus.subscribe(homeAId, (ev) => aliceStreamEvents.push(ev));
  isoBus.publish({ homeId: homeBId, type: 'device.state', deviceId: devBobId, payload: { power: true } });
  isoBus.publish({ homeId: 'global', type: 'system.ping', payload: { ok: true } });
  assert.strictEqual(aliceStreamEvents.length, 0, 'Home A must not receive Home B or global events');
  console.log('  [PASS] 5b. Wave A cross-tenant hijack, OTA telemetry, Matter spoofing & SSE isolation checks passed');

  // 6. Logout revokes Bearer access token immediately
  const logoutRes = await callApp(app, 'DELETE', '/api/v1/auth/logout', { refreshToken: refreshA }, tokenA);
  assert.strictEqual(logoutRes.status, 200);
  const postLogoutRes = await callApp(app, 'GET', '/api/v1/homes', null, tokenA);
  assert.strictEqual(postLogoutRes.status, 401);
  console.log('  [PASS] 6. Logout revokes Bearer access token immediately (401)');

  console.log('\n[PASS] All Stage 1 Backend Security Regression Checks Succeeded!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
