'use strict';

const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, '..', 'log');
const LOG_FILE = path.join(LOG_DIR, 'plugin.log');

let ensuring = false;
let ensured = false;

function pad(num) {
  return num < 10 ? '0' + num : String(num);
}

function formatDate(d) {
  return (
    d.getFullYear() +
    '-' +
    pad(d.getMonth() + 1) +
    '-' +
    pad(d.getDate()) +
    ' ' +
    pad(d.getHours()) +
    ':' +
    pad(d.getMinutes()) +
    ':' +
    pad(d.getSeconds())
  );
}

function ensureLogDir(done) {
  if (ensured) {
    done();
    return;
  }

  if (ensuring) {
    setTimeout(function() {
      ensureLogDir(done);
    }, 10);
    return;
  }

  ensuring = true;
  fs.access(LOG_DIR, function(accessErr) {
    if (!accessErr) {
      ensured = true;
      ensuring = false;
      done();
      return;
    }

    fs.mkdir(LOG_DIR, function(mkdirErr) {
      ensuring = false;
      if (mkdirErr && mkdirErr.code !== 'EEXIST') {
        done(mkdirErr);
        return;
      }
      ensured = true;
      done();
    });
  });
}

function append(line) {
  ensureLogDir(function(err) {
    if (err) {
      return;
    }
    fs.appendFile(LOG_FILE, line + '\n', function() {
      // ignore logging errors to avoid breaking request handling
    });
  });
}

function createLogger(name) {
  const scope = name || 'app';

  function write(level, message) {
    const text = typeof message === 'string' ? message : JSON.stringify(message);
    append('[' + formatDate(new Date()) + '] [PID:' + process.pid + '] [' + level + '] [' + scope + '] ' + text);
  }

  return {
    info: function(message) {
      write('INFO', message);
    },
    warn: function(message) {
      write('WARN', message);
    },
    error: function(message) {
      write('ERROR', message);
    },
    trace: function(message) {
        const traceInfo = new Error().stack.split('\n').slice(2, 20).join('\n');
        write('TRACE', message + '\n' + traceInfo);
    }
  };
}

module.exports = {
  createLogger: createLogger,
  logger: createLogger('whistle.sse-frames'),
  LOG_DIR: LOG_DIR,
  LOG_FILE: LOG_FILE
};