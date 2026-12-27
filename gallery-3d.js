// 3D Virtual Gallery - Three.js + GSAP Core
// Conforms to physical dimensions and responsive design with SPA routing integration.

let scene, camera, renderer, animationFrameId;
let artworks = [];
let hotspots = [];
let activePainting = null;
let lastHotspot = { x: 0, z: 0 };
let currentRotation = { yaw: 0, pitch: 0 };
let targetRotation = { yaw: 0, pitch: 0 };
let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };
let isTransitioning = false;

// Interaction helpers
let dragStart = { x: 0, y: 0 };
let isSl = false;
let targetFov = 60;

// Global settings
const EYE_LEVEL = 1.65; // Camera height in meters
const SCALE_MULTIPLIER = 1.0; // Set to 1.0 to render artworks at their actual physical sizes

// Shared static materials to eliminate 130+ duplicate WebGL shader instances & draw overhead
let SHARED_MAT_MAT = null;
let SHARED_LIP_MAT = null;
let SHARED_OUTER_MAT = null;
let SHARED_PLACEHOLDER_MAT = null;

function initSharedMaterials() {
  if (!SHARED_MAT_MAT) {
    SHARED_MAT_MAT = new THREE.MeshStandardMaterial({
      color: 0xf4f1ea, // Gallery linen cream
      roughness: 0.95,
      metalness: 0.02
    });
  }
  if (!SHARED_LIP_MAT) {
    SHARED_LIP_MAT = new THREE.MeshStandardMaterial({
      color: 0xcca462, // Brushed gold/bronze
      roughness: 0.35,
      metalness: 0.8
    });
  }
  if (!SHARED_OUTER_MAT) {
    SHARED_OUTER_MAT = new THREE.MeshStandardMaterial({
      color: 0x1f1e1d, // Matte charcoal black wood
      roughness: 0.75,
      metalness: 0.05
    });
  }
  if (!SHARED_PLACEHOLDER_MAT) {
    SHARED_PLACEHOLDER_MAT = new THREE.MeshStandardMaterial({
      color: 0xeeeeee,
      roughness: 0.9,
      metalness: 0.1
    });
  }
}

// Creates a multi-layer museum quality stepped frame with passe-partout matting and gold/bronze inner accent lip
function createPremiumFrame(w, h) {
  initSharedMaterials();
  const frameGroup = new THREE.Group();

  // Dimensions
  const matSize = 0.04; // 4 cm passe-partout matting
  const frameThickness = 0.035; // 3.5 cm outer frame width
  const frameDepth = 0.045; // 4.5 cm deep frame
  const matDepth = 0.015;

  // 1. Passe-partout Mat Board (Cream/Warm White matte linen)
  const matGeo = new THREE.BoxGeometry(w + matSize * 2, h + matSize * 2, matDepth);
  const matMesh = new THREE.Mesh(matGeo, SHARED_MAT_MAT);
  matMesh.position.z = -matDepth / 2 - 0.001; // Sits just behind the canvas
  matMesh.castShadow = true;
  matMesh.receiveShadow = true;
  frameGroup.add(matMesh);

  // 2. Gold/Brass Inner Lip (Molding liner) for classic premium highlight
  const lipThickness = 0.008; // 8 mm inner accent lip
  const lipDepth = 0.046; // Slices forward to catch light
  const lipGeo = new THREE.BoxGeometry(w + matSize * 2 + lipThickness, h + matSize * 2 + lipThickness, lipDepth);
  const lipMesh = new THREE.Mesh(lipGeo, SHARED_LIP_MAT);
  lipMesh.position.z = -lipDepth / 2 - 0.002;
  frameGroup.add(lipMesh);

  // 3. Stepped Outer Frame (Matte dark charcoal/black wood)
  const outerGeo = new THREE.BoxGeometry(w + matSize * 2 + frameThickness, h + matSize * 2 + frameThickness, frameDepth);
  const outerMesh = new THREE.Mesh(outerGeo, SHARED_OUTER_MAT);
  outerMesh.position.z = -frameDepth / 2 - 0.004;
  outerMesh.castShadow = true;
  frameGroup.add(outerMesh);

  return frameGroup;
}

// 44 Artworks Metadata conforming to physical dimensions (in cm)
const artworkData = [
  // --- NORTH WALL (Facing South) ---
  {
    title: "Vestigia — 'When perspective meets art'",
    titleSl: "Vestigia — »Ko se perspektiva sreča z umetnostjo«",
    year: "2025/2026",
    widthCm: 70.0,
    heightCm: 50.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/vestigia.jpg",
    wall: "North",
    offset: -11.0
  },
  {
    title: "Santa Maria Del Fiore, Florence",
    titleSl: "Santa Maria del Fiore, Firence",
    year: "2020",
    widthCm: 42.0,
    heightCm: 29.7,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/santa_maria_del_fiore.jpg",
    wall: "North",
    offset: -9.0
  },
  {
    title: "Mont Saint Michel, France",
    titleSl: "Mont Saint-Michel, Francija",
    year: "2020",
    widthCm: 42.0,
    heightCm: 29.7,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/mont_saint_michel.jpg",
    wall: "North",
    offset: -7.0
  },
  {
    title: "Medieval Tower",
    titleSl: "Srednjeveški stolp",
    year: "2024",
    widthCm: 29.7,
    heightCm: 42.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/medieval_tower.jpg",
    wall: "North",
    offset: -5.0
  },
  {
    title: "Living On The Edge In Golden Ratio",
    titleSl: "Življenje na robu v zlatem rezu",
    year: "2023",
    widthCm: 42.0,
    heightCm: 29.7,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/living_on_the_edge.jpg",
    wall: "North",
    offset: -3.0
  },
  {
    title: "Mountain Villages",
    titleSl: "Gorske vasi",
    year: "2024",
    widthCm: 29.7,
    heightCm: 18.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/mountain_villages.jpg",
    wall: "North",
    offset: -1.0
  },
  {
    title: "Steampunk Tower",
    titleSl: "Steampunk stolp",
    year: "2024",
    widthCm: 21.0,
    heightCm: 29.7,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/steampunk_tower.jpg",
    wall: "North",
    offset: 1.0
  },
  {
    title: "Cascading Cliffs",
    titleSl: "Kaskadne pečine",
    year: "2026",
    widthCm: 20.1,
    heightCm: 15.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Cascading_Cliffs.jpg",
    wall: "North",
    offset: 3.0
  },
  {
    title: "Island Kingdom",
    titleSl: "Otoško kraljestvo",
    year: "2026",
    widthCm: 20.1,
    heightCm: 15.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Island_Kingdom.jpg",
    wall: "North",
    offset: 5.0
  },
  {
    title: "Ljubljana Postcard",
    titleSl: "Razglednica Ljubljane",
    year: "2026",
    widthCm: 16.0,
    heightCm: 11.3,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Ljubljana_Postcard.jpg",
    wall: "North",
    offset: 7.0
  },
  {
    title: "Murcia Cathedral",
    titleSl: "Katedrala v Murcii",
    year: "2026",
    widthCm: 12.8,
    heightCm: 10.4,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Murcia_Cathedral.jpg",
    wall: "North",
    offset: 9.0
  },
  {
    title: "Moorish Palace",
    titleSl: "Mavrska palača",
    year: "2026",
    widthCm: 15.2,
    heightCm: 10.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Moorish_Palace.jpg",
    wall: "North",
    offset: 11.0
  },

  // --- SOUTH WALL (Facing North) ---
  {
    title: "Carst Village",
    titleSl: "Kraška vas",
    year: "2021",
    widthCm: 21.0,
    heightCm: 14.8,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/carst_village.jpg",
    wall: "South",
    offset: -11.0
  },
  {
    title: "Inspired by the French Alps",
    titleSl: "Navdihnjeno po Francoskih Alpah",
    year: "2022",
    widthCm: 21.0,
    heightCm: 12.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/french_village.jpg",
    wall: "South",
    offset: -9.0
  },
  {
    title: "Mountain Palaces",
    titleSl: "Gorske palače",
    year: "2021",
    widthCm: 21.0,
    heightCm: 14.8,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/mountain_palaces.jpg",
    wall: "South",
    offset: -7.0
  },
  {
    title: "Rocky Citadel",
    titleSl: "Skalna citadela",
    year: "2025",
    widthCm: 15.0,
    heightCm: 7.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/rocky_citadel.jpg",
    wall: "South",
    offset: -5.0
  },
  {
    title: "Cliff Village",
    titleSl: "Vasica na pečini",
    year: "2025",
    widthCm: 15.0,
    heightCm: 10.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/cliff_village.jpg",
    wall: "South",
    offset: -3.0
  },
  {
    title: "Cliff Village Continuation",
    titleSl: "Nadaljevanje vasi na pečini",
    year: "2025",
    widthCm: 15.0,
    heightCm: 10.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/cliff_village_continuation.jpg",
    wall: "South",
    offset: -1.0
  },
  {
    title: "Hill Citadel",
    titleSl: "Hribovska citadela",
    year: "2026",
    widthCm: 15.0,
    heightCm: 10.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Hill_Citadel.jpg",
    wall: "South",
    offset: 1.0
  },
  {
    title: "Japanese Cliff Settlement",
    titleSl: "Japonska naselbina na pečini",
    year: "2026",
    widthCm: 15.0,
    heightCm: 10.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Japanese Cliff Settlement.jpg",
    wall: "South",
    offset: 3.0
  },
  {
    title: "Medieval Machine",
    titleSl: "Srednjeveški stroj",
    year: "2026",
    widthCm: 15.0,
    heightCm: 10.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Medieval_Machine.jpg",
    wall: "South",
    offset: 5.0
  },
  {
    title: "Abandoned Village",
    titleSl: "Zapuščena vas",
    year: "2026",
    widthCm: 11.5,
    heightCm: 6.1,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Abandoned_Village.jpg",
    wall: "South",
    offset: 7.0
  },
  {
    title: "Fishing Island",
    titleSl: "Ribiški otok",
    year: "2026",
    widthCm: 11.5,
    heightCm: 6.1,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Fishing_Island.jpg",
    wall: "South",
    offset: 9.0
  },
  {
    title: "Greek Inspired Village",
    titleSl: "Grško navdihnjena vas",
    year: "2026",
    widthCm: 11.5,
    heightCm: 6.1,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Greek_Inspired_Village.jpg",
    wall: "South",
    offset: 11.0
  },

  // --- EAST WALL (Facing West) ---
  {
    title: "Medieval House I",
    titleSl: "Srednjeveška hiša I",
    year: "2024",
    widthCm: 8.0,
    heightCm: 11.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/medieval_house.jpg",
    wall: "East",
    offset: -5.4
  },
  {
    title: "Medieval House II",
    titleSl: "Srednjeveška hiša II",
    year: "2024",
    widthCm: 9.0,
    heightCm: 13.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/medieval_cottage.jpg",
    wall: "East",
    offset: -4.2
  },
  {
    title: "Cliff Towers",
    titleSl: "Stolpi na pečini",
    year: "2024",
    widthCm: 9.0,
    heightCm: 13.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/cliff_towers.jpg",
    wall: "East",
    offset: -3.0
  },
  {
    title: "Bled Island",
    titleSl: "Blejski otok",
    year: "2025",
    widthCm: 12.0,
    heightCm: 7.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/bled_island.jpg",
    wall: "East",
    offset: -1.8
  },
  {
    title: "Pillaring Build",
    titleSl: "Stavba na stebrih",
    year: "2024",
    widthCm: 9.0,
    heightCm: 13.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/pillaring_build.jpg",
    wall: "East",
    offset: -0.6
  },
  {
    title: "Peaceful Hamlet Continuation I",
    titleSl: "Mirni zaselek — nadaljevanje I",
    year: "2026",
    widthCm: 9.8,
    heightCm: 6.7,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Peaceful_Hamlet_1-Continuation.jpg",
    wall: "East",
    offset: 0.6
  },
  {
    title: "Peaceful Hamlet Continuation II",
    titleSl: "Mirni zaselek — nadaljevanje II",
    year: "2026",
    widthCm: 9.8,
    heightCm: 6.7,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Peaceful_Hamlet_2-Continuation.jpg",
    wall: "East",
    offset: 1.8
  },
  {
    title: "Peaceful Hamlet Continuation III",
    titleSl: "Mirni zaselek — nadaljevanje III",
    year: "2026",
    widthCm: 9.8,
    heightCm: 6.7,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Peaceful_Hamlet_3-Continuation.jpg",
    wall: "East",
    offset: 3.0
  },
  {
    title: "Peaceful Hamlet Continuation IV",
    titleSl: "Mirni zaselek — nadaljevanje IV",
    year: "2026",
    widthCm: 9.8,
    heightCm: 6.7,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Peaceful_Hamlet_4-Continuation.jpg",
    wall: "East",
    offset: 4.2
  },
  {
    title: "Galata Tower",
    titleSl: "Stolp Galata",
    year: "2026",
    widthCm: 6.1,
    heightCm: 11.5,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Galata_Tower.jpg",
    wall: "East",
    offset: 5.4
  },

  // --- WEST WALL (Facing East) ---
  {
    title: "Gothic Ornate Window",
    titleSl: "Gotsko okrašeno okno",
    year: "2026",
    widthCm: 6.6,
    heightCm: 11.2,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Medieval_Ornate_Window.jpg",
    wall: "West",
    offset: -5.4
  },
  {
    title: "Temple",
    titleSl: "Tempelj",
    year: "2019",
    widthCm: 6.0,
    heightCm: 8.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/temple.jpg",
    wall: "West",
    offset: -4.2
  },
  {
    title: "Towers",
    titleSl: "Stolpi",
    year: "2026",
    widthCm: 8.0,
    heightCm: 10.0,
    medium: "Black ink on paper",
    mediumSl: "Črn tuš na papirju",
    image: "brand_assets/portfolio/towers.jpg",
    wall: "West",
    offset: -3.0
  },
  {
    title: "Peaceful Village",
    titleSl: "Mirna vas",
    year: "2024",
    widthCm: 29.7,
    heightCm: 21.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/peaceful_village.jpg",
    wall: "West",
    offset: -1.8
  },
  {
    title: "Small Mountain Village",
    titleSl: "Majhna gorska vas",
    year: "2024",
    widthCm: 9.0,
    heightCm: 13.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/small_mountain_village.jpg",
    wall: "West",
    offset: -0.6
  },
  {
    title: "Stacked Towers On The Cliffs",
    titleSl: "Zloženi stolpi na pečinah",
    year: "2024",
    widthCm: 9.0,
    heightCm: 9.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/on_the_cliffs.jpg",
    wall: "West",
    offset: 0.6
  },
  {
    title: "Kaleidoscope Of Art",
    titleSl: "Kalejdoskop umetnosti",
    year: "2026",
    widthCm: 10.0,
    heightCm: 10.0,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Kaleidoscope_Of_Art.jpg",
    wall: "West",
    offset: 1.8
  },
  {
    title: "Town Ruins Continuation I",
    titleSl: "Mestne ruševine — nadaljevanje I",
    year: "2026",
    widthCm: 11.9,
    heightCm: 8.9,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Town_Ruins_1-Continuation.jpg",
    wall: "West",
    offset: 3.0
  },
  {
    title: "Town Ruins Continuation II",
    titleSl: "Mestne ruševine — nadaljevanje II",
    year: "2026",
    widthCm: 11.9,
    heightCm: 8.9,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Town_Ruins_2-Continuation.jpg",
    wall: "West",
    offset: 4.2
  },
  {
    title: "Town Ruins Continuation III",
    titleSl: "Mestne ruševine — nadaljevanje III",
    year: "2026",
    widthCm: 11.9,
    heightCm: 8.9,
    medium: "Graphite on paper",
    mediumSl: "Grafit na papirju",
    image: "brand_assets/portfolio/Town_Ruins_3-Continuation.jpg",
    wall: "West",
    offset: 5.4
  }
];

// Standing nodes layout (Google Maps style nodes)
const hotspotPositions = [
  { x: 0, z: 0 },
  { x: -7, z: -3.5 },
  { x: 0, z: -3.5 },
  { x: 7, z: -3.5 },
  { x: -7, z: 3.5 },
  { x: 0, z: 3.5 },
  { x: 7, z: 3.5 },
  { x: -10, z: 0 },
  { x: 10, z: 0 }
];

function init3DGallery() {
  const container = document.getElementById('gallery-container');
  const canvas = document.getElementById('gallery-canvas');
  if (!container || !canvas) return;

  isSl = document.documentElement.lang === 'sl';
  targetFov = 60;

  // 1. Setup Scene & Renderer
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe8e6e3);
  scene.fog = new THREE.FogExp2(0xe8e6e3, 0.015);

  // 2. Setup Camera
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.05, 100);
  camera.position.set(0, EYE_LEVEL, 0);

  // Set starting rotation
  currentRotation = { yaw: Math.PI, pitch: 0 };
  targetRotation = { yaw: Math.PI, pitch: 0 };
  updateCameraDirection();

  // 3. Setup WebGLRenderer
  renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;

  // 4. Lights
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
  scene.add(ambientLight);

  // Soft directional lights pointing to walls
  const lightN = new THREE.DirectionalLight(0xfffdf0, 0.4);
  lightN.position.set(0, 4, -5);
  scene.add(lightN);

  const lightS = new THREE.DirectionalLight(0xfffdf0, 0.4);
  lightS.position.set(0, 4, 5);
  scene.add(lightS);

  const lightE = new THREE.DirectionalLight(0xfffdf0, 0.4);
  lightE.position.set(5, 4, 0);
  scene.add(lightE);

  const lightW = new THREE.DirectionalLight(0xfffdf0, 0.4);
  lightW.position.set(-5, 4, 0);
  scene.add(lightW);

  // 5. Room Geometry (28m x 14m, 4.5m tall)
  const roomW = 28;
  const roomD = 14;
  const roomH = 4.5;

  // Floor
  const floorGeo = new THREE.PlaneGeometry(roomW, roomD);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xe0dbd5,
    roughness: 0.4,
    metalness: 0.05
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Baseboard trim height
  const trimH = 0.12;

  // Create Walls
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xf5f3f0,
    roughness: 0.95
  });

  const baseboardMat = new THREE.MeshStandardMaterial({
    color: 0xdedad6,
    roughness: 0.5
  });

  // North Wall (z = -6)
  const wallNGeo = new THREE.PlaneGeometry(roomW, roomH);
  const wallN = new THREE.Mesh(wallNGeo, wallMat);
  wallN.position.set(0, roomH / 2, -roomD / 2);
  scene.add(wallN);

  // Baseboard N
  const trimN = new THREE.Mesh(new THREE.BoxGeometry(roomW, trimH, 0.02), baseboardMat);
  trimN.position.set(0, trimH / 2, -roomD / 2 + 0.01);
  scene.add(trimN);

  // South Wall (z = 6, facing inside)
  const wallSGeo = new THREE.PlaneGeometry(roomW, roomH);
  const wallS = new THREE.Mesh(wallSGeo, wallMat);
  wallS.position.set(0, roomH / 2, roomD / 2);
  wallS.rotation.y = Math.PI;
  scene.add(wallS);

  // Baseboard S
  const trimS = new THREE.Mesh(new THREE.BoxGeometry(roomW, trimH, 0.02), baseboardMat);
  trimS.position.set(0, trimH / 2, roomD / 2 - 0.01);
  scene.add(trimS);

  // East Wall (x = 12, facing inside)
  const wallEGeo = new THREE.PlaneGeometry(roomD, roomH);
  const wallE = new THREE.Mesh(wallEGeo, wallMat);
  wallE.position.set(roomW / 2, roomH / 2, 0);
  wallE.rotation.y = -Math.PI / 2;
  scene.add(wallE);

  // Baseboard E
  const trimE = new THREE.Mesh(new THREE.BoxGeometry(roomD, trimH, 0.02), baseboardMat);
  trimE.position.set(roomW / 2 - 0.01, trimH / 2, 0);
  trimE.rotation.y = -Math.PI / 2;
  scene.add(trimE);

  // West Wall (x = -12, facing inside)
  const wallWGeo = new THREE.PlaneGeometry(roomD, roomH);
  const wallW = new THREE.Mesh(wallWGeo, wallMat);
  wallW.position.set(-roomW / 2, roomH / 2, 0);
  wallW.rotation.y = Math.PI / 2;
  scene.add(wallW);

  // Baseboard W
  const trimW = new THREE.Mesh(new THREE.BoxGeometry(roomD, trimH, 0.02), baseboardMat);
  trimW.position.set(-roomW / 2 + 0.01, trimH / 2, 0);
  trimW.rotation.y = Math.PI / 2;
  scene.add(trimW);

  // Ceiling
  const ceilGeo = new THREE.PlaneGeometry(roomW, roomD);
  const ceilMat = new THREE.MeshBasicMaterial({ color: 0xfdfdfd });
  const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  scene.add(ceiling);

  // 6. Load Artworks
  const textureLoader = new THREE.TextureLoader();
  const preloader = document.getElementById('gallery-preloader');
  const loadedCount = { val: 0 };

  // Set up a quick timer to hide preloader after 250ms anyway to ensure instant load feel
  let preloaderHidden = false;
  const hidePreloader = () => {
    if (preloaderHidden) return;
    preloaderHidden = true;
    if (preloader) {
      gsap.to(preloader, {
        opacity: 0,
        duration: 0.5,
        onComplete: () => {
          preloader.style.display = 'none';
        }
      });
    }
  };
  const preloaderTimeout = setTimeout(hidePreloader, 250);

  artworkData.forEach((art, idx) => {
    // Physical proportions engine (convert cm size to meters, scale globally)
    const w = (art.widthCm / 100) * SCALE_MULTIPLIER;
    const h = (art.heightCm / 100) * SCALE_MULTIPLIER;

    // Use placeholder material initially (nice canvas linen texture color)
    const placeholderMat = new THREE.MeshStandardMaterial({
      color: 0xeeeeee,
      roughness: 0.9,
      metalness: 0.1
    });

    const artGeo = new THREE.PlaneGeometry(w, h);
    const mesh = new THREE.Mesh(artGeo, placeholderMat);
    mesh.castShadow = true;
    mesh.frustumCulled = true;

    // Create and attach premium frame group (passe-partout + gold lip + charcoal outer frame)
    const frameDepth = 0.045;
    let frameGroup = createPremiumFrame(w, h);
    mesh.add(frameGroup);

    // Position & Rotate based on Wall placement
    const eyeLevelY = EYE_LEVEL;

    if (art.wall === "North") {
      mesh.position.set(art.offset, eyeLevelY, -roomD / 2 + 0.02 + frameDepth);
      mesh.rotation.y = 0;
    } else if (art.wall === "South") {
      mesh.position.set(art.offset, eyeLevelY, roomD / 2 - 0.02 - frameDepth);
      mesh.rotation.y = Math.PI;
    } else if (art.wall === "East") {
      mesh.position.set(roomW / 2 - 0.02 - frameDepth, eyeLevelY, art.offset);
      mesh.rotation.y = -Math.PI / 2;
    } else if (art.wall === "West") {
      mesh.position.set(-roomW / 2 + 0.02 + frameDepth, eyeLevelY, art.offset);
      mesh.rotation.y = Math.PI / 2;
    }

    const aspect = window.innerWidth / window.innerHeight;
    const frameW = w + 0.115;
    const frameH = h + 0.115;
    mesh.userData = {
      title: isSl ? art.titleSl : art.title,
      year: art.year,
      medium: isSl ? art.mediumSl : art.medium,
      dimensions: `${art.widthCm} × ${art.heightCm} cm`,
      image: art.image,
      width: w,
      height: h,
      wall: art.wall,
      offsetDistance: Math.max(Math.max(frameH, frameW / aspect), 0.32)
    };

    scene.add(mesh);
    artworks.push(mesh);

    // Now, load the texture asynchronously (use pre-loaded base64 textures to bypass local file CORS constraints if available)
    const textureSource = (window.ARTWORK_TEXTURES && window.ARTWORK_TEXTURES[art.image]) || art.image;
    textureLoader.load(
      textureSource,
      (texture) => {
        texture.encoding = THREE.sRGBEncoding;

        // Auto aspect ratio correction to prevent stretching
        let finalW = w;
        let finalH = h;
        const imgRatio = texture.image.width / texture.image.height;
        const targetRatio = w / h;

        if (Math.abs(imgRatio - targetRatio) > 0.01) {
          // Adjust physical dimensions to match actual image aspect ratio
          if (w > h) {
            finalH = finalW / imgRatio;
          } else {
            finalW = finalH * imgRatio;
          }
          // Update geometry if aspect ratio is corrected
          mesh.geometry.dispose();
          mesh.geometry = new THREE.PlaneGeometry(finalW, finalH);
          
          // Re-create premium frame to match corrected aspect ratio
          mesh.remove(frameGroup);
          frameGroup.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
          });
          frameGroup = createPremiumFrame(finalW, finalH);
          mesh.add(frameGroup);
          
          // Update offsetDistance and size in userData
          mesh.userData.width = finalW;
          mesh.userData.height = finalH;
          const finalAspect = window.innerWidth / window.innerHeight;
          const finalFrameW = finalW + 0.115;
          const finalFrameH = finalH + 0.115;
          mesh.userData.offsetDistance = Math.max(Math.max(finalFrameH, finalFrameW / finalAspect), 0.32);
        }

        const artMat = new THREE.MeshStandardMaterial({
          map: texture,
          roughness: 0.8,
          metalness: 0.02,
          bumpScale: 0.005,
          transparent: true,
          opacity: 0
        });

        mesh.material.dispose();
        mesh.material = artMat;

        // Smooth fade-in of the painting texture
        gsap.to(artMat, {
          opacity: 1,
          duration: 0.4,
          onComplete: () => {
            artMat.transparent = false;
          }
        });

        // Track loading progress
        loadedCount.val++;
        if (preloader && !preloaderHidden) {
          const progress = Math.round((loadedCount.val / artworkData.length) * 100);
          preloader.querySelector('.preloader-text').textContent = isSl 
            ? `Nalaganje del: ${progress}%`
            : `Loading Artworks: ${progress}%`;
        }

        if (loadedCount.val === artworkData.length) {
          clearTimeout(preloaderTimeout);
          hidePreloader();
        }
      },
      undefined,
      (err) => {
        console.error("Error loading texture:", art.image, err);
        // Incremement count to avoid freezing preloader on failures
        loadedCount.val++;
        if (loadedCount.val === artworkData.length) {
          clearTimeout(preloaderTimeout);
          hidePreloader();
        }
      }
    );
  });

  // 7. Floor Hotspots (Google Maps Standing Nodes)
  const hotspotGeo = new THREE.RingGeometry(0.3, 0.38, 32);
  hotspotGeo.rotateX(-Math.PI / 2); // Make flat on floor

  const hotspotMat = new THREE.MeshBasicMaterial({
    color: 0x1a1918,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide
  });

  // Add inner filled circle for hover raycasting
  const innerCircleGeo = new THREE.CircleGeometry(0.3, 32);
  innerCircleGeo.rotateX(-Math.PI / 2);
  const innerCircleMat = new THREE.MeshBasicMaterial({
    color: 0x1a1918,
    transparent: true,
    opacity: 0.0
  });

  hotspotPositions.forEach((pos) => {
    const ring = new THREE.Mesh(hotspotGeo, hotspotMat.clone());
    ring.position.set(pos.x, 0.01, pos.z); // Slightly above floor

    const hitArea = new THREE.Mesh(innerCircleGeo, innerCircleMat);
    ring.add(hitArea);

    ring.userData = { isHotspot: true, targetX: pos.x, targetZ: pos.z };
    scene.add(ring);
    hotspots.push(ring);
  });

  // 8. Event Listeners
  window.addEventListener('resize', onWindowResize);
  
  const targetElement = canvas;
  targetElement.addEventListener('mousedown', onMouseDown);
  targetElement.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);

  targetElement.addEventListener('touchstart', onTouchStart, { passive: true });
  targetElement.addEventListener('touchmove', onTouchMove, { passive: true });
  window.addEventListener('touchend', onTouchEnd);

  targetElement.addEventListener('click', onClick);
  targetElement.addEventListener('wheel', onWheel, { passive: false });

  document.getElementById('hud-close').addEventListener('click', closeHUD);
  document.getElementById('hud-return').addEventListener('click', closeHUD);
  document.getElementById('hud-zoom').addEventListener('click', openLightbox);

  // Setup initial loop
  animate();
}

function updateCameraDirection() {
  const dirX = Math.sin(currentRotation.yaw) * Math.cos(currentRotation.pitch);
  const dirY = Math.sin(currentRotation.pitch);
  const dirZ = Math.cos(currentRotation.yaw) * Math.cos(currentRotation.pitch);
  
  const target = new THREE.Vector3(
    camera.position.x + dirX,
    camera.position.y + dirY,
    camera.position.z + dirZ
  );
  camera.lookAt(target);
}

// ── RENDER LOOP ──────────────────────────────────────────
function animate() {
  animationFrameId = requestAnimationFrame(animate);

  // Smooth lerp rotation for look-around
  if (!isTransitioning) {
    currentRotation.yaw += (targetRotation.yaw - currentRotation.yaw) * 0.15;
    currentRotation.pitch += (targetRotation.pitch - currentRotation.pitch) * 0.15;
    updateCameraDirection();
  }

  // Animate floor hotspots (subtle pulse effect)
  const time = Date.now() * 0.003;
  hotspots.forEach(hs => {
    if (hs !== activePainting) {
      const pulseScale = 1.0 + Math.sin(time) * 0.08;
      hs.scale.set(pulseScale, 1.0, pulseScale);
    }
  });

  // Smooth lerp FOV
  if (camera && Math.abs(camera.fov - targetFov) > 0.01) {
    camera.fov += (targetFov - camera.fov) * 0.15;
    camera.updateProjectionMatrix();
  }

  renderer.render(scene, camera);
}

// ── RESIZE HANDLER ────────────────────────────────────────
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ── DRAG LOOK CONTROLS ─────────────────────────────────────
function onMouseDown(e) {
  if (isTransitioning) return;
  isDragging = true;
  dragStart = { x: e.clientX, y: e.clientY };
  previousMousePosition = { x: e.clientX, y: e.clientY };
  const canvas = document.getElementById('gallery-canvas');
  if (canvas) canvas.style.cursor = 'grabbing';
}

function onMouseMove(e) {
  const canvas = document.getElementById('gallery-canvas');
  if (!canvas) return;

  if (isTransitioning) {
    canvas.style.cursor = 'default';
    return;
  }

  if (isDragging) {
    const deltaX = e.clientX - previousMousePosition.x;
    const deltaY = e.clientY - previousMousePosition.y;

    // Horizontal look (yaw) & vertical look (pitch)
    targetRotation.yaw -= deltaX * 0.003;
    targetRotation.pitch += deltaY * 0.0025;

    // Clamp vertical look to prevent flipping upside down
    targetRotation.pitch = Math.max(-1.1, Math.min(1.1, targetRotation.pitch));

    previousMousePosition = { x: e.clientX, y: e.clientY };
    canvas.style.cursor = 'grabbing';
    return;
  }

  // Not dragging - update cursor based on hover context
  const mouse = new THREE.Vector2(
    (e.clientX / window.innerWidth) * 2 - 1,
    -(e.clientY / window.innerHeight) * 2 + 1
  );

  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(mouse, camera);

  if (activePainting) {
    // Inspect mode hover checks
    const intersectsActive = raycaster.intersectObjects([activePainting]);
    if (intersectsActive.length > 0) {
      canvas.style.cursor = 'zoom-in';
      return;
    }

    // Hovering other paintings to switch inspection
    const otherIntersects = raycaster.intersectObjects(artworks);
    if (otherIntersects.length > 0) {
      canvas.style.cursor = 'pointer';
      return;
    }

    canvas.style.cursor = 'default';
    return;
  }

  // Normal mode hover checks
  const hsIntersections = raycaster.intersectObjects(hotspots, true);
  if (hsIntersections.length > 0) {
    canvas.style.cursor = 'pointer';
    return;
  }

  const artIntersections = raycaster.intersectObjects(artworks);
  if (artIntersections.length > 0) {
    canvas.style.cursor = 'pointer';
    return;
  }

  // Default grab cursor to look around
  canvas.style.cursor = 'grab';
}

function onMouseUp() {
  isDragging = false;
  const canvas = document.getElementById('gallery-canvas');
  if (canvas) {
    canvas.style.cursor = 'grab';
  }
}

// Touch controls for mobile support
function onTouchStart(e) {
  if (isTransitioning || e.touches.length === 0) return;
  isDragging = true;
  dragStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}

function onTouchMove(e) {
  if (!isDragging || isTransitioning || e.touches.length === 0) return;

  const deltaX = e.touches[0].clientX - previousMousePosition.x;
  const deltaY = e.touches[0].clientY - previousMousePosition.y;

  targetRotation.yaw -= deltaX * 0.005;
  targetRotation.pitch += deltaY * 0.004;
  targetRotation.pitch = Math.max(-1.1, Math.min(1.1, targetRotation.pitch));

  previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}

function onTouchEnd() {
  isDragging = false;
}

// ── WHEEL ZOOM CONTROLS ───────────────────────────────────
function onWheel(e) {
  if (!activePainting || isTransitioning) return;
  e.preventDefault();

  // Scroll up is negative (zoom in), scroll down is positive (zoom out)
  const zoomSpeed = 0.03;
  targetFov += e.deltaY * zoomSpeed;

  // Clamp targetFov between 15 (zoomed in) and 60 (normal view)
  targetFov = Math.max(15, Math.min(60, targetFov));
}

// ── CLICK / INSPECTION (RAYCASTING) ──────────────────────
function onClick(e) {
  if (isTransitioning) return;

  // Prevent accidental clicks when dragging
  const dist = Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y);
  if (dist > 7) return;

  // Calculate mouse position in normalized device coordinates
  const mouse = new THREE.Vector2(
    (e.clientX / window.innerWidth) * 2 - 1,
    -(e.clientY / window.innerHeight) * 2 + 1
  );

  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(mouse, camera);

  // If we are currently inspecting a painting
  if (activePainting) {
    // Check if clicked the painting itself (could trigger zoom/lightbox, currently ignored to keep focus)
    const activeIntersections = raycaster.intersectObjects([activePainting]);
    if (activeIntersections.length > 0) {
      return;
    }

    // Check if clicked another painting (switch focus directly)
    const otherIntersects = raycaster.intersectObjects(artworks);
    if (otherIntersects.length > 0) {
      inspectPainting(otherIntersects[0].object);
      return;
    }

    // Clicked empty space (wall, floor) - return to gallery
    closeHUD();
    return;
  }

  // Check clicks on floor hotspots
  const hsIntersections = raycaster.intersectObjects(hotspots, true);
  if (hsIntersections.length > 0) {
    let hitHotspot = hsIntersections[0].object;
    if (!hitHotspot.userData.isHotspot && hitHotspot.parent && hitHotspot.parent.userData.isHotspot) {
      hitHotspot = hitHotspot.parent;
    }
    moveToHotspot(hitHotspot);
    return;
  }

  // Check clicks on paintings
  const artIntersections = raycaster.intersectObjects(artworks);
  if (artIntersections.length > 0) {
    inspectPainting(artIntersections[0].object);
  }
}

// Move camera smoothly to floor node
function moveToHotspot(hotspot) {
  isTransitioning = true;
  const targetX = hotspot.userData.targetX;
  const targetZ = hotspot.userData.targetZ;

  lastHotspot = { x: targetX, z: targetZ };

  // Subtle visual click feedback
  gsap.to(hotspot.material, { opacity: 0.9, duration: 0.15, yoyo: true, repeat: 1 });

  gsap.to(camera.position, {
    x: targetX,
    z: targetZ,
    y: EYE_LEVEL,
    duration: 1.4,
    ease: "power2.inOut",
    onComplete: () => {
      isTransitioning = false;
    }
  });
}

// Smooth glide camera directly in front of the artwork
function inspectPainting(painting) {
  isTransitioning = true;
  activePainting = painting;
  targetFov = 60; // Reset target FOV for the new painting

  const data = painting.userData;
  const targetDist = data.offsetDistance;

  // Calculate camera stand-off position in front of painting
  let targetCamX = painting.position.x;
  let targetCamZ = painting.position.z;
  let targetYaw = 0;

  if (data.wall === "North") {
    targetCamZ += targetDist;
    targetYaw = Math.PI; // Face South
  } else if (data.wall === "South") {
    targetCamZ -= targetDist;
    targetYaw = 0; // Face North
  } else if (data.wall === "East") {
    targetCamX -= targetDist;
    targetYaw = Math.PI / 2; // Face West
  } else if (data.wall === "West") {
    targetCamX += targetDist;
    targetYaw = -Math.PI / 2; // Face East
  }

  // Close any active HUDs first
  document.getElementById('artwork-hud').classList.remove('is-visible');

  // Fade out floor help and swap text
  const helpEl = document.getElementById('gallery-hud-help');
  if (helpEl) {
    gsap.to(helpEl, {
      opacity: 0,
      duration: 0.3,
      onComplete: () => {
        helpEl.textContent = isSl
          ? "Uporabi miškin kolešček za povečavo • Klikni zunaj za vrnitev"
          : "Use mouse scroll wheel to zoom • Click outside to return";
      }
    });
  }

  // Parallel tweens: move position and rotate to look exactly at painting
  const tl = gsap.timeline({
    onComplete: () => {
      isTransitioning = false;
      showHUD(data);
      if (helpEl) {
        gsap.to(helpEl, { opacity: 1, duration: 0.3 });
      }
    }
  });

  tl.to(camera.position, {
    x: targetCamX,
    z: targetCamZ,
    y: EYE_LEVEL,
    duration: 1.6,
    ease: "power2.inOut"
  }, 0);

  // Interpolate target yaw and pitch
  tl.to(targetRotation, {
    yaw: targetYaw,
    pitch: 0,
    duration: 1.6,
    ease: "power2.inOut"
  }, 0);

  // Sync actual look rotation variables
  tl.to(currentRotation, {
    yaw: targetYaw,
    pitch: 0,
    duration: 1.6,
    ease: "power2.inOut",
    onUpdate: () => updateCameraDirection()
  }, 0);
}

function showHUD(data) {
  const hud = document.getElementById('artwork-hud');
  const returnBtn = document.getElementById('hud-return');

  document.getElementById('hud-title').textContent = data.title;
  document.getElementById('hud-meta').innerHTML = `${data.medium}, ${data.year}`;
  document.getElementById('hud-dimensions').textContent = data.dimensions;

  hud.classList.add('is-visible');
  returnBtn.classList.add('is-visible');
}

function closeHUD() {
  if (isTransitioning) return;
  
  const hud = document.getElementById('artwork-hud');
  const returnBtn = document.getElementById('hud-return');

  hud.classList.remove('is-visible');
  returnBtn.classList.remove('is-visible');

  // Fade back floor help
  const helpEl = document.getElementById('gallery-hud-help');
  if (helpEl) {
    gsap.to(helpEl, {
      opacity: 0,
      duration: 0.3,
      onComplete: () => {
        helpEl.textContent = isSl
          ? "Vleci z miško za pogled okoli • Klikni kroge na tleh za premikanje • Klikni sliko za ogled"
          : "Drag mouse to look around • Click rings on floor to move • Click paintings to view";
        gsap.to(helpEl, { opacity: 1, duration: 0.3 });
      }
    });
  }

  if (activePainting) {
    isTransitioning = true;
    activePainting = null;
    targetFov = 60; // Reset FOV zoom when returning to gallery

    // Glide camera back to last floor hotspot position
    gsap.to(camera.position, {
      x: lastHotspot.x,
      z: lastHotspot.z,
      y: EYE_LEVEL,
      duration: 1.4,
      ease: "power2.inOut",
      onComplete: () => {
        isTransitioning = false;
        // Reset cursor to grab
        const canvas = document.getElementById('gallery-canvas');
        if (canvas) canvas.style.cursor = 'grab';
      }
    });
  }
}

// ── VIEWER LIGHTBOX (View Close-up) ────────────────────────
function openLightbox() {
  if (!activePainting) return;
  const data = activePainting.userData;

  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightboxImg');
  const lbTitle = document.getElementById('lightboxTitle');
  const lbMeta = document.getElementById('lightboxMeta');

  if (!lightbox || !lbImg || !lbTitle || !lbMeta) return;

  const isSl = document.documentElement.lang === 'sl';

  lbImg.src = data.image;
  lbImg.alt = data.title;
  lbTitle.textContent = data.title;
  lbMeta.innerHTML = `${data.medium}<br>${data.dimensions}, ${data.year}`;

  lightbox.classList.add('is-open');

  // Setup lightbox events dynamically
  const close = () => {
    lightbox.classList.remove('is-open');
  };
  
  const closeBtn = document.getElementById('lightboxClose');
  if (closeBtn) {
    closeBtn.addEventListener('click', close, { once: true });
  }
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) close();
  }, { once: true });
}

// ── DISPOSAL / MEMORY CLEANUP ─────────────────────────────
function destroy3DGallery() {
  console.log("Starting WebGL virtual gallery cleanup...");

  // Stop loop
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }

  // Remove listeners
  window.removeEventListener('resize', onWindowResize);
  
  const canvas = document.getElementById('gallery-canvas');
  if (canvas) {
    canvas.removeEventListener('mousedown', onMouseDown);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('click', onClick);
    canvas.removeEventListener('touchstart', onTouchStart);
    canvas.removeEventListener('touchmove', onTouchMove);
    canvas.removeEventListener('wheel', onWheel);
  }
  window.removeEventListener('mouseup', onMouseUp);
  window.removeEventListener('touchend', onTouchEnd);

  // Kill GSAP animations
  gsap.killTweensOf(camera.position);
  gsap.killTweensOf(targetRotation);
  gsap.killTweensOf(currentRotation);

  // Traverse and dispose of scene materials, textures, geometries
  if (scene) {
    scene.traverse((obj) => {
      if (obj.isMesh) {
        if (obj.geometry) {
          obj.geometry.dispose();
        }
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((mat) => disposeMaterial(mat));
          } else {
            disposeMaterial(obj.material);
          }
        }
      }
    });

    scene = null;
  }

  if (renderer) {
    renderer.dispose();
    renderer = null;
  }

  camera = null;
  artworks = [];
  hotspots = [];
  activePainting = null;
  isTransitioning = false;
  isDragging = false;

  console.log("3D Gallery successfully disposed.");
}

function disposeMaterial(mat) {
  if (mat.map) mat.map.dispose();
  if (mat.lightMap) mat.lightMap.dispose();
  if (mat.bumpMap) mat.bumpMap.dispose();
  if (mat.normalMap) mat.normalMap.dispose();
  if (mat.specularMap) mat.specularMap.dispose();
  if (mat.envMap) mat.envMap.dispose();
  mat.dispose();
}

// Expose functions globally for SPA Router
window.init3DGallery = init3DGallery;
window.destroy3DGallery = destroy3DGallery;

// Auto-run if page is loaded directly
document.addEventListener("DOMContentLoaded", () => {
  if (window.location.pathname.includes('gallery-3d.html') || window.location.pathname.includes('gallery-3d-sl.html')) {
    // Only auto-init if libraries are already available
    if (typeof THREE !== 'undefined' && typeof gsap !== 'undefined') {
      init3DGallery();
    }
  }
});
