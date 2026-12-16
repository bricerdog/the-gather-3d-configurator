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
const leather = new THREE.MeshPhysicalMaterial({ color: 0x741f2d, roughness: .7, metalness: 0, clearcoat: .1, clearcoatRoughness: .78, bumpMap: leatherGrain, bumpScale: .055, roughnessMap: leatherGrain });
const leatherEdge = new THREE.MeshStandardMaterial({ color: 0x3c0e17, roughness: .86, bumpMap: leatherGrain, bumpScale: .035 });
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
  const yTop = 5.5, yBottom = -5.1, zFront = 3.65, zBack = -3.65, r = 1.18;
  const points = [];
  const pushArc = (cy, cz, start, end) => {
    for (let i = 0; i <= 7; i++) {
      const a = THREE.MathUtils.lerp(start, end, i / 7);
      points.push(new THREE.Vector3(x, cy + Math.sin(a) * r, cz + Math.cos(a) * r));
    }
  };
  points.push(new THREE.Vector3(x, yTop, zBack + r));
  points.push(new THREE.Vector3(x, yTop, zFront - r));
  pushArc(yTop - r, zFront - r, Math.PI / 2, 0);
  points.push(new THREE.Vector3(x, yBottom + r, zFront));
  pushArc(yBottom + r, zFront - r, 0, -Math.PI / 2);
  points.push(new THREE.Vector3(x, yBottom, zBack + r));
  pushArc(yBottom + r, zBack + r, -Math.PI / 2, -Math.PI);
  points.push(new THREE.Vector3(x, yTop - r, zBack));
  pushArc(yTop - r, zBack + r, Math.PI, Math.PI / 2);
  const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal');
  const tube = shadow(new THREE.Mesh(new THREE.TubeGeometry(curve, 180, .22, 18, true), chrome));
  group.add(tube);
  return group;
}

const frame = new THREE.Group();
frame.name = 'Chrome frame';
frame.add(roundedFrameAt(-7.75), roundedFrameAt(7.75));
[
  [[-7.75, 5.5, 2.45], [7.75, 5.5, 2.45]],
  [[-7.75, 5.5, -2.45], [7.75, 5.5, -2.45]],
  [[-7.75, -5.1, 2.45], [7.75, -5.1, 2.45]],
  [[-7.75, -5.1, -2.45], [7.75, -5.1, -2.45]],
].forEach(([a,b]) => frame.add(cylinderBetween(a,b,.18,chrome)));
product.add(frame);

const basket = new THREE.Group();
basket.name = 'Leather basket';
function sidePanel(z, front = true) {
  const shape = new THREE.Shape();
  shape.moveTo(-7.25, 4.75);
  shape.lineTo(7.25, 4.75);
  shape.lineTo(6.7, -3.65);
  shape.quadraticCurveTo(0, -5.15, -6.7, -3.65);
  shape.closePath();
  const panel = shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .16, bevelEnabled: true, bevelSize: .1, bevelThickness: .08, bevelSegments: 2, curveSegments: 12 }), leather));
  panel.position.z = z;
  if (!front) panel.rotation.y = Math.PI;
  return panel;
}
basket.add(sidePanel(2.82), sidePanel(-2.82, false));
const liner = roundedBox(13.6, .42, 5.3, .3, inner);
liner.position.y = -4.25;
basket.add(liner);
const gussetL = roundedBox(.24, 8.5, 5.25, .18, leatherEdge);
gussetL.position.set(-6.9, .2, 0);
const gussetR = gussetL.clone();
gussetR.position.x = 6.9;
basket.add(gussetL, gussetR);

function seam(x1, y1, z1, x2, y2, z2) {
  return cylinderBetween([x1,y1,z1],[x2,y2,z2],.035,new THREE.MeshStandardMaterial({ color:0xc26c79, roughness:.8 }),8);
}
basket.add(seam(-6.75,4.52,3.02,6.75,4.52,3.02), seam(-6.75,4.52,-3.02,6.75,4.52,-3.02));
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
  grommet.position.set(x, -4.48, 1.9);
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
  [[-4.65, .2, 2.72], [-4.7, -2.1, 2.35], [-4.8, -4.1, 1.9], [-4.15, -4.72, -.95]],
  [[2.75, -.25, 2.72], [2.75, -2.5, 2.3], [1.6, -4.1, 1.9], [1.2, -4.72, -.95]],
  [[0, 3.5, 2.7], [.4, 1.2, 2.25], [-1.6, -4.05, 1.9], [-1.15, -4.72, -.95]],
  [[3.3, -4.18, -.2], [3.2, -4.58, -.65], [2.6, -4.72, -1.1]],
  [[-4.2, -4.72, -1.1], [-6.3, -4.72, -1.5], [-7.4, -4.4, -3.15]],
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

function pocket(width, height, depth, radius = .28) {
  const group = new THREE.Group();
  const shell = roundedBox(width, height, depth, radius, leather);
  shell.position.z = 0;
  group.add(shell);
  const lip = roundedBox(width * .86, .16, depth + .08, .08, leatherEdge);
  lip.position.y = height * .36;
  group.add(lip);
  return group;
}

const phone = pocket(2.65, 5.05, .45, .34);
const phoneDevice = roundedBox(2.18, 4.28, .22, .28, deviceMat);
phoneDevice.position.set(0,.42,-.32);
const phoneScreen = roundedBox(1.92,3.82,.035,.2,screenMat);
phoneScreen.position.set(0,.42,-.46);
phone.add(phoneDevice, phoneScreen);
registerModule('phone', phone, [-4.65,-.15,3.25], [-4.65,.25,5.8]);

const tablet = pocket(6.1, 6.75, .5, .42);
const tabletDevice = roundedBox(5.35, 6.05, .25, .34, deviceMat);
tabletDevice.position.set(0,.42,-.38);
const tabletScreen = roundedBox(4.9,5.48,.04,.26,screenMat);
tabletScreen.position.set(0,.42,-.54);
tablet.add(tabletDevice,tabletScreen);
registerModule('tablet', tablet, [2.75,-.4,3.22], [3.2,-.4,6.35]);

const smallTech = new THREE.Group();
[-1,0,1].forEach((offset,index) => {
  const mini = pocket(1.85,1.65,.42,.28);
  mini.position.set(offset * 2.02,0,0);
  const device = roundedBox(index === 1 ? 1.15 : 1.2, index === 1 ? .95 : 1.05,.18,.25, index === 1 ? screenMat : deviceMat);
  device.position.set(offset * 2.02,.2,-.32);
  smallTech.add(mini,device);
});
registerModule('small-tech',smallTech,[0,3.6,3.2],[0,4.9,6.1]);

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
registerModule('charging',charging,[0,0,0],[0,-1.4,-1.2]);

const dragProfiles = {
  phone: { plane:'z', axes:['x','y'], limits:{ x:[-11,11], y:[-7,8] }, dock:{ x:[-7.2,7.2], y:[-4.6,4.9] } },
  tablet: { plane:'z', axes:['x','y'], limits:{ x:[-11,11], y:[-7,8] }, dock:{ x:[-7.2,7.2], y:[-4.6,4.9] } },
  'small-tech': { plane:'z', axes:['x','y'], limits:{ x:[-11,11], y:[-7,8] }, dock:{ x:[-7.2,7.2], y:[-4.6,4.9] } },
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
