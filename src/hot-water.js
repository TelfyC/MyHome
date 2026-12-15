// Rated gas heater output in L/min for a 25 °C rise. Both taps are
// expressed as equivalent volumes of mixed water at 40 °C.
export function hotFlow(rating, inlet) {
  return rating * 25 / (40 - inlet)
}

export function waterPath(points) {
  const [, x, z] = points[0]
  const [, sx, sz] = points[1]
  const [, hx, hz] = points[2]
  const [, bx, bz] = points[3]
  return `<path d="M${sx} ${sz} V${z} H${x} V${hz} H${hx} M${bx} ${hz} V${bz}"
    fill="none" stroke="var(--ink)" stroke-width=".065" stroke-dasharray=".12 .06"/>`
}

export function waterSizing(host) {
  host.innerHTML = `
    <h3>两处同时用水 · 折算到 40 ℃</h3>
    <div class="water-inputs">
      <label>进水温度
        <select id="inlet"><option value="5">5 ℃</option><option value="10" selected>10 ℃</option><option value="15">15 ℃</option><option value="20">20 ℃</option></select>
      </label>
      <label>花洒
        <select id="showerFlow"><option value="6">6 L/min</option><option value="8" selected>8 L/min</option><option value="10">10 L/min</option><option value="12">12 L/min</option></select>
      </label>
      <label>厨房
        <select id="sinkFlow"><option value="0">关闭</option><option value="3">3 L/min</option><option value="4" selected>4 L/min</option><option value="6">6 L/min</option></select>
      </label>
    </div>
    <output id="flowResult" aria-live="polite"></output>
    <small>以温升 25 ℃ 的额定热水产率估算，只比较加热能力。实际受水压、气量、机型和管路影响，未计管损或台盆同时使用。</small>`
  const [inlet, shower, sink] = host.querySelectorAll('select')
  function update() {
    const need = Number(shower.value) + Number(sink.value)
    const flow = rating => hotFlow(rating, Number(inlet.value))
    const note = flow(18) < need ? '18 升机也偏小，建议降低同时流量或复核更大机型。'
      : flow(18) - need < 1 ? '18 升机理论余量不足 1 L/min，建议淋浴时减小厨房流量。'
      : '18 升机有一定热量余量，仍需核对两处同时开水时的实际流量。'
    host.querySelector('output').textContent =
      `需求 ${need} L/min　·　16 升机约 ${flow(16).toFixed(1)}，18 升机约 ${flow(18).toFixed(1)} L/min。${note}`
  }
  host.onchange = update
  update()
}
