import React, { Suspense, useState, useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stage, useGLTF, Html } from '@react-three/drei';
import { useControls, folder } from 'leva';
import * as THREE from 'three';

// Default sample GLB (Khronos DamagedHelmet)
const DEFAULT_MODEL_URL = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/DamagedHelmet/glTF-Binary/DamagedHelmet.glb';

function ModelViewer({ url, config }) {
  const { scene } = useGLTF(url);
  const modelRef = useRef();

  // Apply material overrides dynamically across all meshes
  useEffect(() => {
    scene.traverse((child) => {
      if (child.isMesh && child.material) {
        if (config.overrideMaterial) {
          child.material.color = new THREE.Color(config.color);
          child.material.roughness = config.roughness;
          child.material.metalness = config.metalness;
        }
        child.material.wireframe = config.wireframe;
        child.material.needsUpdate = true;
      }
    });
  }, [scene, config]);

  // Handle continuous rotation
  useFrame((_, delta) => {
    if (config.autoRotate && modelRef.current) {
      modelRef.current.rotation.y += delta * config.rotateSpeed;
    }
  });

  return (
    <primitive ref={modelRef} object={scene} />
  );
}

function Loader() {
  return (
    <Html center>
      <div className="loader-container">
        <div className="spinner"></div>
        <p>Loading 3D asset...</p>
      </div>
    </Html>
  );
}

export default function App() {
  const [modelUrl, setModelUrl] = useState(DEFAULT_MODEL_URL);
  const [modelName, setModelName] = useState('Damaged Helmet (Default)');

  // Leva configurator controls
  const config = useControls({
    Transform: folder({
      autoRotate: { value: true, label: 'Auto Rotate' },
      rotateSpeed: { value: 0.5, min: 0.1, max: 3, step: 0.1, label: 'Speed' },
    }),
    Material: folder({
      overrideMaterial: { value: false, label: 'Custom Material' },
      color: { value: '#38bdf8', label: 'Color' },
      roughness: { value: 0.3, min: 0, max: 1, step: 0.05, label: 'Roughness' },
      metalness: { value: 0.8, min: 0, max: 1, step: 0.05, label: 'Metalness' },
      wireframe: { value: false, label: 'Wireframe' },
    }),
    Lighting: folder({
      environment: {
        value: 'city',
        options: ['city', 'sunset', 'dawn', 'night', 'warehouse', 'forest', 'studio', 'apartment'],
        label: 'Preset'
      },
      intensity: { value: 0.7, min: 0.1, max: 2, step: 0.1, label: 'Intensity' },
    })
  });

  // Handle file drop or selection
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file && (file.name.endsWith('.glb') || file.name.endsWith('.gltf'))) {
      const blobUrl = URL.createObjectURL(file);
      setModelUrl(blobUrl);
      setModelName(file.name);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith('.glb') || file.name.endsWith('.gltf'))) {
      const blobUrl = URL.createObjectURL(file);
      setModelUrl(blobUrl);
      setModelName(file.name);
    }
  };

  return (
    <main
      style={{ width: '100vw', height: '100vh', position: 'relative' }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      {/* Floating Info & Upload Overlay */}
      <div className="drop-zone">
        <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.25rem' }}>3D Product Configurator</h2>
        <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.75rem' }}>
          Viewing: <span style={{ color: '#38bdf8' }}>{modelName}</span>
        </p>
        <label style={{
          display: 'inline-block',
          width: '100%',
          textAlign: 'center',
          padding: '0.5rem',
          background: 'rgba(56, 189, 248, 0.15)',
          color: '#38bdf8',
          border: '1px dashed #38bdf8',
          borderRadius: '6px',
          cursor: 'pointer',
          fontSize: '0.75rem'
        }}>
          Upload / Drop .GLB File
          <input type="file" accept=".glb,.gltf" onChange={handleFileChange} style={{ display: 'none' }} />
        </label>
      </div>

      {/* 3D Canvas Scene */}
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 4], fov: 45 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Suspense fallback={<Loader />}>
          <Stage
            environment={config.environment}
            intensity={config.intensity}
            adjustCamera
            shadows={{ type: 'accumulative', opacity: 0.6 }}
          >
            <ModelViewer key={modelUrl} url={modelUrl} config={config} />
          </Stage>
        </Suspense>
        <OrbitControls makeDefault enableDamping minDistance={1} maxDistance={10} />
      </Canvas>
    </main>
  );
}