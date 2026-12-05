const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');

function execFileAsync(cmd, args, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { timeout: timeoutMs }, (err, stdout, stderr) => {
      if (err) return reject(err);
      resolve({ stdout: String(stdout || ''), stderr: String(stderr || '') });
    });
  });
}

/**
 * Truthfully detects whether rootfs OverlayFS is currently active on Linux/Pi.
 */
function detectOverlayFsActive() {
  if (process.platform !== 'linux') return false;
  try {
    const mounts = fs.readFileSync('/proc/mounts', 'utf8');
    return mounts.split('\n').some((line) => {
      const parts = line.trim().split(/\s+/);
      return parts.length >= 3 && (parts[1] === '/' || parts[2] === 'overlay') && parts[2] === 'overlay';
    });
  } catch (_) {
    return false;
  }
}

function getLocalLanIp() {
  const ifaces = os.networkInterfaces();
  for (const name of Object.keys(ifaces)) {
    for (const iface of ifaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

async function getWifiStatus() {
  const ipAddress = getLocalLanIp();
  let ssid = null;
  let softApActive = false;

  if (process.platform === 'linux') {
    try {
      const { stdout } = await execFileAsync('iwgetid', ['-r'], 1500);
      const trimmed = stdout.trim();
      if (trimmed) ssid = trimmed;
    } catch (_) {}
    try {
      const { stdout } = await execFileAsync('systemctl', ['is-active', 'hostapd'], 1500);
      softApActive = stdout.trim() === 'active';
    } catch (_) {}
  }

  return {
    status: 'ok',
    platform: process.platform,
    interface: 'wlan0',
    ssid,
    ipAddress,
    softApActive,
    overlayFsActive: detectOverlayFsActive(),
  };
}

async function scanWifiNetworks() {
  if (process.platform !== 'linux') {
    return { status: 'ok', networks: [], note: 'Wi-Fi hardware scan is available on Raspberry Pi OS' };
  }

  try {
    const { stdout } = await execFileAsync(
      'nmcli',
      ['-t', '-f', 'SSID,SIGNAL,SECURITY', 'dev', 'wifi', 'list'],
      4000
    );
    const seen = new Map();
    for (const line of stdout.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const [ssid, signalStr, security] = trimmed.split(':');
      if (!ssid) continue;
      const signal = parseInt(signalStr || '0', 10) || 0;
      const prev = seen.get(ssid);
      if (!prev || signal > prev.signal) {
        seen.set(ssid, { ssid, signal, security: security || 'OPEN' });
      }
    }
    const networks = Array.from(seen.values()).sort((a, b) => b.signal - a.signal);
    return { status: 'ok', networks };
  } catch (err) {
    return { status: 'ok', networks: [], warning: err.message };
  }
}

async function configureWifi({ ssid, password = '' }) {
  const cleanSsid = String(ssid || '').trim();
  const cleanPass = String(password || '');
  if (!cleanSsid || cleanSsid.length > 32) {
    const err = new Error('SSID must be between 1 and 32 characters');
    err.statusCode = 400;
    throw err;
  }
  if (cleanPass.length > 0 && (cleanPass.length < 8 || cleanPass.length > 63)) {
    const err = new Error('Wi-Fi password must be 8-63 characters (or empty for open network)');
    err.statusCode = 400;
    throw err;
  }

  if (process.platform !== 'linux' || process.env.EH_HUB_WIFI_DRY_RUN === 'true') {
    return {
      status: 'ok',
      mode: 'dry-run',
      ssid: cleanSsid,
      message: `Wi-Fi credentials validated for "${cleanSsid}"`,
    };
  }

  const args = ['dev', 'wifi', 'connect', cleanSsid];
  if (cleanPass.length > 0) {
    args.push('password', cleanPass);
  }
  await execFileAsync('nmcli', args, 15000);
  return {
    status: 'ok',
    mode: 'applied',
    ssid: cleanSsid,
    message: `Connected Raspberry Pi Hub to "${cleanSsid}"`,
  };
}

module.exports = {
  detectOverlayFsActive,
  getWifiStatus,
  scanWifiNetworks,
  configureWifi,
};
