'use strict';

function createSseEventParser(onEvent) {
  /** @type {Buffer} */
  let buffer = Buffer.alloc(0);
  let cur = reset();

  function reset() {
    return { event: '', data: [], id: '', retry: '', fields: [] };
  }

  function emitEvent(raw) {
    const evt = {
      raw: raw,
      event: cur.event || 'message',
      data: cur.data.join('\n'),
      id: cur.id || '',
      retry: cur.retry || '',
      fields: cur.fields.slice(0)
    };
    cur = reset();
    onEvent(evt);
  }

  function parseBlock(rawEventBlock) {
    const lines = rawEventBlock.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].endsWith('\r') ? lines[i].slice(0, -1) : lines[i];
      if (!line) {
        continue;
      }
      if (line[0] === ':') {
        cur.fields.push({ field: 'comment', value: line.slice(1) });
        continue;
      }
      const colon = line.indexOf(':');
      let field;
      let value;
      if (colon === -1) {
        field = line;
        value = '';
      } else {
        field = line.slice(0, colon);
        value = line.slice(colon + 1);
        if (value[0] === ' ') {
          value = value.slice(1);
        }
      }

      cur.fields.push({ field: field, value: value });

      switch (field) {
        case 'event':
          cur.event = value;
          break;
        case 'data':
          cur.data.push(value);
          break;
        case 'id':
          cur.id = value;
          break;
        case 'retry':
          cur.retry = value;
          break;
      }
    }
  }

  function findEventBoundary(buf) {
    const len = buf.length;
    for (let i = 0; i < len - 1; i++) {
      // SSE boundary: \n\n
      if (buf[i] === 10 && buf[i + 1] === 10) {
        return { idx: i, sepLen: 2 };
      }

      // SSE boundary: \r\n\r\n
      if (i + 3 < len && buf[i] === 13 && buf[i + 1] === 10 && buf[i + 2] === 13 && buf[i + 3] === 10) {
        return { idx: i, sepLen: 4 };
      }
    }
    return null;
  }

  function feed(
    /** @type {Buffer} */
    chunk,
  ) {
    if (chunk && chunk.length) {
      const bufChunk = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      buffer = buffer.length ? Buffer.concat([buffer, bufChunk]) : bufChunk;
    }

    while (true) {
      const boundary = findEventBoundary(buffer);
      if (!boundary) {
        break;
      }
      const rawEventBlock = buffer.subarray(0, boundary.idx).toString('utf8');
      buffer = buffer.subarray(boundary.idx + boundary.sepLen);
      parseBlock(rawEventBlock);
      emitEvent(rawEventBlock);
    }

  }

  return feed;
}

module.exports = { createSseEventParser: createSseEventParser };