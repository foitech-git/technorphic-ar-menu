import { useEffect, useMemo, useRef, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { trackARView } from '../lib/analytics.js'
import { db } from '../lib/firebase.js'

const MODE_WEBXR = 'MODE_WEBXR'
const MODE_QUICKLOOK = 'MODE_QUICKLOOK'
const MODE_VIEWER = 'MODE_VIEWER'

// USDZ NOTE FOR IPHONE QUICKLOOK:
// Apple QuickLook works best with .usdz files, not .glb.
// For Phase 1, model-viewer will attempt to use .glb directly
// via quick-look mode which works on most iOS 16+ devices.
// For better iPhone compatibility later:
// 1. Convert .glb to .usdz using Reality Composer (free, Mac)
//    or online converter at `https://products.aspose.app/3d/conversion/glb-to-usdz`
// 2. Upload .usdz to Cloudinary alongside the .glb
// 3. Add usdz_url field to Firestore dish document
// 4. In ARView MODE 2, use usdz_url for ar-src prop on model-viewer:
//    <model-viewer src={glb_url} ar ar-src={usdz_url} ...>

function getDishImage(dish) {
  return (
    dish?.photo_url ||
    dish?.photoUrl ||
    dish?.imageUrl ||
    dish?.image ||
    'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80'
  )
}

function formatPrice(price) {
  const value = String(price || '').trim()
  if (!value) return '₹--'
  return value.startsWith('₹') ? value : `₹${value}`
}

function titleize(value, fallback) {
  const text = String(value || '').trim()
  if (!text) return fallback

  return text
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function getSpiceBadgeClass(spiceValue) {
  const spice = String(spiceValue || '').toLowerCase()
  if (spice.includes('mild')) return 'bg-[#eef9f2] text-[#0c8b54]'
  if (spice.includes('hot') || spice.includes('spicy')) return 'bg-[#fff1ec] text-[#c65a1a]'
  return 'bg-[#fff2e6] text-[#cc7a00]'
}

function getDietDotClass(dietValue) {
  const diet = String(dietValue || '').toLowerCase()
  return diet.includes('veg') && !diet.includes('non') ? 'bg-[#0f9d58]' : 'bg-[#E24B4A]'
}

function disposeMaterial(material) {
  if (!material) return

  Object.values(material).forEach((value) => {
    if (value && typeof value === 'object' && typeof value.dispose === 'function') {
      value.dispose()
    }
  })

  if (typeof material.dispose === 'function') {
    material.dispose()
  }
}

function disposeObject3D(object) {
  if (!object) return

  object.traverse((child) => {
    if (child.geometry) {
      child.geometry.dispose()
    }

    if (Array.isArray(child.material)) {
      child.material.forEach(disposeMaterial)
    } else {
      disposeMaterial(child.material)
    }
  })
}

function BackButton({ onClick, className = 'bg-black/35 text-white' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur transition-transform active:scale-95 ${className}`}
    >
      <span className="text-[22px] leading-none">‹</span>
    </button>
  )
}

function DishInfoCard({ dish, compact = false, dark = false }) {
  const spiceText = titleize(dish?.spice || dish?.spiceLevel, 'Medium')
  const dietText = titleize(dish?.diet, 'Non-veg')

  return (
    <div className={`rounded-2xl ${dark ? 'bg-white/10 text-white backdrop-blur-md' : 'bg-white text-[#1c1b1b]'} ${compact ? 'p-4' : 'p-[14px]'}`}>
      <div className="flex items-start justify-between gap-3">
        <h2 className={`${compact ? 'text-[15px]' : 'text-[16px]'} font-bold leading-6`}>{dish?.name || 'Dish'}</h2>
        <span className={`${compact ? 'text-[15px]' : 'text-[16px]'} font-bold text-[#00694c]`}>{formatPrice(dish?.price)}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-3 py-1 text-[12px] font-semibold ${getSpiceBadgeClass(dish?.spice || dish?.spiceLevel)}`}>
          {spiceText}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${
            dark ? 'bg-white/10 text-white' : 'bg-[#f6f3f2] text-[#3d4943]'
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${getDietDotClass(dish?.diet)}`} />
          <span>{dietText}</span>
        </span>
      </div>
    </div>
  )
}

function LoadingView() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#05070d] text-white">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/20 border-t-white" />
      <p className="mt-5 text-[18px] font-semibold">Loading AR...</p>
    </main>
  )
}

function ARView() {
  const navigate = useNavigate()
  const location = useLocation()
  const { restaurantId, dishId } = useParams()

  const [dish, setDish] = useState(null)
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [showPlaceButton, setShowPlaceButton] = useState(false)
  const [surfaceDetected, setSurfaceDetected] = useState(false)
  const [modelPlaced, setModelPlaced] = useState(false)
  const [xrReady, setXrReady] = useState(false)
  const [xrStarting, setXrStarting] = useState(false)

  const canvasRef = useRef(null)
  const overlayRef = useRef(null)
  const modelViewerRef = useRef(null)
  const rendererRef = useRef(null)
  const sceneRef = useRef(null)
  const cameraRef = useRef(null)
  const controlsRef = useRef(null)
  const plateRef = useRef(null)
  const textureRef = useRef(null)
  const modelTemplateRef = useRef(null)
  const placedModelRef = useRef(null)
  const reticleRef = useRef(null)
  const xrSessionRef = useRef(null)
  const xrHitTestSourceRef = useRef(null)
  const xrReferenceSpaceRef = useRef(null)
  const animationFrameRef = useRef(null)
  const currentModeRef = useRef(null)
  const currentModelScaleRef = useRef(0.3)
  const autoRotateRef = useRef(true)
  const xrStartedRef = useRef(false)
  const modelPlacedRef = useRef(false)

  const hasGlb = Boolean(dish?.glb_url)
  const dishFromState = location.state?.dish || null
  const dishImage = useMemo(() => getDishImage(dish), [dish])
  const spiceText = useMemo(() => titleize(dish?.spice || dish?.spiceLevel, 'Medium'), [dish])
  const dietText = useMemo(() => titleize(dish?.diet, 'Non-veg'), [dish])

  useEffect(() => {
    currentModeRef.current = mode
  }, [mode])

  useEffect(() => {
    modelPlacedRef.current = modelPlaced
  }, [modelPlaced])

  useEffect(() => {
    if (!restaurantId || !dishId) {
      setLoading(false)
      setNotFound(true)
      return
    }

    let isMounted = true

    async function loadDish() {
      try {
        setLoading(true)
        setNotFound(false)
        const nextDish = dishFromState
          ? {
              ...dishFromState,
              id: dishFromState.id || dishId,
            }
          : null

        let resolvedDish = nextDish

        if (!resolvedDish) {
          const dishSnapshot = await getDoc(doc(db, 'restaurants', restaurantId, 'dishes', dishId))

          if (!isMounted) {
            return
          }

          if (!dishSnapshot.exists()) {
            setDish(null)
            setNotFound(true)
            setMode(null)
            return
          }

          resolvedDish = {
            id: dishSnapshot.id,
            ...dishSnapshot.data(),
          }
        }

        if (!isMounted) {
          return
        }

        setDish(resolvedDish)
        if (!location.state?.trackedARView) {
          trackARView(restaurantId, dishId, resolvedDish.name || '').catch(() => {})
        }

        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
        const supportsWebXR = (await navigator.xr?.isSessionSupported('immersive-ar').catch(() => false)) ?? false

        if (supportsWebXR && resolvedDish.glb_url) {
          setMode(MODE_WEBXR)
        } else if (isIOS && resolvedDish.glb_url) {
          setMode(MODE_QUICKLOOK)
        } else {
          setMode(MODE_VIEWER)
        }
      } catch {
        if (isMounted) {
          toast.error('Unable to load the AR view right now.')
          setNotFound(true)
          setMode(null)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadDish()

    return () => {
      isMounted = false
    }
  }, [dishFromState, dishId, location.state, restaurantId])

  useEffect(() => {
    autoRotateRef.current = true
  }, [])

  useEffect(() => {
    if (!canvasRef.current || !dish || mode !== MODE_VIEWER) {
      return undefined
    }

    let disposed = false
    const canvas = canvasRef.current
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    })
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100)

    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setClearColor(0x1a1a2e, 1)
    renderer.outputColorSpace = THREE.SRGBColorSpace

    sceneRef.current = scene
    cameraRef.current = camera
    rendererRef.current = renderer

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5)
    const pointLight = new THREE.PointLight(0xffffff, 1.1, 100)
    pointLight.position.set(0, 3, 3)
    const rimLight = new THREE.DirectionalLight(0x8fbaff, 0.35)
    rimLight.position.set(-3, 2, -2)
    scene.add(ambientLight, pointLight, rimLight)

    const plateGeometry = new THREE.CylinderGeometry(1, 1, 0.05, 64)
    const textureLoader = new THREE.TextureLoader()
    textureLoader.load(
      dishImage,
      (texture) => {
        if (disposed) {
          texture.dispose()
          return
        }

        textureRef.current = texture
        const plateMaterial = new THREE.MeshStandardMaterial({
          map: texture,
          roughness: 0.3,
          metalness: 0.1,
        })
        const plate = new THREE.Mesh(plateGeometry, plateMaterial)
        plate.rotation.x = 0.28
        scene.add(plate)
        plateRef.current = plate
      },
      undefined,
      () => {
        if (!disposed) {
          toast.error('Unable to load the dish photo preview.')
        }
      },
    )

    camera.position.set(0, 1.3, 3.1)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.enablePan = false
    controls.minDistance = 1.8
    controls.maxDistance = 4.8
    controls.minPolarAngle = Math.PI / 3.2
    controls.maxPolarAngle = Math.PI / 1.9
    controlsRef.current = controls

    const handleResize = () => {
      if (disposed) return
      renderer.setSize(window.innerWidth, window.innerHeight)
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
    }

    const renderViewer = () => {
      if (disposed) return

      animationFrameRef.current = window.requestAnimationFrame(renderViewer)

      if (plateRef.current) {
        plateRef.current.position.y = Math.sin(Date.now() * 0.001) * 0.08
        plateRef.current.rotation.y += 0.003
      }

      controls.update()
      renderer.render(scene, camera)
    }

    window.addEventListener('resize', handleResize)
    renderViewer()

    return () => {
      disposed = true
      window.removeEventListener('resize', handleResize)
      window.cancelAnimationFrame(animationFrameRef.current)
      controls.dispose()

      if (plateRef.current) {
        scene.remove(plateRef.current)
        disposeObject3D(plateRef.current)
        plateRef.current = null
      }

      textureRef.current?.dispose()
      textureRef.current = null
      plateGeometry.dispose()
      renderer.dispose()
      controlsRef.current = null
      sceneRef.current = null
      cameraRef.current = null
      rendererRef.current = null
    }
  }, [dish, dishImage, mode])

  useEffect(() => {
    if (!canvasRef.current || !dish || mode !== MODE_WEBXR || xrStartedRef.current) {
      return undefined
    }

    let cancelled = false
    xrStartedRef.current = true

    async function startWebXR() {
      if (!navigator.xr || !dish.glb_url) {
        setMode(MODE_VIEWER)
        return
      }

      setXrStarting(true)

      try {
        const canvas = canvasRef.current
        const gl = canvas?.getContext('webgl2', { xrCompatible: true })

        if (!canvas || !gl) {
          throw new Error('WebGL2 unavailable')
        }

        const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
        renderer.xr.enabled = true
        renderer.setPixelRatio(window.devicePixelRatio)
        renderer.setSize(window.innerWidth, window.innerHeight)
        renderer.outputColorSpace = THREE.SRGBColorSpace

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera()
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
        directionalLight.position.set(1, 2, 1)
        scene.add(ambientLight, directionalLight)

        const loader = new GLTFLoader()
        const gltf = await loader.loadAsync(dish.glb_url)
        const model = gltf.scene
        model.scale.set(0.3, 0.3, 0.3)

        if (cancelled) {
          disposeObject3D(model)
          renderer.dispose()
          return
        }

        modelTemplateRef.current = model
        currentModelScaleRef.current = 0.3

        const reticleGeometry = new THREE.RingGeometry(0.1, 0.12, 32).rotateX(-Math.PI / 2)
        const reticleMaterial = new THREE.MeshBasicMaterial({
          color: 0x00694c,
          side: THREE.DoubleSide,
        })
        const reticle = new THREE.Mesh(reticleGeometry, reticleMaterial)
        reticle.visible = false
        reticle.matrixAutoUpdate = false
        scene.add(reticle)

        const session = await navigator.xr.requestSession('immersive-ar', {
          requiredFeatures: ['hit-test'],
          optionalFeatures: ['dom-overlay'],
          domOverlay: { root: overlayRef.current },
        })

        if (cancelled) {
          session.end().catch(() => {})
          renderer.dispose()
          return
        }

        rendererRef.current = renderer
        sceneRef.current = scene
        cameraRef.current = camera
        reticleRef.current = reticle
        xrSessionRef.current = session

        await renderer.xr.setSession(session)
        const referenceSpace = await session.requestReferenceSpace('local')
        const viewerSpace = await session.requestReferenceSpace('viewer')
        const hitTestSource = await session.requestHitTestSource({ space: viewerSpace })

        xrReferenceSpaceRef.current = referenceSpace
        xrHitTestSourceRef.current = hitTestSource
        setXrReady(true)
        setXrStarting(false)

        const handleResize = () => {
          renderer.setSize(window.innerWidth, window.innerHeight)
        }

        window.addEventListener('resize', handleResize)

        const cleanupSession = () => {
          setXrReady(false)
          setShowPlaceButton(false)
          setSurfaceDetected(false)
          setModelPlaced(false)
          modelPlacedRef.current = false

          if (placedModelRef.current && sceneRef.current) {
            sceneRef.current.remove(placedModelRef.current)
            disposeObject3D(placedModelRef.current)
            placedModelRef.current = null
          }

          if (reticleRef.current) {
            reticleRef.current.visible = false
          }

          xrHitTestSourceRef.current?.cancel?.()
          xrHitTestSourceRef.current = null
          xrReferenceSpaceRef.current = null
          xrSessionRef.current = null
          window.removeEventListener('resize', handleResize)
          renderer.setAnimationLoop(null)
        }

        session.addEventListener(
          'end',
          () => {
            cleanupSession()
          },
          { once: true },
        )

        renderer.setAnimationLoop((timestamp, frame) => {
          if (!frame || !reticleRef.current || !xrHitTestSourceRef.current || !xrReferenceSpaceRef.current) {
            renderer.render(scene, camera)
            return
          }

          const hitTestResults = frame.getHitTestResults(xrHitTestSourceRef.current)

          if (hitTestResults.length > 0 && !modelPlacedRef.current) {
            const hit = hitTestResults[0]
            const pose = hit.getPose(xrReferenceSpaceRef.current)

            if (pose) {
              reticleRef.current.visible = true
              reticleRef.current.matrix.fromArray(pose.transform.matrix)
              setSurfaceDetected(true)
              setShowPlaceButton(true)
            }
          } else if (!modelPlacedRef.current) {
            reticleRef.current.visible = false
            setSurfaceDetected(false)
            setShowPlaceButton(false)
          } else {
            reticleRef.current.visible = false
          }

          if (placedModelRef.current) {
            placedModelRef.current.rotation.y += 0.005
          }

          renderer.render(scene, camera)
        })
      } catch (error) {
        console.error('AR startup failed:', error)
        if (!cancelled) {
          toast.error('Unable to start full AR on this device. Showing 3D viewer instead.')
          setMode(MODE_VIEWER)
          setXrStarting(false)
          setXrReady(false)
          xrStartedRef.current = false
        }
      }
    }

    startWebXR()

    return () => {
      cancelled = true
      setXrStarting(false)

      if (xrSessionRef.current) {
        xrSessionRef.current.end().catch(() => {})
      } else {
        rendererRef.current?.setAnimationLoop?.(null)
      }

      if (placedModelRef.current && sceneRef.current) {
        sceneRef.current.remove(placedModelRef.current)
        disposeObject3D(placedModelRef.current)
        placedModelRef.current = null
      }

      if (reticleRef.current && sceneRef.current) {
        sceneRef.current.remove(reticleRef.current)
        disposeObject3D(reticleRef.current)
        reticleRef.current = null
      }

      if (modelTemplateRef.current) {
        disposeObject3D(modelTemplateRef.current)
        modelTemplateRef.current = null
      }

      rendererRef.current?.dispose?.()
      rendererRef.current = null
      sceneRef.current = null
      cameraRef.current = null
      xrStartedRef.current = false
      setShowPlaceButton(false)
      setSurfaceDetected(false)
      setModelPlaced(false)
      setXrReady(false)
    }
  }, [dish, mode])

  const placeModel = () => {
    if (!reticleRef.current?.visible || !sceneRef.current) {
      return
    }

    if (!modelTemplateRef.current) {
      toast('3D model is still loading...')
      return
    }

    const position = new THREE.Vector3()
    const quaternion = new THREE.Quaternion()
    const scale = new THREE.Vector3()
    reticleRef.current.matrix.decompose(position, quaternion, scale)

    if (placedModelRef.current) {
      sceneRef.current.remove(placedModelRef.current)
      disposeObject3D(placedModelRef.current)
      placedModelRef.current = null
    }

    const placedModel = modelTemplateRef.current.clone(true)
    placedModel.position.copy(position)
    placedModel.quaternion.copy(quaternion)
    placedModel.scale.setScalar(currentModelScaleRef.current)
    sceneRef.current.add(placedModel)

    placedModelRef.current = placedModel
    setModelPlaced(true)
    setShowPlaceButton(false)
  }

  const removePlacedModel = () => {
    if (placedModelRef.current && sceneRef.current) {
      sceneRef.current.remove(placedModelRef.current)
      disposeObject3D(placedModelRef.current)
      placedModelRef.current = null
    }

    currentModelScaleRef.current = 0.3
    modelPlacedRef.current = false
    setModelPlaced(false)
    setShowPlaceButton(surfaceDetected)
  }

  const updatePlacedModelScale = (factor) => {
    if (!placedModelRef.current) {
      return
    }

    currentModelScaleRef.current = Math.min(Math.max(currentModelScaleRef.current * factor, 0.12), 1.8)
    placedModelRef.current.scale.setScalar(currentModelScaleRef.current)
  }

  const handleShare = async () => {
    const url = window.location.href

    try {
      if (navigator.share) {
        await navigator.share({
          title: dish?.name || 'AR View',
          text: `Check out ${dish?.name || 'this dish'} in AR`,
          url,
        })
        return
      }

      await navigator.clipboard.writeText(url)
      toast.success('Link copied!')
    } catch (error) {
      if (error?.name !== 'AbortError') {
        toast.error('Unable to share right now.')
      }
    }
  }

  const handleBack = async () => {
    if (xrSessionRef.current) {
      try {
        await xrSessionRef.current.end()
      } catch {
        // no-op
      }
    }

    navigate(-1)
  }

  const activateQuickLook = async () => {
    try {
      if (typeof modelViewerRef.current?.activateAR === 'function') {
        await modelViewerRef.current.activateAR()
        return
      }

      toast.error('Apple AR is not ready yet.')
    } catch {
      toast.error('Unable to open Apple AR right now.')
    }
  }

  if (loading || !mode) {
    return <LoadingView />
  }

  if (notFound || !dish) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#05070d] px-6 text-center text-white">
        <h1 className="text-[28px] font-bold">Dish not found</h1>
        <p className="mt-3 max-w-[320px] text-[15px] leading-6 text-white/70">We could not load this dish for AR preview.</p>
        <button
          type="button"
          onClick={handleBack}
          className="mt-6 inline-flex h-11 items-center justify-center rounded-[12px] bg-[#00694c] px-5 text-[15px] font-semibold text-white"
        >
          Go back
        </button>
      </main>
    )
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#05070d] text-white">
      <style>{`
        .scan-ellipse {
          animation: scan-pulse 2s ease-in-out infinite;
        }
        @keyframes scan-pulse {
          0%, 100% { transform: scale(0.96); opacity: 0.45; }
          50% { transform: scale(1.04); opacity: 0.85; }
        }
      `}</style>

      <div
        className={`absolute inset-0 ${
          mode === MODE_VIEWER ? 'bg-[radial-gradient(circle_at_top,#1a1a2e_0%,#131526_45%,#0d0d1a_100%)]' : 'bg-black'
        }`}
      />

      {mode === MODE_QUICKLOOK ? null : <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />}

      {mode === MODE_QUICKLOOK ? (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#1f2b53_0%,#111529_40%,#090b14_100%)]" />
      ) : null}

      <div ref={overlayRef} className="absolute inset-0 z-20">
        {mode === MODE_WEBXR ? (
          <>
            <div className="absolute left-4 top-10 z-30">
              <BackButton onClick={handleBack} />
            </div>

            {!modelPlaced ? (
              <>
                <div className="pointer-events-none absolute inset-x-0 top-[24%] flex flex-col items-center">
                  <div className="scan-ellipse h-[60px] w-[180px] rounded-[50%] border-2 border-dashed border-white/70 opacity-60" />
                  <p className="mt-4 text-center text-[16px] font-medium text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.75)]">
                    Point at your table
                  </p>
                </div>

                <div className="absolute bottom-4 left-4 right-4">
                  <div className="mx-auto max-w-[390px]">
                    <DishInfoCard dish={dish} />
                    <button
                      type="button"
                      onClick={placeModel}
                      disabled={!showPlaceButton || !xrReady || xrStarting}
                      className={`mt-3 flex h-12 w-full items-center justify-center rounded-2xl text-[15px] font-semibold transition ${
                        showPlaceButton && xrReady && !xrStarting
                          ? 'bg-[#00694c] text-white shadow-[0_10px_24px_rgba(0,105,76,0.28)]'
                          : 'bg-[#c9cfcb] text-[#5d6962]'
                      }`}
                    >
                      {xrStarting ? 'Opening camera...' : showPlaceButton ? 'Place on table' : 'Searching for surface...'}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="absolute left-4 top-10 z-30">
                  <BackButton onClick={handleBack} />
                </div>

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-4 pb-8 pt-14">
                  <div className="mx-auto max-w-[390px]">
                    <DishInfoCard dish={dish} compact dark />

                    <div className="mt-3 grid grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => updatePlacedModelScale(0.8)}
                        className="flex h-11 items-center justify-center rounded-xl bg-white/10 text-[13px] font-semibold text-white backdrop-blur"
                      >
                        Smaller
                      </button>
                      <button
                        type="button"
                        onClick={() => updatePlacedModelScale(1.2)}
                        className="flex h-11 items-center justify-center rounded-xl bg-white/10 text-[13px] font-semibold text-white backdrop-blur"
                      >
                        Bigger
                      </button>
                      <button
                        type="button"
                        onClick={handleShare}
                        className="flex h-11 items-center justify-center rounded-xl bg-white/10 text-[13px] font-semibold text-white backdrop-blur"
                      >
                        Share
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={removePlacedModel}
                      className="mt-4 w-full text-center text-[14px] font-medium text-white/85"
                    >
                      Remove & Replace
                    </button>
                  </div>
                </div>
              </>
            )}
          </>
        ) : null}
      </div>

      {mode === MODE_QUICKLOOK ? (
        <>
          <div className="absolute left-4 top-10 z-30">
            <BackButton onClick={handleBack} className="bg-white/20 text-white" />
          </div>

          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6">
            <img
              src={dishImage}
              alt={dish?.name || 'Dish'}
              className="h-[180px] w-[180px] rounded-full border-[3px] border-white object-cover shadow-[0_18px_50px_rgba(0,0,0,0.35)]"
            />
            <h1 className="mt-7 text-center text-[22px] font-bold text-white">{dish?.name || 'Dish'}</h1>
            <p className="mt-2 text-[18px] text-white/80">{formatPrice(dish?.price)}</p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className={`rounded-full px-3 py-1 text-[12px] font-semibold ${getSpiceBadgeClass(dish?.spice || dish?.spiceLevel)}`}>
                {spiceText}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold text-white">
                <span className={`h-2 w-2 rounded-full ${getDietDotClass(dish?.diet)}`} />
                <span>{dietText}</span>
              </span>
            </div>

            <button
              type="button"
              onClick={activateQuickLook}
              className="mt-8 flex h-[56px] w-full max-w-[360px] items-center justify-center rounded-2xl bg-white text-[17px] font-semibold text-[#00694c] shadow-[0_12px_30px_rgba(0,0,0,0.22)]"
            >
              View on Your Table
            </button>

            <p className="mt-2 text-center text-[13px] text-white/60">Apple AR uses Quick Look - point at a flat surface</p>
          </div>

          <model-viewer
            ref={modelViewerRef}
            src={dish.glb_url}
            ar
            ar-modes="quick-look"
            auto-rotate
            camera-controls
            style={{ display: 'none' }}
          />
        </>
      ) : null}

      {mode === MODE_VIEWER ? (
        <>
          <div className="absolute left-4 right-4 top-10 z-30 flex items-center justify-between">
            <BackButton onClick={handleBack} />
            <h1 className="max-w-[200px] truncate text-center text-[18px] font-semibold text-white">{dish?.name || 'AR View'}</h1>
            <div className="rounded-full bg-black/50 px-3 py-1 text-[12px] text-white backdrop-blur">3D model coming soon</div>
          </div>

          <div className="absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/92 via-black/75 to-transparent px-4 pb-8 pt-16">
            <div className="mx-auto max-w-[390px]">
              <DishInfoCard dish={dish} compact dark />
              <p className="mt-3 text-center text-[13px] text-white/50">Drag to rotate • Pinch to zoom</p>

              {!hasGlb ? (
                <button
                  type="button"
                  onClick={() => toast('AR model being generated - check back in a few minutes!')}
                  className="mt-4 flex h-12 w-full items-center justify-center rounded-2xl border border-white/70 bg-transparent text-[15px] font-semibold text-white"
                >
                  Upgrade for full AR
                </button>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
    </main>
  )
}

export default ARView
