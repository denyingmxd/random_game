import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
const file = (name) =>
  JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/' + name + '.json.gz', import.meta.url))))
export const loadWorld = () => ({ ...file('wuhan'), fabric: file('fabric') })
