'use strict';

/**
 * Minimal Zero-Dependency SMTP Mailer (Stage 1 Free-Tier Friendly)
 *
 * Works with any free SMTP relay (Gmail App Password, Brevo 300/day free,
 * Mailtrap, local Postfix) via environment variables:
 *   SMTP_HOST, SMTP_PORT (465 SSL or 587 STARTTLS), SMTP_USER, SMTP_PASS, SMTP_FROM
 *
 * When unconfigured, returns { sent: false, reason: 'SMTP_NOT_CONFIGURED' } cleanly.
 */

const net = require('net');
const tls = require('tls');

function isConfigured(env = process.env) {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

function readSmtpResponse(socket) {
  return new Promise((resolve, reject) => {
    let buffer = '';
    const onData = (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      // Multi-line SMTP responses have '-' after code; final line has ' '
      for (let i = lines.length - 2; i >= 0; i--) {
        if (/^\d{3} /.test(lines[i])) {
          cleanup();
          return resolve({ code: parseInt(lines[i].slice(0, 3), 10), text: buffer });
        }
      }
    };
    const onErr = (err) => { cleanup(); reject(err); };
    const onClose = () => { cleanup(); reject(new Error('SMTP connection closed')); };
    const timer = setTimeout(() => { cleanup(); reject(new Error('SMTP timeout')); }, 10000);
    const cleanup = () => {
      clearTimeout(timer);
      socket.removeListener('data', onData);
      socket.removeListener('error', onErr);
      socket.removeListener('close', onClose);
    };
    socket.on('data', onData);
    socket.on('error', onErr);
    socket.on('close', onClose);
  });
}

async function sendCmd(socket, cmd, expectedCodePrefix) {
  if (cmd !== null) {
    socket.write(`${cmd}\r\n`);
  }
  const res = await readSmtpResponse(socket);
  if (expectedCodePrefix && !String(res.code).startsWith(String(expectedCodePrefix))) {
    throw new Error(`SMTP error (${res.code}): ${res.text.trim()}`);
  }
  return res;
}

async function sendMail({ to, subject, text, html = null }, env = process.env) {
  if (!isConfigured(env)) {
    return { sent: false, reason: 'SMTP_NOT_CONFIGURED' };
  }
  if (!to || !String(to).includes('@')) {
    return { sent: false, reason: 'INVALID_RECIPIENT' };
  }

  const host = String(env.SMTP_HOST).trim();
  const port = parseInt(env.SMTP_PORT || '465', 10);
  const user = String(env.SMTP_USER).trim();
  const pass = String(env.SMTP_PASS);
  const from = String(env.SMTP_FROM || user).trim();
  const useImplicitTls = port === 465 || String(env.SMTP_SECURE || '').toLowerCase() === 'true';

  let socket = useImplicitTls
    ? tls.connect({ host, port, rejectUnauthorized: true })
    : net.connect({ host, port });

  try {
    await sendCmd(socket, null, '220');
    await sendCmd(socket, `EHLO eh-home.local`, '250');

    if (!useImplicitTls) {
      const startTlsRes = await sendCmd(socket, 'STARTTLS', '220');
      if (startTlsRes.code === 220) {
        socket = await new Promise((resolve, reject) => {
          const upgraded = tls.connect({ socket, host, rejectUnauthorized: true }, () => resolve(upgraded));
          upgraded.on('error', reject);
        });
        await sendCmd(socket, `EHLO eh-home.local`, '250');
      }
    }

    await sendCmd(socket, 'AUTH LOGIN', '334');
    await sendCmd(socket, Buffer.from(user, 'utf8').toString('base64'), '334');
    await sendCmd(socket, Buffer.from(pass, 'utf8').toString('base64'), '235');

    await sendCmd(socket, `MAIL FROM:<${from}>`, '250');
    await sendCmd(socket, `RCPT TO:<${String(to).trim()}>`, '250');
    await sendCmd(socket, 'DATA', '354');

    const safeSubject = String(subject || '').replace(/[\r\n]+/g, ' ').trim();
    const mimeBody = html
      ? [
          `From: "EH Home" <${from}>`,
          `To: <${String(to).trim()}>`,
          `Subject: ${safeSubject}`,
          'MIME-Version: 1.0',
          'Content-Type: text/html; charset=UTF-8',
          '',
          html,
          '.',
        ].join('\r\n')
      : [
          `From: "EH Home" <${from}>`,
          `To: <${String(to).trim()}>`,
          `Subject: ${safeSubject}`,
          'MIME-Version: 1.0',
          'Content-Type: text/plain; charset=UTF-8',
          '',
          String(text || ''),
          '.',
        ].join('\r\n');

    await sendCmd(socket, mimeBody, '250');
    try { await sendCmd(socket, 'QUIT', '221'); } catch (_) {}
    socket.destroy();
    return { sent: true };
  } catch (err) {
    try { socket.destroy(); } catch (_) {}
    console.warn(`[Mailer] Failed to send email to ${to}:`, err.message);
    return { sent: false, reason: err.message };
  }
}

module.exports = { isConfigured, sendMail };
