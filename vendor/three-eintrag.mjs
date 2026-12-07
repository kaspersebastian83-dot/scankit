// Was ScanKit von three.js braucht. Wird mit tools/three-bauen.mjs zu vendor/three-0.187.0/scankit-three.js gebündelt.
export {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, BufferGeometry, BufferAttribute,
  Float32BufferAttribute, Box3, Vector2, Vector3, Plane, Raycaster, DoubleSide, HemisphereLight, DirectionalLight, Points, PointsMaterial, LoadingManager,
  SRGBColorSpace, CanvasTexture, LinearFilter, LinearMipmapLinearFilter, REVISION
} from 'three';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
export { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
