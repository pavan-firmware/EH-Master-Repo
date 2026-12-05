/**
 * EH Home — Phase 5B Provisioning & Claim API Router
 * Endpoints for secure commissioning, Wi-Fi provisioning, direct device mTLS registration, device claiming, and device reset.
 */

class ProvisioningClaimApiRouter {
  constructor({ provisioningService, deviceClaimService }) {
    this.provisioningService = provisioningService;
    this.deviceClaimService = deviceClaimService;
  }

  async handle(method, path, body = {}, headers = {}, remoteAddress = '127.0.0.1') {
    try {
      // 1. Commissioning Session Creation
      if (method === 'POST' && path === '/api/v1/provisioning/sessions') {
        const session = await this.provisioningService.createCommissioningSession(body);
        return { status: 201, body: { data: session } };
      }

      // 2. Authenticate Session
      if (method === 'POST' && path.startsWith('/api/v1/provisioning/sessions/') && path.endsWith('/authenticate')) {
        const sessionId = path.replace('/api/v1/provisioning/sessions/', '').replace('/authenticate', '');
        const authResult = await this.provisioningService.authenticateSession({ ...body, sessionId });
        return { status: 200, body: { data: authResult } };
      }

      // 3. Provision Wi-Fi Credentials
      if (method === 'POST' && path.startsWith('/api/v1/provisioning/sessions/') && path.endsWith('/wifi')) {
        const sessionId = path.replace('/api/v1/provisioning/sessions/', '').replace('/wifi', '');
        const wifiResult = await this.provisioningService.provisionWifiCredentials({ ...body, sessionId });
        return { status: 200, body: { data: wifiResult } };
      }

      // 4. Direct Device mTLS Registration Confirmation
      if (method === 'POST' && path === '/api/v1/devices/confirm-provisioning') {
        const expectedSecret = process.env.INTERNAL_PROXY_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'trusted_gateway_token');
        const isLoopback = remoteAddress === '127.0.0.1' || remoteAddress === '::1' || remoteAddress === '::ffff:127.0.0.1';
        const isPrivateProxy = remoteAddress && remoteAddress.startsWith('172.20.');
        const hasValidSecret = Boolean(expectedSecret && headers['x-internal-proxy-auth'] === expectedSecret);
        const isProxyTrusted = process.env.NODE_ENV === 'production'
          ? (isLoopback || isPrivateProxy) && hasValidSecret
          : (isLoopback || (isPrivateProxy && hasValidSecret));
        const clientCertFingerprint = isProxyTrusted
          ? (headers['x-client-cert-fingerprint'] || body.clientCertFingerprint)
          : body.clientCertFingerprint;

        const confirmResult = await this.provisioningService.confirmDeviceProvisioning({
          deviceId: body.deviceId,
          sessionId: body.sessionId,
          clientCertFingerprint,
          isProxyTrusted
        });
        return { status: 200, body: { data: confirmResult } };
      }

      // 5. Complete Registration (App Relay fallback)
      if (method === 'POST' && path.startsWith('/api/v1/provisioning/sessions/') && path.endsWith('/complete')) {
        const sessionId = path.replace('/api/v1/provisioning/sessions/', '').replace('/complete', '');
        const compResult = await this.provisioningService.completeRegistration({ sessionId });
        return { status: 200, body: { data: compResult } };
      }

      // 6. Claim Device
      if (method === 'POST' && path.startsWith('/api/v1/devices/') && path.endsWith('/claim')) {
        const deviceId = path.replace('/api/v1/devices/', '').replace('/claim', '');
        const claimResult = await this.deviceClaimService.claimDevice({ ...body, deviceId, actorUserId: body.actorUserId || headers['x-user-id'] });
        return { status: 200, body: { data: claimResult } };
      }

      // 7. Unclaim Device
      if (method === 'POST' && path.startsWith('/api/v1/devices/') && path.endsWith('/unclaim')) {
        const deviceId = path.replace('/api/v1/devices/', '').replace('/unclaim', '');
        const unclaimResult = await this.deviceClaimService.unclaimDevice({ ...body, deviceId });
        return { status: 200, body: { data: unclaimResult } };
      }

      // 8. Reset Device
      if (method === 'POST' && path.startsWith('/api/v1/devices/') && path.endsWith('/reset')) {
        const deviceId = path.replace('/api/v1/devices/', '').replace('/reset', '');
        const resetResult = await this.deviceClaimService.resetDevice({ ...body, deviceId });
        return { status: 200, body: { data: resetResult } };
      }

      return { status: 404, body: { error: 'Not Found', path } };
    } catch (err) {
      return { status: 400, body: { error: err.message } };
    }
  }
}

module.exports = { ProvisioningClaimApiRouter };
