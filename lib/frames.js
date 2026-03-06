'use strict';

function nowId() {
  return String(Date.now());
}

function createFrameWriter(req, svrRes) {
  let seq = 0;

  function buildFrame(patch) {
    seq += 1;
    return Object.assign(
      {
        reqId: (req && (req.reqId || req.id)) || '',
        frameId: nowId() + '-' + seq,
        opcode: 1,
        isClient: false
      },
      patch
    );
  }

  return function writeFrame(patch) {
    const frame = buildFrame(patch);

    if (req && typeof req.writeFrame === 'function') {
      req.writeFrame(frame);
      return;
    }
    if (req && typeof req.emit === 'function') {
      req.emit('frame', frame);
      return;
    }
  };
}

module.exports = { createFrameWriter: createFrameWriter };