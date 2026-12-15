// Local alternatives for a single shot. Never mutate the shared plan.
export function sceneFor(plan, view) {
  if (!view.placements && view.openDoor === undefined) return plan
  const scene = { ...plan }
  if (view.placements) {
    const changes = new Map(view.placements.map(item => [item[0], item]))
    scene.furniture = plan.furniture.map(item => changes.get(item[0]) ?? item)
  }
  if (view.openDoor !== undefined) {
    const frame = plan.doors[view.openDoor]
    const [x, z, , end, height] = frame
    scene.openFrame = { index: view.openDoor, frame }
    scene.doors = plan.doors.slice()
    // Entry on the right wall, hinged on the kitchen side, swung 90° inward.
    scene.doors[view.openDoor] = [x, z, x - (end - z), z, height]
  }
  return scene
}
