// The walkthrough preassembles these groups away from the body.
const groups = [
  { ids: [23, 1], offset: [0, -2.1, 1.6] },
  { ids: [28, 13], offset: [0, -2.5, 1.6] },
  { ids: [4, 27, 18], offset: [-.7, -1.2, 3.8] },
  { ids: [14, 29, 11], offset: [0, -.75, 2.3] },
]

export function shifted(target, [x=0, y=0, z=0, turn=0] = []) {
  return { ...target, x: target.x+x, y: target.y+y, z: target.z+z, ry: target.ry+turn }
}

export function seat(id, target) {
  return shifted(target, groups.find(g => g.ids.includes(id))?.offset)
}

// Each frame gives a duration in ms and offsets from the final assembled poses.
export function placement(id, duration) {
  const group = groups.find(g => g.ids.includes(id))
  const frames = []
  const add = (ms, poses) => frames.push({ ms, poses })
  const join = group?.ids.at(-1) === id
  const together = offset => Object.fromEntries(group.ids.map(n => [n, offset]))
  const slide = {
    15: [1.2], 21: [0,0,1.2], 3: [0,0,-1], 32: [-1], 25: [1],
    2: [0,0,1.2], 17: [0,-.8], 6: [0,0,-1], 7: [1.5], 33: [0,0,1.5],
  }[id]
  if (id === 18) {
    const [x,y,z] = group.offset
    add(duration, {18: [x,y-1.4,z,-Math.PI/2]})
    add(270, {18: [x,y,z,-Math.PI/2]})
    add(420, {18: group.offset})
    add(260, {2: [0,0,1]})
    add(520, together([-.7,0,0]))
    add(280, together([]))
    add(260, {2: []})
  } else if (id === 24) {
    add(duration, {24: [0,-3.6,0,-Math.PI]})
    add(390, {24: [0,0,-.45,-Math.PI]})
    add(540, {24: [0,0,-.45]})
  } else if (join) {
    add(duration, {[id]: group.offset})
    add(480, together(id === 1 ? [0,0,-.35] : []))
  } else if (slide) {
    add(duration, {[id]: slide})
    add(320, {[id]: []})
    if (id === 6) add(280, {24: []})
    if (id === 7) add(280, {1: [], 23: []})
  } else {
    add(duration, {[id]: group?.offset ?? []})
  }
  return frames
}
