'use strict';
const { logger } = require('./log-util');
var MAX_SESSIONS = 500;
var store = new Map();

function addEvent(reqId, event) {
  if (!reqId) return;
  if (!store.has(reqId)) {
    store.set(reqId, []);
    if (store.size > MAX_SESSIONS) {
      var firstKey = store.keys().next().value;
      store.delete(firstKey);
    }
  }
  store.get(reqId).push({
    event: event.event || 'message',
    data: event.data || '',
    id: event.id || '',
    retry: event.retry || '',
    raw: event.raw || '',
    time: Date.now()
  });
}

function getEvents(reqId) {
  logger.info('getEvents : reqId' + reqId)
  return store.get(reqId) || [];
}

module.exports = { addEvent: addEvent, getEvents: getEvents };
