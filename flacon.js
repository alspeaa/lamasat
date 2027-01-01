// Orthographic projection keeps the label aligned with the original pack shot.
// Columns: cap/body join, body depth ratio and superellipse exponent, cap
// depth ratio and exponent, inner edge of the unprinted glass on either side.
;(() => {
  const shapes = [
    [0.235, 0.47, 11, 0.71, 6, 0.145],
    [0.315, 0.6, 8, 0.97, 3, 0.08],
    [0.255, 0.56, 13, 0.95, 4, 0.183],
    [0.337, 1.0, 2, 1.0, 2, 0.165],
    [0.3, 0.7, 10, 0.64, 8, 0.129],
    [0.274, 0.41, 15, 1.0, 2, 0.14],
    [0.402, 0.62, 5, 0.94, 3, 0.113],
    [0.265, 1.0, 2, 1.0, 2, 0.209],
  ]
  window.initFlacon = function initFlacon(T) {
    const host = document.getElementById('float')
    const hero = document.getElementById('heroImage')
    if (!host || !hero || window.flacon) return
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
    if (!gl) return

    let renderer,
      shaderError = false
    try {
      renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
      renderer.debug.onShaderError = () => {
        shaderError = true
      }
      renderer.setClearColor(0, 0)
    } catch {
      return
    }

    const scene = new T.Scene()
    const camera = new T.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.01, 4)
    camera.position.z = 2
    const circle = Math.PI * 2

    function makeShell(image, shape) {
      const [join, depth, power, lidDepth, lidPower] = shape
      const surface = document.createElement('canvas')
      const w = (surface.width = image.naturalWidth)
      const h = (surface.height = image.naturalHeight)
      const ctx = surface.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(image, 0, 0)
      const pixels = ctx.getImageData(0, 0, w, h).data
      const rows = []
      // Cast shadows have low alpha and do not form part of the revolving solid.
      for (let y = 0; y < h; ++y) {
        const offset = 4 * w * y + 3
        let left = 0,
          right = w - 1
        while (left < w && pixels[offset + left * 4] < 180) left++
        while (right > left && pixels[offset + right * 4] < 180) right--
        if (right - left > 2) rows.push([y, left, right + 1])
      }
      if (rows.length < h * 0.5) throw new Error('Missing bottle silhouette')
      const mid = rows[Math.floor(rows.length * 0.6)]
      const axis = (mid[1] + mid[2]) * 0.5
      const positions = [],
        coords = [],
        bounds = [],
        indices = []
      const sides = 88
      let ring = 0
      for (let j = 0; j < rows.length; ++j) {
        const [y, left, right] = rows[j]
        // Retain silhouettes at full resolution around the shoulders and neck.
        if (j > 0 && j + 1 < rows.length && j % 4 !== 0) {
          const prev = rows[j - 1],
            next = rows[j + 1]
          if (Math.abs(prev[1] - next[1]) + Math.abs(prev[2] - next[2]) < 4) continue
        }
        const v = (y + 0.5) / h
        const cap = v < join
        const p = cap ? lidPower : power
        const radius = (right - left) * 0.5
        const center = (left + right) * 0.5
        const zScale = radius * (cap ? lidDepth : depth)
        for (let k = 0; k < sides; k++) {
          const a = (k * circle) / sides,
            sin = Math.sin(a),
            cos = Math.cos(a)
          const r = (Math.abs(sin) ** p + Math.abs(cos) ** p) ** (-1 / p)
          const x = sin * r,
            z = cos * r
          positions.push((center + radius * x - axis) / h, 0.5 - v, (zScale * z) / h)
          coords.push(x, 1 - v, z)
          bounds.push(left / w, right / w)
          if (ring) {
            const a = (ring - 1) * sides + k
            const b = (ring - 1) * sides + ((k + 1) % sides)
            indices.push(a, a + sides, b, b, a + sides, b + sides)
          }
        }
        ring++
      }
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      geometry.setAttribute('profile', new T.Float32BufferAttribute(coords, 3))
      geometry.setAttribute('edges', new T.Float32BufferAttribute(bounds, 2))
      geometry.setIndex(indices)
      geometry.computeVertexNormals()
      return { geometry, offset: (axis - w / 2) / h }
    }

    const uniforms = {
      photo: { value: null },
      margin: { value: 0.14 },
      joinAt: { value: 0.75 },
      phase: { value: 0 },
      front: { value: 1 },
      collarSeal: { value: false },
    }
    // The photograph and the softbox calculations both use display-space RGB.
    const material = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      toneMapped: false,
      vertexShader: `
      attribute vec3 profile;
      attribute vec2 edges;
      varying vec3 point, n;
      varying vec2 span;
      varying float panelX;
      void main() {
        point = profile;
        span = edges;
        panelX = (normalMatrix * vec3(profile.x, 0., profile.z)).x;
        n = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
      fragmentShader: `
      varying vec3 point, n;
      varying vec2 span;
      varying float panelX;
      uniform sampler2D photo;
      uniform float phase, front, margin, joinAt;
      uniform bool collarSeal;
      vec4 sampleAt(float u) {
        return texture2D(photo, vec2(mix(span.x, span.y, u), point.y));
      }
      float softbox(float x, float mid, float width) {
        return 1. - smoothstep(.33, 1., abs(x - mid) / width);
      }
      void main() {
        vec3 normalV = normalize(n);
        float u = point.x * .5 + .5;
        float forward = smoothstep(.50, .985, front);
        float printArea = smoothstep(.025, .84 - .81 * forward, point.z);
        vec4 glass = sampleAt(u);
        if (printArea < 1.) {
          // Wrap the unprinted margins over the sides, interpolating across
          // the back panel so the original label appears only on the front.
          float corner = min(abs(point.z), abs(point.x));
          float inset = margin * (.88 - .55 * pow(corner, 6.));
          vec3 blank = mix(sampleAt(inset).rgb, sampleAt(1. - inset).rgb, u);
          if (point.y > joinAt) {
            float capU = .5 + .47 * point.x;
            if (collarSeal && point.y > .77 && point.y < .84) capU = .19 + .13 * point.x;
            blank = sampleAt(capU).rgb;
          }
          glass = mix(vec4(blank, 1.), glass, printArea);
        }
        if (glass.a < .025) discard;
        float side = 1. - printArea;
        float edge = pow(1. - clamp(normalV.z, 0., 1.), 2.);
        vec3 lightRay = reflect(vec3(0.,0.,-1.), normalV);
        float x = lightRay.x + .31 * panelX + .09 * point.y + .028 * sin(phase);
        float shine = softbox(x, -.59, .054) + .66 * softbox(x, .70, .10)
                    + .55 * softbox(x + .18 * point.y, -.32, .104)
                    + .60 * softbox(x, -.84, .017) + .91 * softbox(lightRay.y, .65, .086);
        float flag = softbox(x, .53, .063) + .64 * softbox(x, -.30, .18);
        float intensity = .048 + .43 * side + .062 * (1. - forward);
        vec3 rgb = glass.rgb * (1. - intensity * (.55 * edge + .33 * flag));
        rgb = mix(rgb, vec3(1., .977, .92), min(.88, intensity * (shine + .28 * edge)));
        gl_FragColor = vec4(rgb, glass.a);
      }`,
    })

    canvas.id = 'flacon'
    canvas.setAttribute('aria-hidden', 'true')
    canvas.style.cssText = 'grid-area:1/1;width:100%;height:100%;display:none;pointer-events:none'
    host.append(canvas)
    host.style.touchAction = 'pan-y pinch-zoom'
    host.style.userSelect = 'none'
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const dialogs = ['modal', 'details'].map((id) => document.getElementById(id)).filter(Boolean)
    let visible = true,
      sequence = 0,
      mesh = null,
      source = hero,
      current = -1
    let frame = 0,
      wake = 0,
      previous = 0,
      phase = 0,
      yaw = 0,
      turn,
      drag,
      locked = false
    function clear() {
      cancelAnimationFrame(frame)
      clearTimeout(wake)
      frame = previous = 0
      turn = drag = null
      if (mesh) {
        scene.remove(mesh)
        mesh.geometry.dispose()
        uniforms.photo.value.dispose()
        uniforms.photo.value = null
        mesh = null
      }
      canvas.style.display = 'none'
      source.style.removeProperty('opacity')
    }
    function redraw() {
      mesh.rotation.y = yaw
      uniforms.front.value = Math.cos(yaw)
      uniforms.phase.value = phase
      renderer.render(scene, camera)
      if (shaderError || gl.isContextLost()) throw new Error('WebGL unavailable')
    }
    function resize() {
      const size = Math.min(1450, Math.ceil(host.clientWidth * Math.min(2.5, devicePixelRatio * 1.5)))
      if (size > 0 && canvas.width !== size) renderer.setSize(size, size, false)
    }
    function refresh() {
      clearTimeout(wake)
      if (mesh && !frame) frame = requestAnimationFrame(tick)
    }
    function watchPlayback() {
      if (window.showMotion === false) wake = setTimeout(watchPlayback, 480)
      else refresh()
    }
    function tick(now) {
      frame = 0
      if (!mesh || !visible || document.hidden || dialogs.some((dialog) => dialog.open)) {
        previous = 0
        return
      }
      const dt = previous ? Math.min(0.065, (now - previous) / 1000) : 0
      previous = now
      const auto = window.showMotion !== false && !reduced.matches && !locked && !drag
      if (turn) {
        turn.time += dt
        const p = Math.min(1, turn.time / turn.duration)
        yaw = turn.start + turn.distance * (0.5 - 0.5 * Math.cos(Math.PI * p))
        if (p === 1) {
          phase = yaw = 0
          turn = null
        }
      } else if (auto) {
        phase += dt * 0.84
        yaw = Math.sin(phase) * 0.112
      }
      try {
        redraw()
      } catch {
        clear()
        return
      }
      if (auto || turn) refresh()
      else {
        previous = 0
        if (window.showMotion === false && !reduced.matches && !locked && !drag) {
          watchPlayback()
        }
      }
    }
    async function show(id, image) {
      const request = ++sequence
      clear()
      source = image || hero
      current = id
      if (!shapes[id] || gl.isContextLost()) return
      try {
        await source.decode()
        if (request !== sequence) return
        const { geometry, offset } = makeShell(source, shapes[id])
        mesh = new T.Mesh(geometry, material)
        mesh.position.x = offset
        scene.add(mesh)
        const texture = (uniforms.photo.value = new T.Texture(source))
        texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
        texture.needsUpdate = true
        uniforms.margin.value = shapes[id][5]
        uniforms.joinAt.value = 1 - shapes[id][0]
        uniforms.collarSeal.value = id === 0
        phase = yaw = 0
        locked = false
        resize()
        redraw()
        canvas.style.display = 'block'
        source.style.opacity = '0'
        refresh()
      } catch {
        if (request === sequence) clear()
      }
    }
    function rotate(full) {
      if (!mesh) return
      const nearest = Math.round(yaw / circle) * circle
      let distance = nearest - yaw
      if (full) distance += circle
      turn = { start: yaw, distance, time: 0, duration: full ? 2.25 : 0.52 }
      locked = false
      if (!full && reduced.matches) {
        turn = null
        yaw = phase = 0
      }
      refresh()
    }
    host.addEventListener('dragstart', (e) => e.preventDefault())
    host.addEventListener('pointerdown', (e) => {
      if (!mesh || !e.isPrimary || e.button !== 0) return
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, moving: false }
    })
    host.addEventListener('pointermove', (e) => {
      if (drag?.id !== e.pointerId || !(e.buttons & 1)) return
      const dx = e.clientX - drag.x
      if (!drag.moving) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return
        drag.moving = locked = true
        turn = null
        host.setPointerCapture(e.pointerId)
        window.dispatchEvent(new CustomEvent('flacondrag'))
      }
      yaw = drag.yaw + (dx * circle) / Math.max(260, host.clientWidth * 1.25)
      refresh()
    })
    function release(e) {
      if (e.pointerId !== drag?.id) return
      drag = null
      refresh()
    }
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    host.addEventListener('lostpointercapture', release)
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      ++sequence
      clear()
    })
    canvas.addEventListener('webglcontextrestored', () => show(current, source))
    document.addEventListener('visibilitychange', refresh)
    reduced.addEventListener('change', refresh)
    dialogs.forEach((dialog) => dialog.addEventListener('close', refresh))
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      refresh()
    }).observe(host)
    new ResizeObserver(() => {
      resize()
      refresh()
    }).observe(host)
    window.flacon = { show, spin: () => rotate(true), reset: () => rotate(false), refresh }
    show(Number(hero.dataset.id), hero)
  }

  // Software fallback for a requested turn only. Each horizontal cross-section
  // is convex, so the forward-facing arc projects once per visible column.
  // Reuse one projection table for the body and one for the lid on every row.
  function slice(depth, power, margin, lid) {
    const points = [],
      table = new Float32Array(1537 * 6)
    for (let j = 0; j <= 288; ++j) {
      const t = (j * Math.PI) / 144,
        s = Math.sin(t),
        c = Math.cos(t)
      const r = (Math.abs(s) ** power + Math.abs(c) ** power) ** (-1 / power)
      points.push([s * r, c * r])
    }
    function light(x, mid, width) {
      const delta = (x - mid) / width
      return Math.max(0, 1 - delta * delta)
    }
    function project(cos, sin) {
      let previous = depth * sin,
        span = 0
      for (let j = 1; j < points.length; j++) {
        const [x, z] = points[j - 1],
          dx = points[j][0] - x,
          dz = points[j][1] - z
        const start = previous
        const end = (previous = points[j][0] * cos + points[j][1] * depth * sin)
        if (end <= start) continue
        span = Math.max(span, end)
        const width = end - start
        const nx = (dx * sin - dz * depth * cos) / Math.hypot(dx, dz * depth)
        for (let k = Math.ceil(768 + start * 512); k < 768 + end * 512; ++k) {
          const pos = (k - 768) / 512,
            f = (pos - start) / width
          const u = x + dx * f,
            v = z + dz * f
          const weight = Math.min(1, Math.max(0, v / (0.06 + 0.71 * Math.min(1, 2 * (1 - cos)))))
          const ray = nx + pos * 0.29
          const glint =
            light(ray, -0.62, 0.065) + 0.55 * light(ray, 0.48, 0.12) + 0.4 * light(ray, 0.9, 0.032)
          const spec = (1 - weight) * 0.46
          const shine = spec * (glint + nx * nx * 0.2)
          const q = k * 6
          table[q] = 0.5 + u * 0.5
          table[q + 1] = lid
            ? 0.5 + u * 0.47
            : margin * (0.92 - 0.53 * Math.min(Math.abs(u), Math.abs(v)) ** 6)
          const shade = (1 - shine) * (1 - spec * (0.48 * nx * nx + 0.41 * light(ray, 0.28, 0.15)))
          table[q + 2] = shade * weight
          const blank = shade * (1 - weight)
          table[q + 3] = lid ? blank : blank * (0.5 - u * 0.5)
          table[q + 4] = lid ? 0 : blank * (0.5 + u * 0.5)
          table[q + 5] = shine * 255
        }
      }
      return span
    }
    return { table, project }
  }

  let cancelTurn
  window.softwareTurn = async () => {
    const hero = document.getElementById('heroImage')
    const host = document.getElementById('float')
    const id = Number(hero?.dataset.id)
    const onGPU = () => document.getElementById('flacon')?.style.display === 'block'
    if (!host || !shapes[id] || onGPU()) return
    cancelTurn?.()
    const src = hero.src,
      opacity = hero.style.opacity
    const canvas = document.createElement('canvas')
    let frame,
      cancelled = false
    function stop() {
      cancelled = true
      cancelAnimationFrame(frame)
      canvas.remove()
      if (!onGPU()) hero.style.opacity = opacity
      cancelTurn = null
    }
    cancelTurn = stop
    const stale = () =>
      hero.src !== src || Number(hero.dataset.id) !== id || hero.hidden || document.hidden || onGPU()
    try {
      await hero.decode()
      if (cancelled) return
      if (stale()) return stop()
      const [join, depth, power, capDepth, capPower, margin] = shapes[id]
      const body = slice(depth, power, margin, false),
        cap = slice(capDepth, capPower, margin, true)
      const n =
        (canvas.width =
        canvas.height =
          Math.max(320, Math.min(640, Math.round(host.clientWidth * 1.35))))
      canvas.setAttribute('aria-hidden', 'true')
      canvas.style.cssText = 'grid-area:1/1;width:100%;height:100%;pointer-events:none'
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      const w = (n * hero.naturalWidth) / hero.naturalHeight
      ctx.drawImage(hero, (n - w) / 2, 0, w, n)
      const photo = ctx.getImageData(0, 0, n, n).data
      const output = ctx.createImageData(n, n),
        pixels = output.data
      const rows = []
      for (let y = 0; y < n; y++) {
        const base = y * n
        let l = 0,
          r = n - 1
        while (l < n && photo[(base + l) * 4 + 3] < 180) l++
        while (r > l && photo[(base + r) * 4 + 3] < 180) r--
        if (r > l)
          rows.push({ base, l, r, center: (l + r) / 2, radius: (r - l + 1) / 2, lid: y < join * n })
      }
      if (rows.length < n * 0.5) return stop()
      const axis = rows[Math.floor(rows.length * 0.6)].center
      function paint(angle) {
        const cos = Math.cos(angle),
          sin = Math.sin(angle)
        const bodySpan = body.project(cos, sin),
          capSpan = cap.project(cos, sin)
        pixels.fill(0)
        for (const { base, l, r, center, radius, lid } of rows) {
          const table = lid ? cap.table : body.table,
            span = lid ? capSpan : bodySpan
          const cx = axis + (center - axis) * cos,
            width = span * radius
          const lo = Math.ceil(768 - span * 512),
            hi = Math.ceil(768 + span * 512) - 1
          const step = 512 / radius,
            end = Math.min(n - 1, Math.floor(cx + width))
          for (let x = Math.max(0, Math.ceil(cx - width)); x <= end; x++) {
            const q = Math.min(hi, Math.max(lo, Math.round(768 + (x - cx) * step))) * 6
            const front = (base + l + Math.round((r - l) * table[q])) * 4
            const inset = Math.round((r - l) * table[q + 1])
            const left = (base + l + inset) * 4,
              right = (base + r - inset) * 4
            const out = (base + x) * 4
            for (let c = 0; c < 3; c++) {
              pixels[out + c] =
                photo[front + c] * table[q + 2] +
                photo[left + c] * table[q + 3] +
                photo[right + c] * table[q + 4] +
                table[q + 5]
            }
            pixels[out + 3] = 255 * Math.min(1, width - Math.abs(x - cx) + 0.5)
          }
        }
        ctx.putImageData(output, 0, 0)
      }
      paint(0)
      host.append(canvas)
      hero.style.opacity = '0'
      const start = performance.now()
      function tick(now) {
        const t = (now - start) / 2100
        if (t >= 1 || stale()) return stop()
        try {
          paint(Math.PI * (1 - Math.cos(Math.PI * t)))
        } catch {
          return stop()
        }
        frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    } catch {
      if (!cancelled) stop()
    }
  }
})()
