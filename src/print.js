import assert from 'node:assert/strict'
import * as THREE from 'three'
import { STLExporter } from 'three/addons/exporters/STLExporter.js'
import { STLLoader } from 'three/addons/loaders/STLLoader.js'
import { zipSync } from 'three/addons/libs/fflate.module.js'
import init from 'manifold-3d'
import { model, mmPerUnit, halfHeightMM } from './model'

const wasm = await init()
wasm.setup()
const { Manifold, Mesh } = wasm
const { defs } = model()

function solid(geometry) {
  const { position } = geometry.attributes
  const mesh = new Mesh({
    numProp: 3, vertProperties: position.array,
    triVerts: geometry.index ? Uint32Array.from(geometry.index.array) : Uint32Array.from({length: position.count}, (_, i) => i)
  })
  return new Manifold(mesh.merge())
}

const parts = defs.map(({group}) => Manifold.union(group.children.map(part => {
  part.updateMatrix()
  return solid(part.geometry.clone().applyMatrix4(part.matrix)
    .rotateX(Math.PI/2).scale(mmPerUnit, mmPerUnit, mmPerUnit))
})).simplify(.01))

// Reserve the corners, spindle and keys before cutting sockets in adjoining panels.
const order = [31,22,12,24,14,18,13,1,28,23,4,27,30,33,...defs.map(d => d.number)]
const clearance = Manifold.cube([.56,.56,.56], true)
const finished = new Map()
const cuts = []
for (const id of new Set(order)) {
  const raw = parts[id-1]
  const neighbors = cuts.filter(q => !raw.intersect(q).isEmpty())
  const trimmed = neighbors.length ? raw.subtract(Manifold.union(neighbors)).simplify(.008) : raw
  // Remove disconnected remnants of tabs cut by the sockets.
  const [part] = trimmed.decompose().sort((a,b) => b.volume()-a.volume())
  assert(part.volume() > .6*raw.volume(), 'Excessive material loss on #' + id)
  finished.set(id, part)
  cuts.push(raw.simplify(.035).minkowskiSum(clearance).simplify(.008))
}

const h = halfHeightMM
const core = Manifold.hull([[-50,-50,h],[50,-50,h],[50,50,h],[-50,50,h],[0,0,-h]]).scale(.974)
const display = Manifold.union([core,...finished.values()]).simplify(.01)
const files = { 'PRINTING.md': await Bun.file('PRINTING.md').bytes() }
const checked = []
let gap = Infinity
for (const [id, part] of [[0,display],...finished]) {
  const mesh = part.getMesh()
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(mesh.vertProperties,3))
  geometry.setIndex(new THREE.BufferAttribute(mesh.triVerts,1))
  const data = new Uint8Array(new STLExporter().parse(new THREE.Mesh(geometry), {binary:true}).buffer)
  const name = id ? 'parts/'+String(id).padStart(2,'0')+'-'+defs[id-1].name.toLowerCase().replaceAll(' ','-')+'.stl' : 'display.stl'
  const check = solid(new STLLoader().parse(data.buffer))
  assert(check.volume() > 0 && check.decompose().length === 1, name)
  if (id === 0 || id === 31) assert.equal(check.genus(), 1, name+' loop opening')
  if (id) {
    for (const other of checked) {
      assert(check.intersect(other).isEmpty(), name+' intersects another part')
      gap = Math.min(gap, check.minGap(other, .3))
      assert(gap >= .2, name+' insufficient clearance')
    }
    checked.push(check)
  }
  files[name] = data
}
assert.equal(checked.length, 33)
await Bun.write('models/millennium-print.zip', zipSync(files, {mtime:new Date(2020,0,1)}))
console.log('Verified display and 33 parts. Minimum seated gap', gap.toFixed(3), 'mm')
