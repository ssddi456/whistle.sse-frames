'use strict';

const { createSseEventParser } = require('./lib/sse-parser');
const { createFrameWriter } = require('./lib/frames');

function isSseResponse(res) {
  const ct = (res && res.headers && res.headers['content-type']) || '';
  return typeof ct === 'string' && /^\s*text\/event-stream\s*;?/i.test(ct);
}

exports.server = function(server, options) {
  const streamUtils = options && options.streamUtils;
  if (!streamUtils) {
    return;
  }

  server.on('request', function(req, res) {
    if (!req || typeof req.on !== 'function') {
      return;
    }

    req.on('response', function(svrRes) {
      try {
        if (!isSseResponse(svrRes)) {
          return;
        }

        // Enable frames mode via custom parser hooks when available
        req.customParser = true;
        if (typeof req.initCustomParser === 'function') {
          req.initCustomParser();
        }
        if (typeof req.enableCustomParser === 'function') {
          req.enableCustomParser(svrRes);
        }

        const writeFrame = createFrameWriter(req, svrRes);
        const feed = createSseEventParser(function(evt) {
          writeFrame({
            opcode: 1,
            isClient: false,
            text: evt.raw,
            json: {
              event: evt.event,
              data: evt.data,
              id: evt.id,
              retry: evt.retry,
              fields: evt.fields
            }
          });
        });

        svrRes.on('data', function(chunk) {
          feed(chunk);
        });
        svrRes.on('end', function() {
          feed(null, true);
          writeFrame({ closed: true });
        });
        svrRes.on('error', function(err) {
          writeFrame({ err: String((err && err.message) || err || 'SSE stream error') });
        });
      } catch (e) {
        // no-op
      }
    });
  });
};