import type { BufferGeometry, Material, Mesh } from 'three'

/**
 * La escena del visor 3D: three.js con el GLB de la vista (con o sin Draco),
 * luz de estudio para que el metal se vea, cámara orbital y giro automático
 * hasta que el usuario lo toma. three.js se carga recién al abrir un 3D: no
 * entra en el bundle inicial (task, "4. Frontend").
 */

export interface ModelScene {
  /** "Restablecer vista": la cámara vuelve a la posición inicial y retoma el giro. */
  reset: () => void
  /** La vista actual como imagen PNG (`data:`), para imprimirla. */
  capture: () => string
  /** Frena y retoma el dibujo continuo (mientras se prepara una impresión no hace falta). */
  pause: () => void
  resume: () => void
  /** Libera la GPU, las geometrías, los materiales y el decodificador. */
  dispose: () => void
}

/** Fondo del visor (prototipo). */
const BACKGROUND = 0x0e1729
/** Dirección inicial de la cámara: un poco desde arriba y en diagonal, como el prototipo. */
const VIEW_DIRECTION = [1, 0.75, 1.2] as const
/** Una vuelta cada ~17 s, como el giro del prototipo. */
const AUTO_ROTATE_SPEED = 3.4

async function loadThree() {
  const [THREE, { GLTFLoader }, { DRACOLoader }, { OrbitControls }, { RoomEnvironment }] = await Promise.all([
    import('three'),
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/loaders/DRACOLoader.js'),
    import('three/addons/controls/OrbitControls.js'),
    import('three/addons/environments/RoomEnvironment.js'),
  ])
  return { THREE, GLTFLoader, DRACOLoader, OrbitControls, RoomEnvironment }
}

/**
 * Arma la escena en el canvas y carga el modelo. `isCancelled` corta la carga
 * si la ventana se cerró mientras tanto (y libera lo armado).
 */
export async function createModelScene(canvas: HTMLCanvasElement, url: string, isCancelled: () => boolean): Promise<ModelScene | null> {
  const { THREE, GLTFLoader, DRACOLoader, OrbitControls, RoomEnvironment } = await loadThree()
  if (isCancelled()) return null

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(BACKGROUND)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const environment = pmrem.fromScene(room, 0.04).texture
  scene.environment = environment
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 10000)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  // Sin `setDecoderPath`: DRACOLoader usa el decodificador que trae three y Vite lo
  // empaqueta solo (no se pide a un CDN).
  const draco = new DRACOLoader()
  const loader = new GLTFLoader().setDRACOLoader(draco)

  const resize = () => {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  const dispose = () => {
    observer.disconnect()
    renderer.setAnimationLoop(null)
    controls.dispose()
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      const mesh = object as Mesh<BufferGeometry, Material | Material[]>
      mesh.geometry.dispose()
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      materials.forEach((material) => {
        Object.values(material).forEach((value) => {
          if (value instanceof THREE.Texture) value.dispose()
        })
        material.dispose()
      })
    })
    environment.dispose()
    room.dispose()
    pmrem.dispose()
    draco.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }

  let gltf: Awaited<ReturnType<typeof loader.loadAsync>>
  try {
    gltf = await loader.loadAsync(url)
  } catch (error) {
    dispose()
    throw error
  }
  if (isCancelled()) {
    dispose()
    return null
  }

  // El modelo, centrado en el origen; la cámara, a una distancia en la que entra entero.
  const model = gltf.scene
  const box = new THREE.Box3().setFromObject(model)
  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  model.position.sub(center)
  scene.add(model)
  const radius = size.length() / 2
  const distance = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.1
  const initialPosition = new THREE.Vector3(...VIEW_DIRECTION).normalize().multiplyScalar(distance)
  camera.near = distance / 100
  camera.far = distance * 100
  camera.updateProjectionMatrix()
  controls.minDistance = radius * 0.5
  controls.maxDistance = distance * 4

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const reset = () => {
    camera.position.copy(initialPosition)
    controls.target.set(0, 0, 0)
    controls.autoRotate = !reducedMotion
    controls.update()
  }
  controls.autoRotateSpeed = AUTO_ROTATE_SPEED
  // Cuando el usuario toma el modelo, deja de girar solo.
  controls.addEventListener('start', () => {
    controls.autoRotate = false
  })
  reset()

  const loop = () => {
    controls.update()
    renderer.render(scene, camera)
  }
  renderer.setAnimationLoop(loop)

  return {
    reset,
    capture: () => {
      // Sin `preserveDrawingBuffer`: se dibuja y se lee en el mismo paso.
      renderer.render(scene, camera)
      return canvas.toDataURL('image/png')
    },
    pause: () => renderer.setAnimationLoop(null),
    resume: () => renderer.setAnimationLoop(loop),
    dispose,
  }
}
