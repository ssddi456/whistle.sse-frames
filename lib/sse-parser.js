'use strict';

function createSseEventParser(onEvent) {
  let buffer = '';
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
      const line = lines[i];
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

  function feed(chunk, flush) {
    if (chunk) {
      buffer += chunk.toString('utf8');
    }
    buffer = buffer.replace(/\r\n/g, '\n');

    while (true) {
      const idx = buffer.indexOf('\n\n');
      if (idx === -1) {
        break;
      }
      const rawEventBlock = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      parseBlock(rawEventBlock);
      emitEvent(rawEventBlock);
    }

    if (flush && buffer) {
      const raw = buffer;
      buffer = '';
      parseBlock(raw);
      emitEvent(raw);
    }
  }

  return feed;
}

module.exports = { createSseEventParser: createSseEventParser };