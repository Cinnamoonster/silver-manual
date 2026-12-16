// expo-sqlite 56.0.6, web only: Uint8Array.set([length]) truncates the 32-bit
// result size to one byte. The reader expects the full Uint32. Keep native unchanged.
import { readFileSync, writeFileSync } from 'node:fs'
const path = new URL('../node_modules/expo-sqlite/web/WorkerChannel.ts', import.meta.url)
const source = readFileSync(path, 'utf8')
const oldSize = 'resultArray.set(new Uint32Array([length]), 0);'
const newSize = 'new Uint32Array(resultBuffer, 0, 1)[0] = length;'
function unsupported(feature) {
  throw new Error(
    `Unexpected expo-sqlite WorkerChannel.ts ${feature}. Review scripts/web-fix.mjs before building.`,
  )
}
if (!source.includes(oldSize) && !source.includes(newSize)) unsupported('result size write')
let patched = source.replace(oldSize, newSize)

// Busy-loop iteration counts vary by CPU and can time out during a real full-text
// scan even when the worker responds within tens of milliseconds.
const counter = 'let i = 0;'
const deadline = counter + ' const deadline = performance.now() + 5000;'
const iterations = /if \(i > [0-9_]+\) \{/g
const elapsed = 'if ((i & 4095) === 0 && performance.now() > deadline) {'
if (!source.includes("throw new Error('Sync operation timeout')")) unsupported('timeout error')
if (source.includes(deadline)) {
  if (!source.includes(elapsed) || source.match(iterations)) unsupported('patched timeout check')
} else {
  if (!source.includes(counter) || !source.match(iterations) || source.includes('const deadline'))
    unsupported('timeout loop')
  patched = patched.replace(counter, deadline).replaceAll(iterations, elapsed)
}

// Validate both patches before changing the shared dependency.
if (patched !== source) writeFileSync(path, patched)
