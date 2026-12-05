'use strict';

/**
 * EH Home — Realtime Event Bus (Phase 7B)
 *
 * Transport-neutral in-process pub/sub event fan-out.
 *
 * - Listeners register by homeId
 * - Events are emitted ONLY after authoritative DB commit
 * - No MQTT knowledge here
 * - No SSE-specific knowledge here
 * - Supports safe add/remove of listeners during iteration
 */

const crypto = require('crypto');

class RealtimeEventBus {
  constructor() {
    // Map<homeId, Set<Function>>
    this._listeners = new Map();
    // Monotonic sequence per homeId
    this._sequences = new Map();
  }

  /**
   * Subscribe a listener for all events belonging to a specific home.
   * @param {string} homeId
   * @param {Function} listener - function(event: SSEEventEnvelope) => void
   * @returns {Function} unsubscribe function
   */
  subscribe(homeId, listener) {
    if (!homeId || typeof listener !== 'function') {
      throw new Error('homeId and listener function are required');
    }
    if (!this._listeners.has(homeId)) {
      this._listeners.set(homeId, new Set());
    }
    this._listeners.get(homeId).add(listener);

    return () => this.unsubscribe(homeId, listener);
  }

  /**
   * Remove a specific listener from a home subscription.
   */
  unsubscribe(homeId, listener) {
    const listeners = this._listeners.get(homeId);
    if (listeners) {
      listeners.delete(listener);
      if (listeners.size === 0) {
        this._listeners.delete(homeId);
      }
    }
  }

  /**
   * Publish a domain event to all subscribers of a home.
   * Accepts `{ homeId, type, deviceId, payload, data }` or legacy `(topic, payloadObj)`.
   * @returns {Object} the SSEEventEnvelope that was emitted
   */
  publish(payloadOrType, legacyPayload = null) {
    let opts = payloadOrType;
    if (typeof payloadOrType === 'string') {
      const obj = (legacyPayload && typeof legacyPayload === 'object') ? legacyPayload : { value: legacyPayload };
      opts = {
        ...obj,
        type: payloadOrType,
        homeId: obj.homeId || obj.home_id || '*',
        deviceId: obj.deviceId || obj.device_id || null,
        payload: obj.payload !== undefined ? obj.payload : obj
      };
    }
    const { homeId, type, deviceId = null, payload, data } = opts || {};
    const eventPayload = payload !== undefined ? payload : data;
    if (!type || eventPayload === undefined) {
      throw new Error('type and payload are required to publish an event');
    }

    const rawHomeId = homeId || '*';
    const targetHomeId = rawHomeId === 'global' ? '*' : rawHomeId;
    const event = {
      schemaVersion: 1,
      eventId: crypto.randomUUID(),
      type,
      occurredAt: new Date().toISOString(),
      homeId: targetHomeId,
      deviceId: deviceId || (eventPayload && eventPayload.deviceId) || null,
      payload: eventPayload,
      _seq: 1
    };

    const deliver = (bucketKey, ev) => {
      const listeners = this._listeners.get(bucketKey);
      if (!listeners || listeners.size === 0) return;
      for (const listener of [...listeners]) {
        try {
          listener(ev);
        } catch (err) {
          console.error(`[RealtimeEventBus] Listener error for home ${bucketKey}:`, err.message);
        }
      }
    };

    if (targetHomeId === '*') {
      const seq = (this._sequences.get('*') || 0) + 1;
      this._sequences.set('*', seq);
      event._seq = seq;
      // Only deliver unscoped/system events to explicit wildcard ('*') subscribers — never leak across tenant home streams.
      deliver('*', event);
      return event;
    }

    const seq = (this._sequences.get(targetHomeId) || 0) + 1;
    this._sequences.set(targetHomeId, seq);
    event._seq = seq;

    deliver(targetHomeId, event);
    deliver('*', event);

    return event;
  }

  /**
   * Count how many active subscribers are listening for a homeId.
   */
  subscriberCount(homeId) {
    return this._listeners.get(homeId)?.size || 0;
  }

  /**
   * Remove all listeners for all homes (for clean shutdown/test teardown).
   */
  clear() {
    this._listeners.clear();
    this._sequences.clear();
  }
}

module.exports = { RealtimeEventBus };
