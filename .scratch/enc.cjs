const out = {
  b64hello: Buffer.from('hello').toString('base64'),          // expect aGVsbG8=
  b64foobar: Buffer.from('foobar').toString('base64'),         // expect Zm9vYmFy
  b64test: Buffer.from('test').toString('base64'),             // expect dGVzdA==
  codeLine: 'const total = items.length * 2;',
  rot13: 'pbafg gbgny = vgrzf.yratgu * 2;',
};
process.stdout.write(JSON.stringify(out));
