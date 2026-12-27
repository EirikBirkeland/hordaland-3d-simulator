// Run with node tools/profiles.mjs. Only publish a complete, passing guide.
import {mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const local = path => new URL('../' + path, import.meta.url)
const read = name => JSON.parse(readFileSync(local('research/' + name + '.json'), 'utf8'))
const fish = [...read('fish'), ...read('deep')]
const records = new Map(fish.map(s => [s.id, s]))
const aliases = {saithe:'Sei / pale', 'cuckoo-wrasse':'Blåstål / rødnebb', redfish:'Uer / rødfisk'}
const name = s => aliases[s.id] ?? s.no

// Read model exports directly so a stale species/index.js cannot mask a missing file.
const models = new Set()
for (const file of readdirSync(local('src/models/')).filter(f => f.endsWith('.js') && f !== 'cod-pattern.js')) {
  const {ids} = await import(local('src/models/' + file))
  for (const id of ids) models.add(id)
}

const styles = ['cruise','shoal','flat','ray','angler','eel','hover','shark']
const channels = {
  speed:[.05,2], yaw:[-1,1], pitch:[-.45,.45], roll:[-.4,.4],
  lift:[-Infinity,Infinity], beat:[.15,2], bend:[.15,2], fin:[0,2]
}
const controls = Object.keys(channels)
const samples = 4096
function within(key, value, min, max) {
  assert(Number.isFinite(value) && value >= min && value <= max,
    `${key} = ${value} must be finite and within [${min}, ${max}]`)
}

function validate(p, id) {
  assert(records.has(id) && models.has(id), 'No matching fish record and model')
  assert.equal(p.id, id, 'Profile id must match filename')
  assert(styles.includes(p.style), 'Unknown style ' + p.style)
  for (const key of ['cruise','alert','turn','beat']) {
    assert(Number.isFinite(p[key]) && p[key] > 0, key + ' must be finite and positive')
  }
  within('burst', p.burst, p.cruise, Infinity)
  within('amplitude', p.amplitude, .02, .2)
  within('wavelength', p.wavelength, .45, 2)
  if (p.bottom !== null) within('bottom', p.bottom, 0, Infinity)
  for (const key of ['school','current']) within(key, p[key], 0, 1)
  assert([0,1,2].includes(p.rare), 'Expected rare to be 0, 1 or 2')
  for (const key of ['prey','predators']) {
    assert(Array.isArray(p[key]), key + ' must be an array')
    for (const other of p[key]) assert(models.has(other), `Unknown ${key} id ${other}`)
  }
  assert(typeof p.observation === 'string' && p.observation.trim() && [...p.observation].length <= 110,
    'Observation must contain 1–110 characters')
  for (const key of ['source','photo']) {
    assert(typeof p[key] === 'string' && URL.canParse(p[key]) && new URL(p[key]).protocol === 'https:',
      key + ' needs an HTTPS link')
  }
  assert(typeof p.act === 'function', 'Missing act(s,o)')
  if ('refine' in p) assert(typeof p.refine === 'function', 'Invalid refine function')
}

function run(p, state) {
  const o = Object.seal({speed:1, yaw:0, pitch:0, roll:0, lift:0, beat:1, bend:1, fin:1})
  p.act(state, o)
  return o
}

function sample(p) {
  // Sweep the seabed and open water in calm, pursuit, flight and transition.
  // Include time zero, rest, still water and both ends of the maturity range.
  const altitudes = [0, .03, .1, .3, p.bottom ?? 5, 1, 3, 16]
  const responses = [[0,0],[0,1],[1,0],[.5,0],[0,.5],[.5,.5],[1,1],[0,0]]
  for (let i = 0; i < samples; ++i) {
    const [fear,hunt] = responses[(i >> 3) % responses.length]
    const fraction = stride => ((i * stride) % 257) / 256
    const state = Object.freeze({
      t:i * .137, phase:6.28 * fraction(53), seed:fraction(149),
      size:.08 + 1.9 * fraction(89), age:fraction(191), depth:.2 + 320 * fraction(41),
      alt:altitudes[i % altitudes.length], dist:30 * fraction(11), fear, hunt,
      flow:.65 * fraction(31), speed:[0, p.cruise, p.burst, p.burst * fraction(17)][(i >> 6) % 4]
    })
    try {
      const out = run(p, state)
      for (const key of controls) within(key, out[key], ...channels[key])
      if (i % 127 === 0) assert.deepEqual(run(p, state), out, 'Inconsistent act output')
    } catch (error) {
      throw new Error(`act sample ${i}, t = ${state.t} s. ${error.message}`)
    }
  }
}

function reference(label, link) {
  const url = new URL(link)
  return `[${label} · ${url.hostname.replace(/^www\./, '')}](<${url.href}>)`
}

function guide(profiles) {
  const sorted = fish.slice().sort((a,b) => name(a).localeCompare(name(b), 'nb'))
  const lines = [
    '# Fish in motion', '',
    'These cues describe the movements designed for Hordaland. The linked species accounts and photo references provide background on the animals. Placement, timing and speeds are simulation choices. The guide covers the full fish library and makes no claim of local sightings.', '',
    'Sei and pale share one entry. The blåstål and rødnebb models use the same movement profile.', '',
    '## What to watch for', '',
    '| Fish | Movement in the simulation | References |',
    '| --- | --- | --- |'
  ]
  for (const s of sorted) {
    const p = profiles.get(s.id)
    const cue = p.observation.trim().replace(/\s+/g, ' ').replaceAll('|','\\|')
    lines.push(`| **${name(s)}**<br>${s.en}<br>*${s.latin}* | ${cue} | ${reference('Species',p.source)}<br>${reference('Photo',p.photo)} |`)
  }
  lines.push('', '## Movement settings', '',
    'Select a Norwegian name to open its profile. Cruise and burst are base speeds. Alert distance controls when the fish responds to an approaching diver. Height is the preferred distance above the seabed. Open water means the fish has no fixed bottom height. Beat is the base animation frequency before behavioural adjustments.', '',
    '| Profile | Cruise (m/s) | Burst (m/s) | Alert distance (m) | Height (m) | Beat (Hz) |',
    '| --- | ---: | ---: | ---: | ---: | ---: |')
  for (const s of sorted) {
    const p = profiles.get(s.id)
    lines.push(`| [${name(s)}](../../src/species/${s.id}.js) | ${p.cruise} | ${p.burst} | ${p.alert} | ${p.bottom ?? 'Open water'} | ${p.beat} |`)
  }
  return lines.join('\n') + '\n'
}

// Fictional creatures can swim but have no natural-history references.
const fiction = new Set(read('fiction').map(s => s.id + '.js'))
const files = readdirSync(local('src/species/')).filter(f => f.endsWith('.js') && f !== 'index.js' && !fiction.has(f))
const profiles = new Map()
const issues = []
for (const id of records.keys()) {
  if (!files.includes(id + '.js')) issues.push('Missing profile ' + id)
}
for (const file of files.sort()) {
  const id = file.slice(0,-3)
  try {
    const {default:p} = await import(local('src/species/' + file))
    validate(p,id)
    sample(p)
    profiles.set(id,p)
  } catch (error) {
    issues.push(file + ' — ' + error.message)
  }
}
console.log(`${profiles.size}/${fish.length} fish profiles passed, ${samples} states per profile.`)
if (issues.length) {
  console.error(issues.join('\n'))
  process.exitCode = 1
} else {
  mkdirSync(local('research/field/'), {recursive:true})
  writeFileSync(local('research/field/profiles.md'), guide(profiles))
  console.log('Wrote research/field/profiles.md')
}
