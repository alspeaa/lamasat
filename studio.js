import * as T from './three.js'
function studio() {
  const canvas = document.createElement('canvas'),
    gl = canvas.getContext('webgl2', { alpha: true, antialias: true })

  const renderer = gl
    ? new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
    : software()
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(29, 1, 0.1, 60)
  const bottle = new T.Group(),
    lid = new T.Group(),
    stage = new T.Group()
  scene.add(stage, bottle)
  bottle.add(lid)
  const PI = Math.PI,
    TAU = PI * 2
  // HDR studio panorama with strip lights and dark flags
  let data = new Float32Array(512 * 256 * 4)
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 512; x++) {
      let u = x / 512,
        v = y / 256,
        h = 0.045 + 0.31 * v
      for (let [center, width, power, low, high] of [
        [0.035, 0.033, 4, 0.37, 0.85],
        [0.2, 0.09, 2, 0.4, 0.77],
        [0.37, 0.015, 10, 0.25, 0.87],
        [0.51, 0.055, 3, 0.4, 0.9],
        [0.59, 0.012, 9, 0.32, 0.72],
        [0.68, 0.028, 4, 0.39, 0.85],
        [0.793, 0.004, 6, 0.35, 0.83],
        [0.88, 0.052, 8, 0.29, 0.77],
        [0.949, 0.009, 10, 0.21, 0.76],
      ])
        if (v > low && v < high && Math.abs(u - center) < width) h += power
      if (v > 0.85) h += 3
      if (v < 0.27) h += 0.65
      data.set([h, h * 0.94, h * 0.88, 1], 4 * (512 * y + x))
    }
  const env = new T.DataTexture(data, 512, 256, T.RGBAFormat, T.FloatType)
  env.mapping = T.EquirectangularReflectionMapping
  env.needsUpdate = true
  if (gl) {
    const pm = new T.PMREMGenerator(renderer)
    scene.environment = pm.fromEquirectangular(env).texture
    pm.dispose()
  }
  env.dispose()
  const metal = new T.MeshStandardMaterial({ metalness: 1, roughness: 0.195 }),
    dark = new T.MeshStandardMaterial({ color: 0x361b21, metalness: 0.6, roughness: 0.28 })
  function mesh(parent, g, m, y = 0) {
    let obj = new T.Mesh(g, m)
    obj.position.y = y
    parent.add(obj)
    return obj
  }
  function cyl(parent, r, h, y, m = metal, top = r) {
    return mesh(parent, new T.CylinderGeometry(top, r, h, 128), m, y)
  }
  function trim(parent, r, y, t = 0.013, m = metal) {
    let obj = mesh(parent, new T.TorusGeometry(r, t, gl ? 12 : 6, gl ? 128 : 64), m, y)
    obj.rotation.x = PI / 2
    return obj
  }
  const stone = new T.MeshStandardMaterial({ color: 0xffe9dc, roughness: 0.4 })
  cyl(stage, 2.42, 0.43, -2.57, stone, 2.36)
  trim(stage, 2.37, -2.37, 0.023)
  trim(stage, 2.41, -2.756, 0.014)
  function texture(size, paint) {
    let c = document.createElement('canvas')
    c.width = c.height = size
    paint(c.getContext('2d'), size)
    let map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }
  const soft = texture(256, (c) => {
    let g = c.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, '#45141aff')
    g.addColorStop(0.55, '#51201c77')
    g.addColorStop(1, '#56101500')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  })
  function shadow(w, d, y, x, opacity) {
    let s = mesh(
      stage,
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({ map: soft, transparent: true, opacity, depthWrite: false }),
      y,
    )
    s.position.x = x
    s.rotation.x = -PI / 2
  }
  shadow(4.5, 2.5, -2.347, -0.18, 0.6)
  shadow(3, 1.95, -2.343, 0, 0.82)
  shadow(6.2, 4.7, -2.82, 0, 0.43)
  const uniforms = { ink: { value: new T.Color() }, clock: { value: 0 } }
  function surface(glass) {
    return new T.ShaderMaterial({
      transparent: glass,
      depthWrite: !glass,
      uniforms,
      vertexShader: `
varying vec3 N,V,P;
void main(){vec4 q=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;V=-q.xyz;P=position;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `
varying vec3 N,V,P;
uniform vec3 ink;uniform float clock;
float strip(float x,float mid,float w){return 1.-smoothstep(w*.66,w,abs(x-mid));}
void main(){
 vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
 float f=pow(1.-max(dot(n,v),0.),2.);
 float x=r.x+.09*P.x+.015*sin(P.y*3.);
 float light=strip(x,-.67,.065)+.7*strip(x,.49,.027)+.48*strip(x,.88,.12)+.39*strip(x,-.85,.014);
 light+=strip(r.y,.605,.092)*.65+strip(r.y,-.48,.04)*.45;
 float shade=strip(x,.72,.085)+strip(x,-.38,.023);
 float side=abs(n.x);
 vec3 col;float alpha;
 ${
   glass
     ? `
 float glint=pow(max(dot(r,normalize(vec3(-.68,.48,.59))),0.),165.);
 col=mix(vec3(.96,.82,.73),vec3(.13,.035,.018),min(.96,shade*.65+f*.9));
 col+=vec3(1.05)*light+glint*3.;
 alpha=clamp(.065+light*.74+f*.63+shade*.27+glint,.0,.96);
 `
     : `
 float glow=pow(max(.0,1.-abs(P.y+1.89)*1.8),3.);
 col=ink*(.43+.34*(P.y+2.3)+.85*side+glow*2.)+vec3(.055,.015,.01);
 col=mix(col,vec3(1.,.89,.79),.27*light+.16*max(0.,n.y)+glow*.29);
 col*=1.-.52*f-.24*shade;
 alpha=1.;
 `
 }
 gl_FragColor=vec4(col,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
    })
  }
  const glass = surface(true),
    fluid = surface(false)
  function shape(profile, exp, flutes = 0) {
    let pts = [],
      ids = [],
      steps = flutes ? 384 : 128
    profile.forEach(([y, w, d], j) => {
      for (let k = 0; k < steps; k++) {
        let t = (k * TAU) / steps,
          s = Math.sin(t),
          c = Math.cos(t),
          rad = (Math.abs(s) ** exp + Math.abs(c) ** exp) ** (-1 / exp)
        if (flutes) rad *= 1 + 0.009 * Math.cos(flutes * t)
        pts.push(w * s * rad, y, d * c * rad)
        if (j) {
          let a = (j - 1) * steps + k,
            b = (j - 1) * steps + ((k + 1) % steps)
          ids.push(a, b, a + steps, b, b + steps, a + steps)
        }
      }
    })
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    g.setIndex(ids)
    g.computeVertexNormals()
    return g
  }
  const bodyGroup = new T.Group()
  bottle.add(bodyGroup)
  const labelMat = new T.MeshBasicMaterial({ toneMapped: false })
  let imageLabel,
    settings = [],
    target = 0,
    yaw = 0,
    tilt = 0,
    pitch = 0,
    zoom = 1,
    zoomTo = 1,
    cap = 0,
    capTo = 0,
    holding = false,
    custom = false,
    previous,
    raf,
    visible = true
  function build(id) {
    let i = products[id].shape
    for (let obj of [...bodyGroup.children, ...lid.children]) {
      obj.geometry.dispose()
      obj.removeFromParent()
    }
    const w = [1.29, 1.42, 1.02, 1.19, 1.15][i],
      d = [0.82, 0.83, 0.7, 1.19, 0.79][i],
      e = [6, 4, 8, 2, 5][i],
      top = [0.85, 0.64, 1.05, 0.65, 0.95][i],
      r = [0.61, 0.83, 0.55, 0.75, 0.72][i]
    function profile(bottom, t, a, b) {
      return [
        [bottom, 0.001, 0.001],
        [bottom, a * 0.82, b * 0.81],
        [bottom + 0.025, a * 0.91, b * 0.91],
        [bottom + 0.09, a * 0.975, b * 0.978],
        [bottom + 0.18, a, b],
        [t - 0.24, a, b],
        [t - 0.12, a * 0.982, b * 0.98],
        [t - 0.052, a * 0.93, b * 0.91],
        [t, a * 0.78, b * 0.75],
        [t + 0.025, 0.37, 0.33],
        [t + 0.03, 0.001, 0.001],
      ]
    }
    let outer = mesh(bodyGroup, shape(profile(-2.34, top, w, d), e), glass)
    outer.renderOrder = 4
    let inner = mesh(bodyGroup, shape(profile(-2.065, top - 0.38, w - 0.105, d - 0.1), e), fluid)
    let neck = top + 0.05
    cyl(bodyGroup, 0.35, 0.4, neck + 0.135)
    trim(bodyGroup, 0.355, neck + 0.04, 0.032)
    trim(bodyGroup, 0.35, neck + 0.23, 0.013, dark)
    cyl(bodyGroup, 0.185, 0.41, neck + 0.49)
    cyl(bodyGroup, 0.245, 0.245, neck + 0.69)
    let nozzle = cyl(bodyGroup, 0.05, 0.02, neck + 0.69, dark)
    nozzle.rotation.x = PI / 2
    nozzle.position.z = 0.245
    let y = neck + 0.29,
      h = 2.29 - y
    mesh(
      lid,
      shape(
        [
          [y, r, r],
          [y + h, r, r],
        ],
        2,
        i === 1 ? 0 : 96,
      ),
      metal,
    )
    for (let level of [y, y + h]) {
      cyl(lid, r + 0.012, 0.062, level)
      trim(lid, r, level + 0.029, 0.014)
    }
    trim(lid, r * 0.85, y + h + 0.035, 0.012)
    let b = i === 2 ? 0.76 : 0.85
    const g = new T.PlaneGeometry(2 * b, 1.46, 64, 1),
      pos = g.attributes.position
    for (let k = 0; k < pos.count; k++) {
      let x = pos.getX(k)
      pos.setZ(k, d * (1 - Math.abs(x / w) ** e) ** (1 / e) + 0.014)
    }
    imageLabel = mesh(bodyGroup, g, labelMat, -0.66)
  }
  function update(i, color, finish, engraving) {
    if (i !== previous) {
      build(i)
      previous = i
      target = -0.32
      yaw = -1.7
      capTo = cap = 0
      zoomTo = 1
      tilt = 0
    }
    uniforms.ink.value.set(color)
    metal.color.set(['#efbb70', '#40373b', '#e5e6eb', '#ed9f88'][finish])
    labelMat.map?.dispose()
    labelMat.map = texture(768, (c) => {
      c.fillStyle = '#fff9ed'
      c.fillRect(0, 0, 768, 768)
      c.strokeStyle = '#b28a4b'
      c.lineWidth = 6
      c.strokeRect(19, 19, 730, 730)
      c.lineWidth = 2
      c.strokeRect(34, 34, 700, 700)
      c.textAlign = 'center'
      c.fillStyle = '#44262a'
      c.font = 'bold 71px Georgia'
      c.fillText('L A M A S A T', 384, 176, 620)
      c.font = '54px Georgia'
      c.fillStyle = '#a16e34'
      c.fillText('—  ✦  —', 384, 294)
      c.fillStyle = '#381822'
      c.font = engraving ? 'bold 86px T, Arial' : '52px Georgia'
      c.fillText(engraving || items[i][1], 384, 440, 635)
      c.font = '34px Georgia'
      c.fillText('E A U   D E   P A R F U M', 384, 608, 560)
      c.font = '28px Georgia'
      c.fillText(items[i][5] + ' ml', 384, 676)
    })
    labelMat.needsUpdate = true
    start()
  }
  function software() {
    const ctx = canvas.getContext('2d'),
      cache = new WeakMap()
    let image, buf, n
    function pixels(map) {
      if (!cache.has(map)) {
        let c = map.image
        cache.set(map, c.getContext('2d').getImageData(0, 0, c.width, c.height).data)
      }
      return cache.get(map)
    }
    function drawObject(o) {
      const g = o.geometry,
        m = o.material,
        attr = g.attributes,
        pos = attr.position.array,
        normal = attr.normal.array,
        uv = attr.uv?.array,
        idx = g.index.array
      const mv = new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse, o.matrixWorld),
        mat = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, mv).elements,
        nm = new T.Matrix3().getNormalMatrix(mv).elements
      const p = new Float32Array(pos.length * 2),
        pix = image.data,
        isGlass = m === glass,
        isFluid = m === fluid,
        tex = m.map ? pixels(m.map) : null,
        ts = m.map?.image.width
      let color = (isFluid ? uniforms.ink.value : m.color || new T.Color()).clone().convertLinearToSRGB()
      for (let j = 0; j < pos.length; j += 3) {
        let x = pos[j],
          y = pos[j + 1],
          z = pos[j + 2],
          d = 1 / (mat[3] * x + mat[7] * y + mat[11] * z + mat[15]),
          k = j * 2
        p[k] = (1 + (mat[0] * x + mat[4] * y + mat[8] * z + mat[12]) * d) * n * 0.5
        p[k + 1] = (1 - (mat[1] * x + mat[5] * y + mat[9] * z + mat[13]) * d) * n * 0.5
        p[k + 2] = d
        x = normal[j]
        y = normal[j + 1]
        z = normal[j + 2]
        p[k + 3] = nm[0] * x + nm[3] * y + nm[6] * z
        p[k + 4] = nm[1] * x + nm[4] * y + nm[7] * z
        p[k + 5] = nm[2] * x + nm[5] * y + nm[8] * z
      }
      for (let j = 0; j < idx.length; j += 3) {
        const A = idx[j] * 6,
          B = idx[j + 1] * 6,
          C = idx[j + 2] * 6,
          x = p[A],
          y = p[A + 1],
          u = p[B] - x,
          v = p[B + 1] - y,
          w = p[C] - x,
          h = p[C + 1] - y,
          det = u * h - v * w
        if (det >= -0.0001) continue
        let x0 = Math.max(0, Math.ceil(x + Math.min(0, u, w))),
          x1 = Math.min(n - 1, Math.floor(x + Math.max(0, u, w))),
          y0 = Math.max(0, Math.ceil(y + Math.min(0, v, h))),
          y1 = Math.min(n - 1, Math.floor(y + Math.max(0, v, h)))
        for (let Y = y0; Y <= y1; Y++)
          for (let X = x0; X <= x1; X++) {
            let b = ((X - x) * h - (Y - y) * w) / det,
              c = ((Y - y) * u - (X - x) * v) / det,
              a = 1 - b - c
            if (a < -0.00001 || b < -0.00001 || c < -0.00001) continue
            let offset = Y * n + X,
              k = offset * 4,
              z = a * p[A + 2] + b * p[B + 2] + c * p[C + 2]
            if (z <= buf[offset]) continue
            let r,
              gc,
              bl,
              alpha = 1
            if (tex) {
              let U = (uv[A / 3] * a * p[A + 2] + uv[B / 3] * b * p[B + 2] + uv[C / 3] * c * p[C + 2]) / z,
                V =
                  (uv[A / 3 + 1] * a * p[A + 2] +
                    uv[B / 3 + 1] * b * p[B + 2] +
                    uv[C / 3 + 1] * c * p[C + 2]) /
                  z
              let t = (Math.round((1 - V) * (ts - 1)) * ts + Math.round(U * (ts - 1))) * 4
              r = tex[t]
              gc = tex[t + 1]
              bl = tex[t + 2]
              alpha = (tex[t + 3] / 255) * m.opacity
            } else {
              let nx = a * p[A + 3] + b * p[B + 3] + c * p[C + 3],
                ny = a * p[A + 4] + b * p[B + 4] + c * p[C + 4],
                nz = a * p[A + 5] + b * p[B + 5] + c * p[C + 5]
              let f = 1 - Math.max(nz, 0),
                s = nx + 0.14 * (X / n - 0.5),
                light = Math.max(
                  0,
                  1 - Math.abs(s + 0.53) * 14,
                  1 - Math.abs(s - 0.37) * 25,
                  0.9 - Math.abs(s - 0.81) * 9,
                  0.75 - Math.abs(ny - 0.57) * 14,
                  0.65 - Math.abs(ny + 0.52) * 12,
                )
              let stripe = Math.max(0, 1 - Math.abs(s + 0.72) * 27, 0.8 - Math.abs(s - 0.64) * 14)
              if (isGlass) {
                let value = 245 - 170 * f - 105 * stripe + 167 * light
                r = value + 12
                gc = value - 8
                bl = value - 19
                alpha = Math.min(1, 0.082 + 0.62 * f + 0.88 * light + 0.4 * stripe)
              } else {
                let l = 1,
                  shine = 0
                if (isFluid) {
                  l = 0.83 + 0.27 * (0.5 - Y / n) + 0.3 * nx - 0.4 * f
                  shine =
                    light * 90 + Math.max(0, 1 - Math.abs(Y / n - 0.74) * 15) * 55 + Math.max(0, ny) * 65
                } else if (m === stone) {
                  l = 0.92 + 0.11 * ny - 0.15 * nx + 0.07 * Math.cos(nx * 4)
                  shine = 6
                } else {
                  l = 0.76 + 0.34 * Math.cos(11 * s + 2) + 0.25 * Math.sin(19 * s) + 0.18 * ny
                  shine = light * 170 + Math.max(0, ny) * 54
                }
                r = color.r * 255 * l + shine
                gc = color.g * 255 * l + shine
                bl = color.b * 255 * l + shine
              }
            }
            if (m.depthWrite) buf[offset] = z
            let old = (pix[k + 3] / 255) * (1 - alpha),
              sum = alpha + old
            if (sum > 0) {
              pix[k] = (pix[k] * old + r * alpha) / sum
              pix[k + 1] = (pix[k + 1] * old + gc * alpha) / sum
              pix[k + 2] = (pix[k + 2] * old + bl * alpha) / sum
              pix[k + 3] = sum * 255
            }
          }
      }
    }
    return {
      setSize(size) {
        canvas.width = canvas.height = n = size
        image = ctx.createImageData(n, n)
        buf = new Float32Array(n * n)
      },
      render() {
        if (!image) return
        image.data.fill(0)
        buf.fill(0)
        scene.updateMatrixWorld(true)
        camera.updateMatrixWorld(true)
        let objects = []
        scene.traverseVisible((o) => {
          if (o.isMesh) objects.push(o)
        })
        objects.sort(
          (a, b) =>
            a.renderOrder - b.renderOrder ||
            Number(a.material.transparent) - Number(b.material.transparent),
        )
        objects.forEach(drawObject)
        ctx.putImageData(image, 0, 0)
      },
    }
  }
  function resize() {
    let size = Math.min(
      gl ? 1350 : 600,
      Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio * 1.35)),
    )
    if (size > 0 && (canvas.width !== size || canvas.height !== size)) renderer.setSize(size, size, false)
    start()
  }
  function draw(t) {
    raf = 0
    if (!visible || document.hidden) return
    const rate = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : gl ? 0.115 : 0.235
    yaw += (target - yaw) * rate
    pitch += (tilt - pitch) * rate
    zoom += (zoomTo - zoom) * rate
    cap += (capTo - cap) * rate
    const moving =
      Math.abs(yaw - target) + Math.abs(pitch - tilt) + Math.abs(zoomTo - zoom) + Math.abs(capTo - cap) >
      0.003
    if (!gl) {
      const size = Math.min(moving ? 600 : 1650, Math.round(canvas.clientWidth * (moving ? 1.1 : 2.5)))
      if (size && canvas.width !== size) renderer.setSize(size, size, false)
    }
    stage.position.y = -Math.max(0, zoom - 1) * 4.3
    lid.position.y = cap * 1.04
    lid.rotation.y = cap * 0.85
    bottle.rotation.y = yaw
    bottle.scale.setScalar(1 - (100 - items[index][5]) * 0.0016)
    bottle.position.y = -2.34 * (1 - bottle.scale.x)
    camera.position.set(0, 1.34 + pitch * 4, (13.45 + 1.62 * cap) / zoom)
    camera.lookAt(0, -0.21 + 0.48 * cap, 0)
    renderer.render(scene, camera)
    if (moving) start()
  }
  function start() {
    if (!raf) raf = requestAnimationFrame(draw)
  }
  const observer = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    start()
  })
  observer.observe(canvas)
  document.addEventListener('visibilitychange', start)
  new ResizeObserver(resize).observe(canvas)
  canvas.id = 'model'
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', 'زجاجة ثلاثية الأبعاد، اسحب لتدويرها')
  let px,
    py,
    speed = 0,
    last
  canvas.onpointerdown = (e) => {
    holding = true
    px = e.clientX
    py = e.clientY
    target = yaw
    speed = 0
    last = e.timeStamp
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!holding) return
    speed = (e.clientX - px) * 0.012
    target += speed
    tilt = T.MathUtils.clamp(tilt + (e.clientY - py) * 0.005, -0.32, 0.98)
    px = e.clientX
    py = e.clientY
    last = e.timeStamp
    start()
  }
  canvas.onlostpointercapture = (e) => {
    holding = false
    if (e.timeStamp - last < 80) target += T.MathUtils.clamp(speed * 3, -0.65, 0.65)
    start()
  }
  canvas.onkeydown = (e) => {
    if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      target += e.key === 'ArrowLeft' ? -0.3 : 0.3
      start()
    }
  }
  window.real = {
    custom(i, color, m, text) {
      if ($('mini')) {
        custom = true
        $('mini').replaceWith(canvas)
        canvas.className = 'small'
        target = 0
        tilt = capTo = 0
        zoomTo = 1
      }
      update(i, color, m, text)
      resize()
    },
    rotate() {
      target += TAU
      start()
    },
    open() {
      capTo = 1 - capTo
      zoomTo = 1
      tilt = 0
      start()
    },
    zoom() {
      zoomTo = zoomTo === 1 ? 1.29 : 1
      capTo = 0
      start()
    },
    reset() {
      target = -0.32 + TAU * Math.round(yaw / TAU)
      tilt = capTo = 0
      zoomTo = 1
      start()
    },
  }
  canvas.addEventListener('webglcontextlost', () => {
    window.real = null
    if ($('engrave')) {
      const old = $('engrave').value
      window.custom()
      $('engrave').value = old
      $('engrave').oninput()
    }
  })
}
try {
  window.initFlacon?.(T)
} catch (e) {
  console.warn(e)
}
try {
  studio()
} catch (e) {
  console.warn(e)
}
