const fs = require('node:fs'),
  child = require('node:child_process'),
  ff = process.argv[2]
for (const [len, name, bitrate] of [
  [48, 'night', 160],
  [20, 'rain', 112],
]) {
  const file =
    'assets/original/' +
    fs.readdirSync('assets/original').find((f) => f.includes('-' + len + 's-') && f.endsWith('.wav'))
  const raw = fs.readFileSync(file),
    start = raw.indexOf('data') + 8,
    rate = raw.readUInt32LE(24)
  const bytes = raw.readUInt16LE(32),
    height = raw.readUInt16LE(34)
  if (bytes !== 4 || height !== 16) throw Error('Format')
  const s = raw.subarray(start),
    count = s.length / bytes,
    k = Math.floor(rate * (name === 'night' ? 0.045 : 1.37))
  for (let i = 0; i < k; i++) {
    const t = i / k
    for (let j = 0; j < 4; j += 2) {
      const p = (count - k + i) * 4 + j
      s.writeInt16LE(Math.round(s.readInt16LE(p) * (1 - t) + s.readInt16LE(i * 4 + j) * t), p)
    }
  }
  const ret = child.spawnSync(
    ff,
    [
      '-hide_banner',
      '-v',
      'error',
      '-y',
      '-f',
      's16le',
      '-ar',
      String(rate),
      '-ac',
      '2',
      '-i',
      'pipe:0',
      '-codec:a',
      'libmp3lame',
      '-b:a',
      bitrate + 'k',
      'assets/' + name + '.mp3',
    ],
    { input: s.subarray(k * bytes) },
  )
  console.log(name, ret.status, ret.stderr.toString().slice(0, 180))
}
