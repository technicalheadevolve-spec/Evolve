// Only the three.js classes ThreeScene uses. Importing them by name lets the bundler drop
// the rest of the library; `import("three")` would download all of it (~730 KB).
export {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  WebGLRenderer,
  WireframeGeometry,
} from "three";
