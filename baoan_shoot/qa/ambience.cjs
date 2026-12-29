// Make loopable compact environmental sound beds from the generated WAVs.
// Node.js with a local ffmpeg binary. Source recordings stay unmodified.
const path = require('node:path'),
  fs = require('node:fs'),
  { spawnSync } = require('node:child_process')
const ff = process.argv[2] || 'ffmpeg',
  dir = path.resolve(__dirname, '../assets')
for (const [id, file] of [
  ['grove', 'music-16s-d0db3902606f.wav'],
  ['shore', 'music-16s-67e43cbd1410.wav'],
]) {
  const bytes = fs.readFileSync(path.join(dir, 'original', file))
  const index = bytes.indexOf('data') + 8,
    hz = bytes.readUInt32LE(24)
  if (index < 8 || hz !== 48000 || bytes.readUInt16LE(32) !== 4 || bytes.readUInt16LE(34) !== 16)
    throw Error('Expected 48k stereo PCM16')
  const raw = bytes.subarray(index),
    trim = Math.floor(hz * 0.15)
  const len = raw.length / 4 - 2 * trim,
    blend = Math.round(hz * 1.35),
    out = Buffer.alloc((len - blend) * 4)
  let total = 0,
    peak = 0
  for (let i = 0; i < len; i++)
    for (let s = 0; s < 4; s += 2) {
      const a = raw.readInt16LE((i + trim) * 4 + s) / 32768
      total += a * a
      peak = Math.max(peak, Math.abs(a))
    }
  const rms = Math.sqrt(total / (len * 2)),
    gain = Math.min(0.81 / peak, 0.042 / rms)
  const sample = (i, s) => raw.readInt16LE((i + trim) * 4 + s) * gain
  for (let i = blend; i < len; i++) {
    for (let s = 0; s < 4; s += 2) {
      let x = sample(i, s)
      if (i >= len - blend) {
        const j = i - (len - blend),
          t = ((j + 0.5) / blend) * Math.PI * 0.5
        x = x * Math.cos(t) + sample(j, s) * Math.sin(t)
      }
      out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x))), (i - blend) * 4 + s)
    }
  }
  const output = path.join(dir, id + '.mp3')
  const f = spawnSync(
    ff,
    [
      '-hide_banner',
      '-v',
      'error',
      '-n',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-i',
      'pipe:0',
      '-codec:a',
      'libmp3lame',
      '-b:a',
      '112k',
      output,
    ],
    { input: out, windowsHide: true }
  )
  if (f.status !== 0) throw Error(f.error?.message || f.stderr.toString())
  const check = spawnSync(
    ff,
    ['-hide_banner', '-v', 'error', '-i', output, '-f', 's16le', '-ar', '48000', '-ac', '2', 'pipe:1'],
    { maxBuffer: 4000000, windowsHide: true }
  )
  if (check.status !== 0 || Math.abs(check.stdout.length - out.length) > 4608)
    throw Error('MP3 decode or duration failed')
  console.log(id, fs.statSync(output).size, 'bytes', check.stdout.length / 192000, 's', gain.toFixed(2), 'x')
}
