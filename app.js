import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { GLTFExporter } from './vendor/GLTFExporter.js';
import { USDZExporter } from './vendor/USDZExporter.js';

const canvas = document.getElementById('model-canvas');
const stage = canvas.parentElement;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x201c17);
scene.fog = new THREE.Fog(0x201c17, 25, 60);

const camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
camera.position.set(21, 14, 22);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

function makeStudioEnvironment() {
  const envCanvas = document.createElement('canvas');
  envCanvas.width = 1024;
  envCanvas.height = 512;
  const ctx = envCanvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, '#e9dfcf');
  gradient.addColorStop(.32, '#675f58');
  gradient.addColorStop(.62, '#25211e');
  gradient.addColorStop(1, '#100f0e');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = 'rgba(255,250,238,.9)';
  ctx.fillRect(80, 70, 145, 300);
  ctx.fillRect(760, 50, 70, 330);
  ctx.fillStyle = 'rgba(158,188,220,.32)';
  ctx.fillRect(900, 90, 95, 240);
  const texture = new THREE.CanvasTexture(envCanvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(texture).texture;
  texture.dispose();
  pmrem.dispose();
}
makeStudioEnvironment();

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = .065;
controls.target.set(0, -.2, 0);
controls.minDistance = 13;
controls.maxDistance = 48;
controls.maxPolarAngle = Math.PI * .91;

scene.add(new THREE.HemisphereLight(0xfff6e8, 0x28211c, 2.8));
const key = new THREE.DirectionalLight(0xffead2, 4.2);
key.position.set(8, 16, 10);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -20;
key.shadow.camera.right = 20;
key.shadow.camera.top = 20;
key.shadow.camera.bottom = -20;
scene.add(key);
const rim = new THREE.DirectionalLight(0xb6ccff, 2.2);
rim.position.set(-12, 8, -10);
scene.add(rim);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(28, 96),
  new THREE.MeshStandardMaterial({ color: 0x28231d, roughness: .86, metalness: .02 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -6.05;
floor.receiveShadow = true;
scene.add(floor);

const product = new THREE.Group();
product.name = 'The Gather — modular desktop organizer';
product.rotation.y = -.12;
scene.add(product);

function makeLeatherGrain() {
  const size = 256;
  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = grainCanvas.height = size;
  const context = grainCanvas.getContext('2d');
  const image = context.createImageData(size, size);
  const data = image.data;
  let seed = 937;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const pore = Math.pow(random(), 4) * 82;
      const wave = Math.sin(x * .29 + Math.sin(y * .13) * 2.4) * 8;
      const value = Math.max(55, Math.min(210, 132 + wave - pore + random() * 18));
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = value;
      data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(grainCanvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(7, 7);
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

const leatherGrain = makeLeatherGrain();
const leatherMaterials = [];
const leather = new THREE.MeshPhysicalMaterial({ color: 0x681b27, roughness: .86, metalness: 0, clearcoat: .025, clearcoatRoughness: .95, bumpMap: leatherGrain, bumpScale: .085, roughnessMap: leatherGrain, sheen: .08, sheenRoughness: .95 });
const leatherEdge = new THREE.MeshStandardMaterial({ color: 0x3c0e17, roughness: .94, bumpMap: leatherGrain, bumpScale: .055 });
leatherMaterials.push(leather, leatherEdge);
const chrome = new THREE.MeshPhysicalMaterial({ color: 0xf5f7f8, roughness: .14, metalness: .92, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.45 });
const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2b2927, roughness: .28, metalness: .82 });
const inner = new THREE.MeshStandardMaterial({ color: 0x21171a, roughness: .92 });
const deviceMat = new THREE.MeshPhysicalMaterial({ color: 0x161718, roughness: .38, metalness: .55, clearcoat: .5 });
const screenMat = new THREE.MeshPhysicalMaterial({ color: 0x48515c, roughness: .12, metalness: .25, clearcoat: 1 });
const cableMaterial = new THREE.MeshStandardMaterial({ color: 0x191817, roughness: .78, metalness: .06, bumpMap: leatherGrain, bumpScale: .018 });
const cableHighlight = new THREE.MeshStandardMaterial({ color: 0xff7a55, roughness: .5, metalness: .02, emissive: 0x351006, emissiveIntensity: .7 });

function shadow(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function roundedBox(width, height, depth, radius, material) {
  const shape = new THREE.Shape();
  const x = -width / 2, y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSegments: 3, bevelSize: Math.min(radius * .35, depth * .45), bevelThickness: Math.min(depth * .35, radius * .3), curveSegments: 10 });
  geo.center();
  return shadow(new THREE.Mesh(geo, material));
}

function cylinderBetween(a, b, radius, material, radial = 20) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const delta = end.clone().sub(start);
  const mesh = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), radial), material));
  mesh.position.copy(start).add(end).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  return mesh;
}

function roundedFrameAt(x) {
  const group = new THREE.Group();
  group.name = 'Chrome end frame';
  const points = [
    [5.55, 2.5], [3.4, 2.62], [.2, 2.72], [-3.65, 2.72],
    [-4.65, 2.45], [-5.02, 1.65], [-5.06, 0], [-5.02, -1.65],
    [-4.65, -2.45], [-3.65, -2.72], [.2, -2.72], [3.4, -2.62], [5.55, -2.5],
  ].map(([y,z]) => new THREE.Vector3(x,y,z));
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const tube = shadow(new THREE.Mesh(new THREE.TubeGeometry(curve, 160, .2, 18, false), chrome));
  group.add(tube);
  return group;
}

const frame = new THREE.Group();
frame.name = 'Chrome frame';
frame.add(roundedFrameAt(-7.75), roundedFrameAt(7.75));
[
  [[-7.75, 5.5, 2.45], [7.75, 5.5, 2.45]],
  [[-7.75, 5.5, -2.45], [7.75, 5.5, -2.45]],
].forEach(([a,b]) => frame.add(cylinderBetween(a,b,.18,chrome)));
product.add(frame);

const basket = new THREE.Group();
basket.name = 'Suspended leather sling';

function createLeatherSling() {
  const halfWidth = 6.95;
  const acrossSegments = 14;
  const profile = [
    [4.98, 2.45], [3.85, 2.6], [1.6, 2.72], [-.9, 2.58],
    [-2.7, 2.22], [-3.85, 1.55], [-4.48, .72], [-4.72, 0],
    [-4.48, -.72], [-3.85, -1.55], [-2.7, -2.22], [-.9, -2.58],
    [1.6, -2.72], [3.85, -2.6], [4.98, -2.45],
  ];
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let ix = 0; ix <= acrossSegments; ix++) {
    const u = ix / acrossSegments;
    const x = THREE.MathUtils.lerp(-halfWidth, halfWidth, u);
    const centerSag = .18 * (1 - Math.pow((x / halfWidth), 2));
    profile.forEach(([y,z], ip) => {
      const bottomInfluence = Math.sin((ip / (profile.length - 1)) * Math.PI);
      positions.push(x, y - centerSag * bottomInfluence, z);
      uvs.push(u, ip / (profile.length - 1));
    });
  }
  const row = profile.length;
  for (let ix = 0; ix < acrossSegments; ix++) {
    for (let ip = 0; ip < row - 1; ip++) {
      const a = ix * row + ip, b = (ix + 1) * row + ip;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const slingMaterial = leather.clone();
  slingMaterial.side = THREE.DoubleSide;
  slingMaterial.roughness = .82;
  const mesh = shadow(new THREE.Mesh(geometry, slingMaterial));
  mesh.name = 'Soft continuous leather sling';
  basket.add(mesh);

  // Close the two short ends so the holder reads as one finished leather
  // vessel rather than an open hammock. Each cap follows the same curved
  // sling profile and meets the body beneath the full-width rail folds.
  [-halfWidth, halfWidth].forEach(x => {
    const centerY = profile.reduce((sum, point) => sum + point[0], 0) / profile.length;
    const centerZ = profile.reduce((sum, point) => sum + point[1], 0) / profile.length;
    const capPositions = [x, centerY, centerZ];
    profile.forEach(([y,z]) => capPositions.push(x,y,z));
    const capIndices = [];
    for (let i = 0; i < profile.length - 1; i++) capIndices.push(0,i+1,i+2);
    capIndices.push(0,profile.length,1);
    const capGeometry = new THREE.BufferGeometry();
    capGeometry.setAttribute('position',new THREE.Float32BufferAttribute(capPositions,3));
    capGeometry.setIndex(capIndices);
    capGeometry.computeVertexNormals();
    const capMaterial = leather.clone();
    capMaterial.side = THREE.DoubleSide;
    const cap = shadow(new THREE.Mesh(capGeometry,capMaterial));
    cap.name = x < 0 ? 'Closed left leather end' : 'Closed right leather end';
    basket.add(cap);
  });

  [-halfWidth, halfWidth].forEach(x => {
    const edgeCurve = new THREE.CatmullRomCurve3(profile.map(([y,z]) => new THREE.Vector3(x,y,z)), false, 'centripetal');
    basket.add(shadow(new THREE.Mesh(new THREE.TubeGeometry(edgeCurve, 100, .075, 8, false), leatherEdge)));
  });

  return halfWidth;
}
const slingHalfWidth = createLeatherSling();

function railWrap(z) {
  const width = slingHalfWidth * 2;
  const x = 0;
  const wrap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,width,28,1,false), leather));
  wrap.rotation.z = Math.PI / 2;
  wrap.position.set(x,5.5,z);
  wrap.name = z > 0 ? 'Full-width front rail fold' : 'Full-width rear rail fold';
  basket.add(wrap);
  const flap = roundedBox(width,.78,.16,.12,leather);
  flap.position.set(x,5.03,z + (z > 0 ? -.04 : .04));
  flap.name = 'Continuous leather rail flap';
  basket.add(flap);
  const seamLine = cylinderBetween([x-width/2+.16,4.72,z+(z>0?.1:-.1)],[x+width/2-.16,4.72,z+(z>0?.1:-.1)],.025,new THREE.MeshStandardMaterial({color:0xc36f77,roughness:.9}),6);
  basket.add(seamLine);
}
railWrap(2.45);
railWrap(-2.45);

const basketVisualMaterials = [];
basket.traverse(child => {
  if (!child.isMesh) return;
  child.material = child.material.clone();
  child.material.userData.baseOpacity = child.material.opacity;
  basketVisualMaterials.push(child.material);
});
product.add(basket);

function cableTube(points, radius = .065, material = cableMaterial) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)), false, 'centripetal');
  return shadow(new THREE.Mesh(new THREE.TubeGeometry(curve, 72, radius, 10, false), material));
}

const cordSystem = new THREE.Group();
cordSystem.name = 'Hidden cord-management system';

// A leather-covered raceway lives below the basket floor and hides the charging hub.
const raceway = roundedBox(11.8, .62, 1.1, .28, leather);
raceway.position.set(0, -4.84, -1.65);
cordSystem.add(raceway);
[-4.9, -1.65, 1.65, 4.9].forEach(x => {
  const snap = new THREE.Mesh(new THREE.SphereGeometry(.095, 14, 9), darkMetal);
  snap.scale.y = .35;
  snap.position.set(x, -4.48, -1.15);
  cordSystem.add(snap);
});

// Four rubber-lined pass-throughs keep every device cable inside the silhouette.
[-4.8, -1.6, 1.6, 4.8].forEach(x => {
  const grommet = new THREE.Mesh(new THREE.TorusGeometry(.25, .075, 10, 28), darkMetal);
  grommet.rotation.x = Math.PI / 2;
  grommet.position.set(x, -4.57, .48);
  cordSystem.add(grommet);
});

// Overlapping back flap: cords can enter from either end without exposing the hub.
const entryFlap = roundedBox(4.5, 1.05, .18, .2, leather);
entryFlap.position.set(0, -3.55, -3.02);
entryFlap.rotation.z = -.06;
cordSystem.add(entryFlap);
[-1.85, 1.85].forEach(x => {
  const magnet = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .05, 18), darkMetal);
  magnet.rotation.x = Math.PI / 2;
  magnet.position.set(x, -3.55, -3.14);
  cordSystem.add(magnet);
});

const routedCables = [
  [[-4.85, 1.15, -1.78], [-4.75, -2.1, -1.45], [-4.8, -4.18, .42], [-4.15, -4.72, -.95]],
  [[2.45, .55, -1.78], [2.5, -2.35, -1.4], [1.6, -4.18, .42], [1.2, -4.72, -.95]],
  [[0, 3.45, 1.78], [.2, .8, 1.35], [-1.6, -4.12, .42], [-1.15, -4.72, -.95]],
  [[3.3, -4.18, -.2], [3.2, -4.58, -.65], [2.6, -4.72, -1.1]],
  [[-4.2, -4.72, -1.1], [-6.15, -4.55, -1.55], [-6.55, -3.5, -2.7]],
];
routedCables.forEach((points, index) => {
  const cable = cableTube(points, index === 4 ? .085 : .06);
  cable.userData.isRoutedCable = true;
  cordSystem.add(cable);
});

// A removable buttoned sleeve carries the outgoing bundle up the back rail.
const verticalSleeve = roundedBox(.72, 5.1, .2, .2, leather);
verticalSleeve.position.set(-6.55, -1.4, -3.05);
cordSystem.add(verticalSleeve);
[-2.8, -.95, .9].forEach(y => {
  const button = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 9), darkMetal);
  button.scale.z = .4;
  button.position.set(-6.55, y, -3.18);
  cordSystem.add(button);
});
product.add(cordSystem);
cordSystem.visible = false;

const modules = new Map();
function registerModule(id, group, base, exploded) {
  group.name = id;
  group.position.set(...base);
  group.userData.base = new THREE.Vector3(...base);
  group.userData.exploded = new THREE.Vector3(...exploded);
  group.userData.home = new THREE.Vector3(...base);
  group.userData.explodedOffset = new THREE.Vector3(...exploded).sub(new THREE.Vector3(...base));
  group.userData.moduleId = id;
  modules.set(id, group);
  product.add(group);
}

function leatherPouch(width, height, depth) {
  const shape = new THREE.Shape();
  shape.moveTo(-width/2, height/2);
  shape.lineTo(width/2, height/2);
  shape.lineTo(width*.43, -height*.38);
  shape.quadraticCurveTo(width*.34,-height/2,0,-height/2);
  shape.quadraticCurveTo(-width*.34,-height/2,-width*.43,-height*.38);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:4,bevelSize:.09,bevelThickness:.06,curveSegments:16});
  geometry.center();
  return shadow(new THREE.Mesh(geometry,leather));
}

function hangingPocket(width, height, depth, insideDirection = 1) {
  const group = new THREE.Group();
  const body = leatherPouch(width,height,depth);
  body.position.set(0,-height/2-.62,insideDirection*.52);
  body.rotation.x = insideDirection * -.035;
  group.add(body);
  const opening = roundedBox(width*.86,.13,depth+.05,.06,inner);
  opening.position.set(0,-.7,insideDirection*.52);
  group.add(opening);
  [-width*.3,width*.3].forEach(x => {
    const loop = new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.78,24,1,true),leather);
    loop.rotation.z = Math.PI/2;
    loop.position.set(x,0,0);
    group.add(shadow(loop));
    const tab = roundedBox(.72,1.15,.15,.12,leather);
    tab.position.set(x,-.5,insideDirection*.18);
    group.add(tab);
    const stitch = cylinderBetween([x-.26,-1.02,insideDirection*.28],[x+.26,-1.02,insideDirection*.28],.018,new THREE.MeshStandardMaterial({color:0xd17b83,roughness:.95}),6);
    group.add(stitch);
  });
  return group;
}

const phone = hangingPocket(2.45,3.7,.28,1);
registerModule('phone', phone, [-4.85,5.5,-2.45], [-4.85,6.1,-4.9]);

const tablet = hangingPocket(5.3,5.25,.32,1);
registerModule('tablet', tablet, [2.45,5.5,-2.45], [2.45,6.1,-5.15]);

const smallTech = new THREE.Group();
[-1,0,1].forEach((offset,index) => {
  const mini = hangingPocket(1.65,index===1?2.05:1.75,.24,-1);
  mini.position.set(offset*1.85,0,0);
  smallTech.add(mini);
});
registerModule('small-tech',smallTech,[0,5.5,2.45],[0,6.1,4.95]);

const wraps = new THREE.Group();
[-4.6,-1.5,1.6,4.7].forEach((x,index) => {
  const strap = roundedBox(1.05,1.65,.26,.2,leather);
  strap.position.set(x,0,0);
  const button = shadow(new THREE.Mesh(new THREE.SphereGeometry(.12,16,10),darkMetal));
  button.scale.z = .4;
  button.position.set(x,-.25,-.22);
  wraps.add(strap,button);
});
wraps.rotation.x = Math.PI / 2;
registerModule('cable-wraps',wraps,[0,5.58,-2.45],[0,7.5,-2.45]);

const hook = new THREE.Group();
const hookCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0,1.3,0), new THREE.Vector3(.35,.9,0), new THREE.Vector3(.5,.15,0), new THREE.Vector3(.15,-.5,0), new THREE.Vector3(-.25,-.12,0)
]);
hook.add(shadow(new THREE.Mesh(new THREE.TubeGeometry(hookCurve,50,.18,14,false),chrome)));
const headphoneBand = new THREE.Mesh(new THREE.TorusGeometry(1.25,.16,12,48,Math.PI),darkMetal);
headphoneBand.rotation.z = Math.PI;
headphoneBand.position.set(0,-1.35,0);
hook.add(shadow(headphoneBand));
[-1,1].forEach(x => {
  const cup = roundedBox(.7,1.1,.45,.25,darkMetal);
  cup.position.set(x * 1.12,-1.8,0);
  hook.add(cup);
});
registerModule('headphone-hook',hook,[8.2,2.7,-2.8],[11.1,2.7,-2.8]);

const charging = new THREE.Group();
const hub = roundedBox(5.2,.7,2.5,.35,darkMetal);
hub.position.y = -4.65;
charging.add(hub);
const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,.16,48),deviceMat);
pad.position.set(3.3,-4.22,-.2);
charging.add(shadow(pad));
const ring = new THREE.Mesh(new THREE.TorusGeometry(.95,.035,10,48),new THREE.MeshStandardMaterial({ color:0xa8afb5,metalness:.9,roughness:.15 }));
ring.rotation.x = Math.PI / 2;
ring.position.copy(pad.position).add(new THREE.Vector3(0,.1,0));
charging.add(ring);
const portCable = new THREE.CatmullRomCurve3([new THREE.Vector3(-2,-4.5,-1),new THREE.Vector3(-4,-4.8,-2.2),new THREE.Vector3(-7,-4.5,-3.2)]);
charging.add(new THREE.Mesh(new THREE.TubeGeometry(portCable,60,.07,10,false),darkMetal));
registerModule('charging',charging,[0,.15,0],[0,-1.3,-.8]);

const dragProfiles = {
  phone: { plane:'z', axes:['x','y'], limits:{ x:[-11,11], y:[-7,8] }, dock:{ x:[-7.2,7.2], y:[5,6] } },
  tablet: { plane:'z', axes:['x','y'], limits:{ x:[-11,11], y:[-7,8] }, dock:{ x:[-7.2,7.2], y:[5,6] } },
  'small-tech': { plane:'z', axes:['x','y'], limits:{ x:[-11,11], y:[-7,8] }, dock:{ x:[-7.2,7.2], y:[5,6] } },
  'cable-wraps': { plane:'y', axes:['x','z'], limits:{ x:[-10,10], z:[-7,7] }, dock:{ x:[-7.3,7.3], z:[-3.2,3.2] } },
  'headphone-hook': { plane:'x', axes:['y','z'], limits:{ y:[-7,8], z:[-7,7] }, dock:{ y:[-4.8,5.4], z:[-3.8,3.8] } },
  charging: { plane:'y', axes:['x','z'], limits:{ x:[-10,10], z:[-7,7] }, dock:{ x:[-6.7,6.7], z:[-2.8,2.8] } },
};
modules.forEach((group, id) => { group.userData.dragProfile = dragProfiles[id]; });

const states = { exploded:false, autoRotate:false, cordView:false };
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const dragPlane = new THREE.Plane();
const dragPoint = new THREE.Vector3();
let activeDrag = null;
let hoveredModule = null;

function moduleFromObject(object) {
  let current = object;
  while (current && current !== product) {
    if (current.userData.moduleId) return current;
    current = current.parent;
  }
  return null;
}

function updatePointer(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}

function worldDragPlane(group) {
  const profile = group.userData.dragProfile;
  const normal = new THREE.Vector3(profile.plane === 'x' ? 1 : 0, profile.plane === 'y' ? 1 : 0, profile.plane === 'z' ? 1 : 0);
  normal.transformDirection(product.matrixWorld);
  const point = product.localToWorld(group.position.clone());
  dragPlane.setFromNormalAndCoplanarPoint(normal, point);
}

function isDocked(group) {
  const { axes, dock } = group.userData.dragProfile;
  return axes.every(axis => group.position[axis] >= dock[axis][0] && group.position[axis] <= dock[axis][1]);
}

function setDragStatus(group) {
  const status = document.getElementById('status');
  const label = group.name.replaceAll('-', ' ');
  status.textContent = `${label[0].toUpperCase()}${label.slice(1)} ${isDocked(group) ? 'docked' : 'detached'} — drag to reposition.`;
}

function startModuleDrag(event) {
  updatePointer(event);
  const hits = raycaster.intersectObjects([...modules.values()].filter(group => group.visible), true);
  const group = hits.length ? moduleFromObject(hits[0].object) : null;
  if (!group) return false;
  if (states.exploded) {
    states.exploded = false;
    document.getElementById('explode').checked = false;
  }
  product.updateMatrixWorld(true);
  worldDragPlane(group);
  if (!raycaster.ray.intersectPlane(dragPlane, dragPoint)) return false;
  const localPoint = product.worldToLocal(dragPoint.clone());
  activeDrag = {
    group,
    pointerId:event.pointerId,
    offset:group.position.clone().sub(localPoint),
  };
  controls.enabled = false;
  states.autoRotate = false;
  document.getElementById('auto-rotate').checked = false;
  canvas.classList.add('dragging');
  canvas.setPointerCapture?.(event.pointerId);
  setDragStatus(group);
  event.preventDefault();
  return true;
}

canvas.addEventListener('pointerdown', event => startModuleDrag(event));
canvas.addEventListener('pointermove', event => {
  updatePointer(event);
  if (activeDrag) {
    if (!raycaster.ray.intersectPlane(dragPlane, dragPoint)) return;
    const localPoint = product.worldToLocal(dragPoint.clone()).add(activeDrag.offset);
    const { group } = activeDrag;
    const { axes, limits } = group.userData.dragProfile;
    axes.forEach(axis => { group.position[axis] = THREE.MathUtils.clamp(localPoint[axis], limits[axis][0], limits[axis][1]); });
    group.userData.base.copy(group.position);
    group.userData.exploded.copy(group.position).add(group.userData.explodedOffset);
    setDragStatus(group);
    return;
  }
  const hits = raycaster.intersectObjects([...modules.values()].filter(group => group.visible), true);
  hoveredModule = hits.length ? moduleFromObject(hits[0].object) : null;
  canvas.classList.toggle('module-hover', Boolean(hoveredModule));
});

function endModuleDrag(event) {
  if (!activeDrag) return;
  setDragStatus(activeDrag.group);
  activeDrag = null;
  controls.enabled = true;
  canvas.classList.remove('dragging');
  canvas.releasePointerCapture?.(event.pointerId);
}
canvas.addEventListener('pointerup', endModuleDrag);
canvas.addEventListener('pointercancel', endModuleDrag);
canvas.addEventListener('pointerleave', event => { if (activeDrag && event.buttons === 0) endModuleDrag(event); });

function setExploded(on) {
  states.exploded = on;
}

document.querySelectorAll('[data-module]').forEach(input => {
  const initialGroup = modules.get(input.dataset.module);
  if (initialGroup) initialGroup.visible = input.checked;
  input.addEventListener('change', () => {
    const group = modules.get(input.dataset.module);
    if (group) group.visible = input.checked;
    updateAllButton();
  });
});

function updateAllButton() {
  const boxes = [...document.querySelectorAll('[data-module]')];
  document.getElementById('toggle-all').textContent = boxes.every(box => box.checked) ? 'Remove all' : 'Add all';
}

document.getElementById('toggle-all').addEventListener('click', () => {
  const boxes = [...document.querySelectorAll('[data-module]')];
  const next = !boxes.every(box => box.checked);
  boxes.forEach(box => { box.checked = next; modules.get(box.dataset.module).visible = next; });
  updateAllButton();
});

document.querySelectorAll('.swatch').forEach(button => {
  button.addEventListener('click', () => {
    const color = new THREE.Color(button.dataset.color);
    leather.color.copy(color);
    leatherEdge.color.copy(color).multiplyScalar(.52);
    document.getElementById('finish-name').textContent = button.dataset.name;
    document.querySelectorAll('.swatch').forEach(swatch => {
      const active = swatch === button;
      swatch.classList.toggle('active',active);
      swatch.setAttribute('aria-checked',String(active));
    });
  });
});

document.getElementById('explode').addEventListener('change', event => setExploded(event.target.checked));
document.getElementById('cord-view').addEventListener('change', event => {
  states.cordView = event.target.checked;
  cordSystem.visible = states.cordView;
  basketVisualMaterials.forEach(material => {
    material.transparent = states.cordView;
    material.opacity = states.cordView ? .2 : (material.userData.baseOpacity ?? 1);
    material.depthWrite = !states.cordView;
    material.needsUpdate = true;
  });
  cordSystem.traverse(child => {
    if (child.isMesh && child.userData.isRoutedCable) child.material = states.cordView ? cableHighlight : cableMaterial;
  });
  document.getElementById('status').textContent = states.cordView
    ? 'Cord routing revealed: grommets feed the covered raceway, magnetic flap, and buttoned exit sleeve.'
    : 'Cord routing concealed inside the leather body.';
});
document.getElementById('auto-rotate').addEventListener('change', event => { states.autoRotate = event.target.checked; });

document.getElementById('reset-layout').addEventListener('click', () => {
  states.exploded = false;
  document.getElementById('explode').checked = false;
  modules.forEach(group => {
    group.userData.base.copy(group.userData.home);
    group.userData.exploded.copy(group.userData.home).add(group.userData.explodedOffset);
    group.position.copy(group.userData.home);
  });
  document.getElementById('status').textContent = 'Every module returned to its original dock.';
});

const views = {
  iso: [21,14,22],
  front: [0,1.5,30],
  side: [28,1.5,0],
  top: [.01,32,.01],
};
let cameraGoal = null;
function goToView(name) {
  cameraGoal = new THREE.Vector3(...views[name]);
  document.querySelectorAll('.view-button').forEach(button => button.classList.toggle('active',button.dataset.view === name));
}
document.querySelectorAll('.view-button').forEach(button => button.addEventListener('click', () => goToView(button.dataset.view)));
document.getElementById('reset-view').addEventListener('click', () => goToView('iso'));

document.getElementById('download-glb').addEventListener('click', () => {
  const status = document.getElementById('status');
  status.textContent = 'Preparing editable 3D model…';
  const exporter = new GLTFExporter();
  exporter.parse(product, result => {
    const blob = new Blob([result], { type:'model/gltf-binary' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'the-gather-modular-tech-organizer.glb';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),2000);
    status.textContent = '3D model downloaded. Open it in Blender, Shapr3D, or a GLB viewer.';
  }, error => {
    console.error(error);
    status.textContent = 'The model could not be exported. Please try again.';
  }, { binary:true, onlyVisible:true });
});

document.getElementById('download-usdz').addEventListener('click', async () => {
  const status = document.getElementById('status');
  status.textContent = 'Preparing iPhone model…';
  try {
    const exporter = new USDZExporter();
    const result = await exporter.parseAsync(product, { onlyVisible:true, quickLookCompatible:true });
    const blob = new Blob([result], { type:'model/vnd.usdz+zip' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'the-gather-modular-tech-organizer.usdz';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),2000);
    status.textContent = 'iPhone model downloaded. Tap the USDZ file to rotate it in Quick Look.';
  } catch (error) {
    console.error(error);
    status.textContent = 'The iPhone model could not be exported. Please try again.';
  }
});

function resize() {
  const { clientWidth, clientHeight } = stage;
  renderer.setSize(clientWidth,clientHeight,false);
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize);
resize();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(),.05);
  modules.forEach(group => {
    const target = states.exploded ? group.userData.exploded : group.userData.base;
    group.position.lerp(target,1 - Math.pow(.001,dt));
  });
  if (cameraGoal) {
    camera.position.lerp(cameraGoal,1 - Math.pow(.0005,dt));
    if (camera.position.distanceTo(cameraGoal) < .04) cameraGoal = null;
  }
  controls.autoRotate = states.autoRotate;
  controls.autoRotateSpeed = .72;
  controls.update();
  renderer.render(scene,camera);
}
animate();
setTimeout(() => {
  const loading = document.getElementById('loading');
  loading.classList.add('hidden');
  setTimeout(() => loading.remove(), 450);
}, 250);
