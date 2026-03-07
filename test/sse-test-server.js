'use strict';

const http = require('http');
const url = require('url');

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 19090);

console.log('[sse-test-server] starting server on http://' + HOST + ':' + PORT);

function setSseHeaders(res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });
}

function writeEvent(res, evt) {
  if (evt.comment) {
    res.write(':' + evt.comment + '\n');
  }
  if (evt.id !== undefined) {
    res.write('id: ' + String(evt.id) + '\n');
  }
  if (evt.event) {
    res.write('event: ' + evt.event + '\n');
  }
  if (evt.retry !== undefined) {
    res.write('retry: ' + String(evt.retry) + '\n');
  }

  const lines = Array.isArray(evt.data) ? evt.data : [evt.data];
  for (let i = 0; i < lines.length; i++) {
    res.write('data: ' + String(lines[i]) + '\n');
  }
  res.write('\n');
}

function runBasicStream(res) {
  setSseHeaders(res);
  let i = 0;

  writeEvent(res, {
    comment: 'connected',
    event: 'hello',
    id: 1,
    data: 'SSE test server is ready'
  });

  const timer = setInterval(function() {
    i += 1;
    writeEvent(res, {
      event: 'tick',
      id: i + 1,
      data: 'tick-' + i
    });

    if (i >= 5) {
      clearInterval(timer);
      writeEvent(res, {
        event: 'done',
        id: i + 2,
        data: 'stream ended'
      });
      res.end();
    }
  }, 1000);

  res.on('close', function() {
    clearInterval(timer);
  });
}

function runMultiLineStream(res) {
  setSseHeaders(res);

  writeEvent(res, {
    event: 'multiline',
    id: 'm-1',
    data: ['line 1', 'line 2', 'line 3']
  });

  writeEvent(res, {
    event: 'meta',
    id: 'm-2',
    retry: 1500,
    data: JSON.stringify({ ok: true, source: 'multi' })
  });

  res.end();
}

function runJsonStream(res) {
  setSseHeaders(res);
  let i = 0;

  writeEvent(res, {
    event: 'connected',
    id: 'j-0',
    data: JSON.stringify({ type: 'connected', message: 'JSON SSE stream ready' })
  });

  const timer = setInterval(function() {
    i += 1;
    writeEvent(res, {
      event: 'update',
      id: 'j-' + i,
      data: JSON.stringify({
        type: 'update',
        seq: i,
        ts: new Date().toISOString(),
        payload: {
          value: Math.round(Math.random() * 100),
          status: i % 2 === 0 ? 'even' : 'odd'
        }
      })
    });

    if (i >= 5) {
      clearInterval(timer);
      writeEvent(res, {
        event: 'done',
        id: 'j-done',
        data: JSON.stringify({ type: 'done', total: i })
      });
      res.end();
    }
  }, 800);

  res.on('close', function() {
    clearInterval(timer);
  });
}

function runRawStream(res) {
  setSseHeaders(res);

  // This endpoint intentionally writes raw chunks to simulate fragmented packets.
  const chunks = [
    'id: 1\n',
    'event: raw\n',
    'data: part-A',
    '\n',
    'data: part-B\n\n',
    'event: raw\n',
    'data: second message\n\n'
  ];

  let idx = 0;
  const timer = setInterval(function() {
    if (idx >= chunks.length) {
      clearInterval(timer);
      res.end();
      return;
    }
    res.write(chunks[idx]);
    idx += 1;
  }, 250);

  res.on('close', function() {
    clearInterval(timer);
  });
}

const server = http.createServer(function(req, res) {
  const parsed = url.parse(req.url || '', true);

  if (parsed.pathname === '/sse') {
    runBasicStream(res);
    return;
  }
  if (parsed.pathname === '/sse/multiline') {
    runMultiLineStream(res);
    return;
  }
  if (parsed.pathname === '/sse/raw') {
    runRawStream(res);
    return;
  }
  if (parsed.pathname === '/sse/json') {
    runJsonStream(res);
    return;
  }

  if (parsed.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, name: 'sse-test-server' }));
    return;
  }

  if (parsed.pathname === '/' || parsed.pathname === '/index.html') {
    const fs = require('fs');
    const htmlPath = require('path').join(__dirname, 'index.html');
    try {
      const html = fs.readFileSync(htmlPath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    } catch (e) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('index.html not found');
    }
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(
    [
      'SSE test server is running.',
      '',
      'Available endpoints:',
      '  /sse',
      '  /sse/multiline',
      '  /sse/raw',
      '  /sse/json',
      '  /health',
      '  / (HTML test page)'
    ].join('\n')
  );
});

server.listen(PORT, HOST, function() {
  console.log('[sse-test-server] listening on http://' + HOST + ':' + PORT);
});
