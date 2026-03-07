'use strict';

function nowId() {
  return String(Date.now());
}

function createFrameWriter(
  /** @type {Whistle.PluginRequest} */ req,
  svrRes
) {
  let seq = 0;

  const session = new Promise((resolve) => {
    req.getSession((err, session) => {
      if (err) {
        resolve(null);
      } else {
        resolve(session);
      }
    });
  });

  function buildFrame(patch) {
    seq += 1;
    return Object.assign(
      {
        reqId: req.originalReq.id,
        frameId: nowId() + '-' + seq,
        opcode: 1,
        isClient: false
      },
      patch
    );
  }

  return function writeFrame(patch) {
    const frame = buildFrame(patch);

  };
}

module.exports = { createFrameWriter: createFrameWriter };