import crypto from 'node:crypto';

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function encodeFrame(opcode, payload) {
  const data = Buffer.isBuffer(payload) ? payload : Buffer.from(payload ?? '', 'utf8');
  const len = data.length;
  let header;

  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }

  return Buffer.concat([header, data]);
}

function createClient(socket, { maxPayloadBytes }) {
  let closed = false;
  let buffer = Buffer.alloc(0);
  let fragmentedOpcode = null;
  let fragmentedChunks = [];
  let fragmentedLength = 0;

  const messageHandlers = new Set();
  const closeHandlers = new Set();

  function emitClose(code = 1000, reason = '') {
    if (closed) return;
    closed = true;
    for (const fn of closeHandlers) {
      try {
        fn(code, reason);
      } catch {
        // Ignore handler errors during teardown
      }
    }
    messageHandlers.clear();
    closeHandlers.clear();
  }

  function safeWrite(frame) {
    if (closed || socket.destroyed || !socket.writable) return false;
    try {
      socket.write(frame);
      return true;
    } catch {
      emitClose(1006, 'write_error');
      return false;
    }
  }

  function close(code = 1000, reason = '') {
    if (closed) return;
    const reasonBuf = Buffer.from(String(reason).slice(0, 120), 'utf8');
    const payload = Buffer.alloc(2 + reasonBuf.length);
    payload.writeUInt16BE(code, 0);
    reasonBuf.copy(payload, 2);
    safeWrite(encodeFrame(0x8, payload));
    emitClose(code, reason);
    try {
      socket.end();
      socket.destroySoon?.();
    } catch {
      // Ignore socket close error
    }
  }

  function send(data) {
    if (closed) return false;
    const text = typeof data === 'string' ? data : JSON.stringify(data);
    return safeWrite(encodeFrame(0x1, text));
  }

  function ping(payload = Buffer.alloc(0)) {
    return safeWrite(encodeFrame(0x9, payload));
  }

  function pong(payload = Buffer.alloc(0)) {
    return safeWrite(encodeFrame(0xa, payload));
  }

  function dispatchMessage(text) {
    for (const fn of messageHandlers) {
      try {
        fn(text);
      } catch {
        // Keep connection alive on application handler errors
      }
    }
  }

  function processBuffer() {
    while (!closed && buffer.length >= 2) {
      const byte0 = buffer[0];
      const byte1 = buffer[1];
      const fin = (byte0 & 0x80) !== 0;
      const opcode = byte0 & 0x0f;
      const masked = (byte1 & 0x80) !== 0;
      let payloadLen = byte1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (buffer.length < 4) return;
        payloadLen = buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (buffer.length < 10) return;
        const bigLen = buffer.readBigUInt64BE(2);
        if (bigLen > BigInt(maxPayloadBytes)) {
          close(1009, 'Payload too large');
          return;
        }
        payloadLen = Number(bigLen);
        offset = 10;
      }

      if (payloadLen > maxPayloadBytes) {
        close(1009, 'Payload too large');
        return;
      }

      const maskLen = masked ? 4 : 0;
      const frameEnd = offset + maskLen + payloadLen;
      if (buffer.length < frameEnd) return;

      let payload;
      if (masked) {
        const mask = buffer.subarray(offset, offset + 4);
        const raw = buffer.subarray(offset + 4, frameEnd);
        payload = Buffer.alloc(payloadLen);
        for (let i = 0; i < payloadLen; i++) {
          payload[i] = raw[i] ^ mask[i & 3];
        }
      } else {
        payload = Buffer.from(buffer.subarray(offset, frameEnd));
      }

      buffer = buffer.subarray(frameEnd);

      // Control frames
      if (opcode === 0x8) {
        let code = 1000;
        let reason = '';
        if (payload.length >= 2) {
          code = payload.readUInt16BE(0);
          reason = payload.subarray(2).toString('utf8');
        }
        close(code, reason);
        return;
      }
      if (opcode === 0x9) {
        pong(payload);
        continue;
      }
      if (opcode === 0xa) {
        continue;
      }

      // Data frames (text / binary / continuation)
      if (opcode === 0x0) {
        if (fragmentedOpcode === null) {
          close(1002, 'Unexpected continuation frame');
          return;
        }
        fragmentedLength += payload.length;
        if (fragmentedLength > maxPayloadBytes) {
          close(1009, 'Fragmented message too large');
          return;
        }
        fragmentedChunks.push(payload);
        if (fin) {
          const full = Buffer.concat(fragmentedChunks);
          const msgOpcode = fragmentedOpcode;
          fragmentedOpcode = null;
          fragmentedChunks = [];
          fragmentedLength = 0;
          if (msgOpcode === 0x1) {
            dispatchMessage(full.toString('utf8'));
          }
        }
      } else if (opcode === 0x1 || opcode === 0x2) {
        if (!fin) {
          fragmentedOpcode = opcode;
          fragmentedChunks = [payload];
          fragmentedLength = payload.length;
          if (fragmentedLength > maxPayloadBytes) {
            close(1009, 'Fragmented message too large');
            return;
          }
        } else if (opcode === 0x1) {
          dispatchMessage(payload.toString('utf8'));
        }
      } else {
        close(1003, 'Unsupported opcode');
        return;
      }
    }
  }

  function handleData(chunk) {
    if (closed || !chunk || chunk.length === 0) return;
    buffer = buffer.length === 0 ? Buffer.from(chunk) : Buffer.concat([buffer, chunk]);
    processBuffer();
  }

  socket.on('data', handleData);
  socket.on('error', () => {
    emitClose(1006, 'socket_error');
  });
  socket.on('end', () => {
    emitClose(1000, 'socket_end');
  });
  socket.on('close', () => {
    emitClose(1006, 'socket_close');
  });

  return {
    send,
    ping,
    pong,
    close,
    get isOpen() {
      return !closed && !socket.destroyed;
    },
    onMessage(fn) {
      messageHandlers.add(fn);
      return () => messageHandlers.delete(fn);
    },
    onClose(fn) {
      closeHandlers.add(fn);
      return () => closeHandlers.delete(fn);
    },
    _feedInitialHead(head) {
      if (head && head.length > 0) {
        handleData(head);
      }
    },
  };
}

export function createWebSocketServer(httpServer, options = {}) {
  const { onConnection, maxPayloadBytes = 65536 } = options;
  const clients = new Set();

  function onUpgrade(req, socket, head) {
    const upgradeHeader = req.headers.upgrade;
    const key = req.headers['sec-websocket-key'];
    const version = req.headers['sec-websocket-version'];

    if (
      typeof upgradeHeader !== 'string' ||
      upgradeHeader.toLowerCase() !== 'websocket' ||
      typeof key !== 'string' ||
      !key.trim() ||
      (version && version !== '13')
    ) {
      socket.write('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }

    const accept = crypto
      .createHash('sha1')
      .update(key.trim() + WS_GUID)
      .digest('base64');

    const responseHeaders = [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${accept}`,
      '',
      '',
    ].join('\r\n');

    socket.setNoDelay?.(true);
    socket.write(responseHeaders);

    const client = createClient(socket, { maxPayloadBytes });
    clients.add(client);
    client.onClose(() => {
      clients.delete(client);
    });

    if (typeof onConnection === 'function') {
      onConnection(client, req);
    }

    if (head && head.length > 0) {
      client._feedInitialHead(head);
    }
  }

  httpServer.on('upgrade', onUpgrade);

  return {
    clients,
    closeAll() {
      for (const client of Array.from(clients)) {
        client.close(1001, 'Server shutting down');
      }
      clients.clear();
      httpServer.off('upgrade', onUpgrade);
    },
  };
}
