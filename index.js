'use strict';

const { Transform } = require('stream');
const { createSseEventParser } = require('./lib/sse-parser');
const { createFrameWriter } = require('./lib/frames');
const { addEvent } = require('./lib/store');
const { logger } = require('./lib/log-util');
const util = require('util');

function isSseResponse(res) {
  const ct = (res && res.headers && res.headers['content-type']) || '';
  logger.info('checking content-type for SSE: ' + ct);
  return typeof ct === 'string' && /^\s*text\/event-stream\s*;?/i.test(ct);
}

logger.trace('SSE frames plugin loaded');

module.exports.server = function(server, options) {
  const streamUtils = options && options.streamUtils;

  logger.trace('initializing SSE frames support with streamUtils: ' + String(!!streamUtils));
  logger.info('server isEventEmitter: ' + (server && typeof server.on === 'function'));
  server.on('request', function(req, res) {
    logger.info('received request: ' + req.url);
  });
};

module.exports.resRead  =  (
  /** @type {Whistle.PluginServer} */ server, 
  /** @type {Whistle.PluginOptions} */ options
) => {
  logger.trace('initializing SSE frames support with resRead');

  server.on('request', function(
    /** @type {Whistle.PluginRequest} */ req, 
    /** @type {Whistle.PluginResponse} */ res
  ) {
    logger.info('received request: ' + req.url);
    logger.info('request content-type: ' + util.inspect(req.headers));

    if (!isSseResponse(req)) {
      logger.info('response is not SSE, skipping');
      req.pipe(res);
      return;
    }

    const transform = new Transform();
    const frameWriter = createFrameWriter(req, null);
    const reqId = req.originalReq && req.originalReq.id;
    const sseParser = createSseEventParser(function(evt) {
      frameWriter(evt);
      logger.info('logging event for reqId: ' + reqId + ', event: ' + util.inspect(evt));
      addEvent(reqId, evt);
    });
    transform._transform = (chunk, encoding, callback) => {
      sseParser(chunk);
      logger.info('transforming chunk: ' + chunk.length + ' bytes');
      callback(null, chunk);
    };
    req.pipe(transform).pipe(res);
  });
};

module.exports.uiServer = require('./lib/uiServer');
