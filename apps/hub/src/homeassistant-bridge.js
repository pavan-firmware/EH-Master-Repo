/**
 * Home Assistant Local Discovery & REST/MQTT Bridge
 *
 * Generates standard Home Assistant MQTT Discovery payloads (HA Discovery Protocol)
 * and REST Entity States for all adopted EH Smart switches, sockets, and BL0942 power sensors.
 * Reference: https://www.home-assistant.io/integrations/mqtt/#mqtt-discovery
 */

const net = require('net');
const tls = require('tls');

class HomeAssistantBridge {
  constructor(storage, options = {}) {
    this.storage = storage;
    this.discoveryPrefix = options.discoveryPrefix || 'homeassistant';
    this.baseTopic = options.baseTopic || 'eh';
    this.hubHostname = options.hubHostname || 'eh-hub.local';
    this.hubPort = options.hubPort || 4210;
    this.onCommand = typeof options.onCommand === 'function' ? options.onCommand : null;
    this._subSocket = null;
    this._keepAliveTimer = null;
    this._rxBuffer = Buffer.alloc(0);
    this._nextPacketId = 1;
    this.mqttRuntime = {
      connected: false,
      subscribed: false,
      tlsEnabled: false,
      lastSyncAt: null,
      lastCommandAt: null,
      lastError: null,
      publishedCount: 0,
      commandsHandled: 0,
    };
  }

  getMqttConfig() {
    const cfg = this.storage.getMetadata('homeAssistantMqtt', null);
    return cfg && typeof cfg === 'object' ? cfg : {};
  }

  getMqttStatus() {
    const cfg = this.getMqttConfig();
    const host = (cfg.host || '').trim();
    const port = Number(cfg.port || 1883);
    const tlsEnabled = Boolean(cfg.useTls === true || cfg.tls === true || port === 8883);
    return {
      configured: host.length > 0,
      host: host || null,
      port,
      tlsEnabled,
      username: cfg.username || null,
      discoveryPrefix: cfg.discoveryPrefix || this.discoveryPrefix,
      connected: Boolean(host && this.mqttRuntime.connected),
      subscribed: Boolean(host && this.mqttRuntime.subscribed),
      lastSyncAt: this.mqttRuntime.lastSyncAt,
      lastCommandAt: this.mqttRuntime.lastCommandAt,
      lastError: this.mqttRuntime.lastError,
      publishedCount: this.mqttRuntime.publishedCount,
      commandsHandled: this.mqttRuntime.commandsHandled,
    };
  }

  _encodeMqttString(str) {
    const buf = Buffer.from(String(str || ''), 'utf8');
    const len = Buffer.alloc(2);
    len.writeUInt16BE(buf.length, 0);
    return Buffer.concat([len, buf]);
  }

  _encodeRemainingLength(len) {
    const out = [];
    let x = len;
    do {
      let byte = x % 128;
      x = Math.floor(x / 128);
      if (x > 0) byte |= 0x80;
      out.push(byte);
    } while (x > 0);
    return Buffer.from(out);
  }

  _buildMqttConnectPacket({ clientId, username, password }) {
    const proto = this._encodeMqttString('MQTT');
    const level = Buffer.from([0x04]); // MQTT 3.1.1
    let flags = 0x02; // Clean session
    if (username) flags |= 0x80;
    if (password) flags |= 0x40;
    const keepAlive = Buffer.alloc(2);
    keepAlive.writeUInt16BE(30, 0);
    const varHeader = Buffer.concat([proto, level, Buffer.from([flags]), keepAlive]);
    const parts = [this._encodeMqttString(clientId)];
    if (username) parts.push(this._encodeMqttString(username));
    if (password) parts.push(this._encodeMqttString(password));
    const payload = Buffer.concat(parts);
    return Buffer.concat([Buffer.from([0x10]), this._encodeRemainingLength(varHeader.length + payload.length), varHeader, payload]);
  }

  _buildMqttPublishPacket(topic, message, retain = true) {
    const headerByte = retain ? 0x31 : 0x30; // QoS 0
    const topicBuf = this._encodeMqttString(topic);
    const msgBuf = Buffer.from(typeof message === 'string' ? message : JSON.stringify(message), 'utf8');
    const body = Buffer.concat([topicBuf, msgBuf]);
    return Buffer.concat([Buffer.from([headerByte]), this._encodeRemainingLength(body.length), body]);
  }

  _buildMqttSubscribePacket(packetId, topic, qos = 0) {
    const pid = Buffer.alloc(2);
    pid.writeUInt16BE(packetId & 0xFFFF, 0);
    const topicBuf = this._encodeMqttString(topic);
    const payload = Buffer.concat([pid, topicBuf, Buffer.from([qos & 0x03])]);
    return Buffer.concat([Buffer.from([0x82]), this._encodeRemainingLength(payload.length), payload]);
  }

  _createMqttSocket(cfg, host, port) {
    const useTls = Boolean(cfg.useTls === true || cfg.tls === true || port === 8883);
    if (useTls) {
      const tlsOpts = {
        host,
        port,
        rejectUnauthorized: cfg.rejectUnauthorized !== false,
      };
      if (cfg.ca) tlsOpts.ca = cfg.ca;
      return tls.connect(tlsOpts);
    }
    const socket = new net.Socket();
    socket.connect(port, host);
    return socket;
  }

  _parseMqttPublishPackets(chunk) {
    this._rxBuffer = Buffer.concat([this._rxBuffer, chunk]);
    const packets = [];
    while (this._rxBuffer.length >= 2) {
      const packetType = this._rxBuffer[0] >> 4;
      let multiplier = 1;
      let remLen = 0;
      let idx = 1;
      let hasFullHeader = true;
      while (true) {
        if (idx >= this._rxBuffer.length) {
          hasFullHeader = false;
          break;
        }
        const byte = this._rxBuffer[idx++];
        remLen += (byte & 0x7F) * multiplier;
        if ((byte & 0x80) === 0) break;
        multiplier *= 128;
      }
      if (!hasFullHeader || this._rxBuffer.length < idx + remLen) break;

      const body = this._rxBuffer.subarray(idx, idx + remLen);
      const flags = this._rxBuffer[0] & 0x0F;
      this._rxBuffer = this._rxBuffer.subarray(idx + remLen);

      if (packetType === 3 && body.length >= 2) {
        const topicLen = body.readUInt16BE(0);
        let offset = 2;
        if (offset + topicLen <= body.length) {
          const topic = body.subarray(offset, offset + topicLen).toString('utf8');
          offset += topicLen;
          const qos = (flags >> 1) & 0x03;
          if (qos > 0) offset += 2; // skip packetId for QoS 1/2
          const payload = body.subarray(offset).toString('utf8');
          packets.push({ topic, payload });
        }
      }
    }
    return packets;
  }

  async handleCommandMessage(topic, payloadStr) {
    const escapedBase = this.baseTopic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`^${escapedBase}/([^/]+)/cmd/ch(\\d+)/power$`);
    const match = String(topic || '').match(re);
    if (!match) return { handled: false, reason: 'TOPIC_MISMATCH' };

    const deviceId = match[1];
    const channel = parseInt(match[2], 10) || 1;
    const raw = String(payloadStr || '').trim().toUpperCase();
    const power = raw === 'ON' || raw === 'TRUE' || raw === '1';

    this.mqttRuntime.lastCommandAt = new Date().toISOString();
    this.mqttRuntime.commandsHandled += 1;

    if (this.onCommand) {
      await Promise.resolve(this.onCommand(deviceId, channel, power));
    }
    this.publishDeviceState(deviceId, channel, power);
    return { handled: true, deviceId, channel, power };
  }

  publishDeviceState(deviceId, channel, power) {
    if (!this._subSocket || this._subSocket.destroyed || !this.mqttRuntime.connected) {
      return false;
    }
    try {
      this._subSocket.write(
        this._buildMqttPublishPacket(`${this.baseTopic}/${deviceId}/state/ch${channel}`, power ? 'ON' : 'OFF', true)
      );
      return true;
    } catch (_) {
      return false;
    }
  }

  stop() {
    if (this._keepAliveTimer) {
      clearInterval(this._keepAliveTimer);
      this._keepAliveTimer = null;
    }
    if (this._subSocket) {
      try { this._subSocket.destroy(); } catch (_) {}
      this._subSocket = null;
    }
    this._rxBuffer = Buffer.alloc(0);
    this.mqttRuntime.subscribed = false;
  }

  startPersistentSubscriber() {
    this.stop();
    const cfg = this.getMqttConfig();
    const host = (cfg.host || '').trim();
    const port = Number(cfg.port || 1883);
    if (!host) return false;

    const useTls = Boolean(cfg.useTls === true || cfg.tls === true || port === 8883);
    this.mqttRuntime.tlsEnabled = useTls;
    const socket = this._createMqttSocket(cfg, host, port);
    this._subSocket = socket;

    const connectEvent = useTls ? 'secureConnect' : 'connect';
    socket.on(connectEvent, () => {
      const connectPkt = this._buildMqttConnectPacket({
        clientId: `eh-hub-sub-${Date.now().toString(36)}`,
        username: cfg.username || '',
        password: cfg.password || '',
      });
      socket.write(connectPkt);
    });

    let connacked = false;
    socket.on('data', (chunk) => {
      if (!connacked && chunk.length >= 4 && chunk[0] === 0x20 && chunk[3] === 0) {
        connacked = true;
        this.mqttRuntime.connected = true;
        this.mqttRuntime.subscribed = true;
        this.mqttRuntime.lastError = null;
        const cmdFilter = `${this.baseTopic}/+/cmd/+/power`;
        socket.write(this._buildMqttSubscribePacket(this._nextPacketId++, cmdFilter, 0));
        this._keepAliveTimer = setInterval(() => {
          if (!socket.destroyed) {
            try { socket.write(Buffer.from([0xC0, 0x00])); } catch (_) {}
          }
        }, 20000);
        if (this._keepAliveTimer.unref) this._keepAliveTimer.unref();
        const rest = chunk.subarray(4);
        if (rest.length > 0) {
          for (const pkt of this._parseMqttPublishPackets(rest)) {
            this.handleCommandMessage(pkt.topic, pkt.payload).catch(() => {});
          }
        }
        return;
      }
      for (const pkt of this._parseMqttPublishPackets(chunk)) {
        this.handleCommandMessage(pkt.topic, pkt.payload).catch(() => {});
      }
    });

    socket.on('error', (err) => {
      this.mqttRuntime.connected = false;
      this.mqttRuntime.subscribed = false;
      this.mqttRuntime.lastError = err.message;
    });

    socket.on('close', () => {
      this.mqttRuntime.subscribed = false;
      if (this._keepAliveTimer) {
        clearInterval(this._keepAliveTimer);
        this._keepAliveTimer = null;
      }
    });
    return true;
  }

  async publishDiscoveryViaMqtt(manifest) {
    const cfg = this.getMqttConfig();
    const host = (cfg.host || '').trim();
    const port = Number(cfg.port || 1883);
    if (!host) {
      this.mqttRuntime.connected = false;
      this.mqttRuntime.lastError = null;
      return { mqttPublished: false, reason: 'MQTT_NOT_CONFIGURED', publishedCount: 0 };
    }

    return new Promise((resolve) => {
      const useTls = Boolean(cfg.useTls === true || cfg.tls === true || port === 8883);
      this.mqttRuntime.tlsEnabled = useTls;
      const socket = this._createMqttSocket(cfg, host, port);
      let settled = false;
      const done = (result) => {
        if (settled) return;
        settled = true;
        try { socket.destroy(); } catch (_) {}
        resolve(result);
      };
      socket.setTimeout(2500);
      socket.on('timeout', () => {
        this.mqttRuntime.connected = false;
        this.mqttRuntime.lastError = `Connection timeout to ${host}:${port}`;
        done({ mqttPublished: false, reason: this.mqttRuntime.lastError, publishedCount: 0 });
      });
      socket.on('error', (err) => {
        this.mqttRuntime.connected = false;
        this.mqttRuntime.lastError = err.message;
        done({ mqttPublished: false, reason: err.message, publishedCount: 0 });
      });
      socket.on(useTls ? 'secureConnect' : 'connect', () => {
        const connectPkt = this._buildMqttConnectPacket({
          clientId: `eh-hub-${Date.now().toString(36)}`,
          username: cfg.username || '',
          password: cfg.password || '',
        });
        socket.write(connectPkt);
      });
      socket.once('data', (chunk) => {
        // CONNACK: type 0x20, return code chunk[3] == 0
        if (chunk.length >= 4 && chunk[0] === 0x20 && chunk[3] === 0) {
          let count = 0;
          for (const entity of manifest.entities) {
            if (entity.topic) {
              const payloadCopy = { ...entity };
              delete payloadCopy.topic;
              delete payloadCopy.component;
              delete payloadCopy.rest_endpoint;
              socket.write(this._buildMqttPublishPacket(entity.topic, payloadCopy, true));
              count++;
            }
          }
          // Publish live availability & channel states
          for (const dev of this.storage.getDevices()) {
            socket.write(this._buildMqttPublishPacket(`${this.baseTopic}/${dev.id}/availability`, dev.online !== false ? 'online' : 'offline', true));
            const channels = dev.channels || {};
            for (let ch = 1; ch <= (dev.channelCount || 3); ch++) {
              socket.write(this._buildMqttPublishPacket(`${this.baseTopic}/${dev.id}/state/ch${ch}`, channels[ch] ? 'ON' : 'OFF', true));
            }
          }
          socket.write(Buffer.from([0xE0, 0x00])); // DISCONNECT
          this.mqttRuntime.connected = true;
          this.mqttRuntime.lastSyncAt = new Date().toISOString();
          this.mqttRuntime.lastError = null;
          this.mqttRuntime.publishedCount = count;
          done({ mqttPublished: true, publishedCount: count });
        } else {
          const code = chunk.length >= 4 ? chunk[3] : -1;
          this.mqttRuntime.connected = false;
          this.mqttRuntime.lastError = `MQTT CONNACK rejected (code ${code})`;
          done({ mqttPublished: false, reason: this.mqttRuntime.lastError, publishedCount: 0 });
        }
      });
    });
  }

  /**
   * Generates complete Home Assistant Discovery payloads for all registered devices
   */
  generateDiscoveryManifest() {
    const cfg = this.getMqttConfig();
    const prefix = cfg.discoveryPrefix || this.discoveryPrefix;
    const devices = this.storage.getDevices();
    const manifest = {
      status: 'ok',
      prefix,
      generatedAt: new Date().toISOString(),
      hub: {
        id: this.storage.getMetadata('hubId', 'eh-hub-pi3b'),
        name: 'EH Home Smart Hub Gateway',
        model: this.storage.getMetadata('model', 'EH-HUB-V1-PI (Raspberry Pi 3B+ Platform)'),
        version: this.storage.getMetadata('version', '1.1.0-plan1-sqlite'),
        configurationUrl: `http://${this.hubHostname}:${this.hubPort}`,
      },
      entitiesCount: 0,
      entities: [],
    };

    for (const dev of devices) {
      const category = (dev.category || 'switches').toLowerCase();
      const channelCount = dev.channelCount || (category === 'sockets' ? 2 : 3);
      const devName = dev.name || `EH Device (${dev.id.slice(-4)})`;
      const devModel = dev.model || `EH-SW-${channelCount}X`;

      const haDevice = {
        identifiers: [dev.id],
        name: devName,
        model: devModel,
        manufacturer: 'EH Home',
        sw_version: dev.firmwareVersion || '1.0.0',
        configuration_url: dev.ipAddress ? `http://${dev.ipAddress}` : `http://${this.hubHostname}:${this.hubPort}`,
      };

      if (category === 'sensors') {
        const telemetry = dev.telemetry || {};
        const sensorMetrics = [
          { key: 'temperature', name: 'Temperature', unit: '°C', cls: 'temperature' },
          { key: 'humidity', name: 'Humidity', unit: '%', cls: 'humidity' },
          { key: 'battery', name: 'Battery', unit: '%', cls: 'battery' },
        ];
        for (const metric of sensorMetrics) {
          if (telemetry[metric.key] !== undefined || Object.keys(telemetry).length === 0) {
            manifest.entities.push({
              topic: `${prefix}/sensor/${dev.id}/${metric.key}/config`,
              component: 'sensor',
              unique_id: `${dev.id}_${metric.key}`,
              object_id: `${metric.key}_${dev.id.slice(-6).replace(/-/g, '_')}`,
              name: `${devName} ${metric.name}`,
              state_topic: `${this.baseTopic}/${dev.id}/telemetry`,
              unit_of_measurement: metric.unit,
              device_class: metric.cls,
              value_template: `{{ value_json.${metric.key} | default(0) }}`,
              device: haDevice,
            });
          }
        }
      } else {
        const haComponent = category === 'fans' ? 'fan' : (category === 'lighting' ? 'light' : 'switch');
        for (let ch = 1; ch <= channelCount; ch++) {
          const uniqueId = `${dev.id}_ch${ch}`;
          const objectId = `${haComponent}_${dev.id.slice(-6).replace(/-/g, '_')}_ch${ch}`;
          const chName = `${devName} Channel ${ch}`;

          manifest.entities.push({
            topic: `${prefix}/${haComponent}/${dev.id}/${objectId}/config`,
            component: haComponent,
            unique_id: uniqueId,
            object_id: objectId,
            name: chName,
            command_topic: `${this.baseTopic}/${dev.id}/cmd/ch${ch}/power`,
            state_topic: `${this.baseTopic}/${dev.id}/state/ch${ch}`,
            availability_topic: `${this.baseTopic}/${dev.id}/availability`,
            payload_on: 'ON',
            payload_off: 'OFF',
            state_on: 'ON',
            state_off: 'OFF',
            optimistic: false,
            qos: 1,
            retain: true,
            device: haDevice,
            rest_endpoint: {
              method: 'POST',
              url: `http://${this.hubHostname}:${this.hubPort}/api/v1/control`,
              body: { deviceId: dev.id, channel: ch, state: true }
            }
          });

          const isEnergyCapable = dev.capabilities?.energyMonitoring !== false;
          if (isEnergyCapable) {
            manifest.entities.push({
              topic: `${prefix}/sensor/${dev.id}/power_ch${ch}/config`,
              component: 'sensor',
              unique_id: `${dev.id}_ch${ch}_power`,
              object_id: `power_${dev.id.slice(-6).replace(/-/g, '_')}_ch${ch}`,
              name: `${devName} Ch${ch} Power`,
              state_topic: `${this.baseTopic}/${dev.id}/telemetry/ch${ch}`,
              unit_of_measurement: 'W',
              device_class: 'power',
              state_class: 'measurement',
              value_template: '{{ value_json.powerW | default(0) }}',
              device: haDevice,
            });
            manifest.entities.push({
              topic: `${prefix}/sensor/${dev.id}/energy_ch${ch}/config`,
              component: 'sensor',
              unique_id: `${dev.id}_ch${ch}_energy`,
              object_id: `energy_${dev.id.slice(-6).replace(/-/g, '_')}_ch${ch}`,
              name: `${devName} Ch${ch} Energy`,
              state_topic: `${this.baseTopic}/${dev.id}/telemetry/ch${ch}`,
              unit_of_measurement: 'kWh',
              device_class: 'energy',
              state_class: 'total_increasing',
              value_template: '{{ value_json.energyKwh | default(0) }}',
              device: haDevice,
            });
          }
        }
      }

      // Connectivity Binary Sensor (Online/Offline)
      manifest.entities.push({
        topic: `${prefix}/binary_sensor/${dev.id}/connectivity/config`,
        component: 'binary_sensor',
        unique_id: `${dev.id}_connectivity`,
        object_id: `connectivity_${dev.id.slice(-6).replace(/-/g, '_')}`,
        name: `${devName} Connectivity`,
        state_topic: `${this.baseTopic}/${dev.id}/availability`,
        payload_on: 'online',
        payload_off: 'offline',
        device_class: 'connectivity',
        device: haDevice,
      });
    }

    manifest.entitiesCount = manifest.entities.length;
    return manifest;
  }

  /**
   * Generates REST-friendly entity state dump for Home Assistant REST integration
   */
  getRestEntities() {
    const devices = this.storage.getDevices();
    const result = [];

    for (const dev of devices) {
      const channelCount = dev.channelCount || 3;
      const channels = dev.channels || {};

      for (let ch = 1; ch <= channelCount; ch++) {
        const powerState = Boolean(channels[ch]);
        const energy = this.storage.getLatestEnergySample(dev.id, ch);

        result.push({
          entity_id: `switch.eh_${dev.id.replace(/-/g, '_')}_ch${ch}`,
          state: powerState ? 'on' : 'off',
          attributes: {
            friendly_name: `${dev.name || 'EH Switch'} Ch${ch}`,
            device_id: dev.id,
            channel: ch,
            ip_address: dev.ipAddress,
            power_w: energy?.powerW || 0,
            voltage_v: energy?.voltageV || 230,
            current_a: energy?.currentA || 0,
            last_seen: dev.lastSeenAt || new Date().toISOString(),
          }
        });
      }
    }
    return result;
  }
}

module.exports = HomeAssistantBridge;
