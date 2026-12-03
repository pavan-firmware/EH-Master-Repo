'use strict';

/**
 * EH Home — Cloud <-> Smart Hub API Router
 */

class HubApiRouter {
  constructor(hubGatewayService, homeAuthService = null) {
    this.gateway = hubGatewayService;
    this.homeAuthService = homeAuthService;
  }

  _extractHubSecret(headers = {}, query = {}, body = {}) {
    const auth = headers['authorization'] || headers['Authorization'] || '';
    if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
    return headers['x-hub-secret'] || headers['X-Hub-Secret'] || query.hubSecret || body.hubSecret || null;
  }

  async _requireHomeMember(user, homeId) {
    if (!this.homeAuthService) return null;
    if (!user || !user.id) {
      return { status: 401, body: { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } } };
    }
    if (!homeId) {
      return { status: 400, body: { success: false, error: { code: 'BAD_REQUEST', message: 'homeId is required' } } };
    }
    const authCheck = await this.homeAuthService.authorizeRequest({ userId: user.id, homeId });
    if (!authCheck.isAuthorized) {
      return { status: authCheck.statusCode || 403, body: { success: false, error: { code: 'FORBIDDEN', message: authCheck.message } } };
    }
    return null;
  }

  async handle(method, pathname, body = {}, query = {}, user = null, headers = {}) {
    // GET /api/v1/hubs?homeId=...
    if (method === 'GET' && pathname === '/api/v1/hubs') {
      const denied = await this._requireHomeMember(user, query.homeId);
      if (denied) return denied;
      const hubs = this.gateway.listHubsForHome(query.homeId || null);
      return { status: 200, body: { success: true, hubs } };
    }

    // POST /api/v1/hubs/register
    if (method === 'POST' && pathname === '/api/v1/hubs/register') {
      try {
        const providedSecret = this._extractHubSecret(headers, query, body);
        const rec = this.gateway.registerHub({
          hubId: body.hubId,
          homeId: body.homeId,
          hostname: body.hostname,
          model: body.model,
          version: body.version,
          ipAddress: body.ipAddress,
          capabilities: body.capabilities,
          devicesCount: body.devicesCount,
          providedSecret,
        });
        return { status: 200, body: { success: true, hub: rec } };
      } catch (err) {
        return {
          status: err.statusCode || 400,
          body: { success: false, error: { code: err.statusCode === 401 ? 'UNAUTHORIZED' : 'BAD_REQUEST', message: err.message } }
        };
      }
    }

    // POST /api/v1/hubs/:hubId/sync
    const syncMatch = pathname.match(/^\/api\/v1\/hubs\/([^/]+)\/sync$/);
    if (method === 'POST' && syncMatch) {
      const hubId = decodeURIComponent(syncMatch[1]);
      const check = this.gateway.verifyHubSecret(hubId, this._extractHubSecret(headers, query, body));
      if (!check.valid) {
        return {
          status: check.statusCode,
          body: { success: false, error: { code: check.statusCode === 401 ? 'UNAUTHORIZED' : 'HUB_NOT_FOUND', message: check.error } }
        };
      }
      try {
        const result = await this.gateway.reconcileHubSync(hubId, body);
        return { status: 200, body: { success: true, ...result } };
      } catch (err) {
        return { status: 404, body: { success: false, error: { code: 'HUB_NOT_FOUND', message: err.message } } };
      }
    }

    // POST /api/v1/hubs/:hubId/commands (Queue remote command or automation delta to Hub)
    const cmdMatch = pathname.match(/^\/api\/v1\/hubs\/([^/]+)\/commands$/);
    if (method === 'POST' && cmdMatch) {
      const hubId = decodeURIComponent(cmdMatch[1]);
      const hub = this.gateway.getHub(hubId);
      if (!hub) {
        return { status: 404, body: { success: false, error: { code: 'HUB_NOT_FOUND', message: `Hub ${hubId} not registered` } } };
      }
      const denied = await this._requireHomeMember(user, hub.homeId);
      if (denied) return denied;
      try {
        const entry = this.gateway.enqueueDispatch(hubId, {
          type: body.type || 'COMMAND',
          payload: body.payload || body,
          actorUserId: user?.id || null,
        });
        return { status: 202, body: { success: true, dispatch: entry } };
      } catch (err) {
        return { status: 404, body: { success: false, error: { code: 'HUB_NOT_FOUND', message: err.message } } };
      }
    }

    // GET /api/v1/hubs/:hubId/logs (Reconciled offline execution logs)
    const logsMatch = pathname.match(/^\/api\/v1\/hubs\/([^/]+)\/logs$/);
    if (method === 'GET' && logsMatch) {
      const hubId = decodeURIComponent(logsMatch[1]);
      const hub = this.gateway.getHub(hubId);
      if (!hub) {
        return { status: 404, body: { success: false, error: { code: 'HUB_NOT_FOUND', message: `Hub ${hubId} not registered` } } };
      }
      const denied = await this._requireHomeMember(user, hub.homeId);
      if (denied) return denied;
      const logs = this.gateway.offlineAuditLogs.get(hubId) || [];
      return { status: 200, body: { success: true, logs } };
    }

    return null;
  }

  handleStream(req, res, hubId, query = {}) {
    const check = this.gateway.verifyHubSecret(hubId, this._extractHubSecret(req.headers || {}, query, {}));
    if (!check.valid) {
      res.writeHead(check.statusCode, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: { code: 'UNAUTHORIZED', message: check.error } }));
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write(`event: hub.connected\ndata: ${JSON.stringify({ hubId, timestamp: new Date().toISOString() })}\n\n`);
    const unsubscribe = this.gateway.subscribeStream(hubId, res);
    const keepAlive = setInterval(() => {
      try { res.write(': keepalive\n\n'); } catch (_) {}
    }, 20000);
    if (typeof keepAlive.unref === 'function') keepAlive.unref();
    req.on('close', () => {
      clearInterval(keepAlive);
      unsubscribe();
    });
  }
}

module.exports = { HubApiRouter };
