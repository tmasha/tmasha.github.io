import * as THREE from 'three';
import { BODIES } from './data/bodies.js';
import { MOONS } from './data/moons.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { orbitAngle } from './ephemeris.js';
import { loadColorMap, MAX_PIXEL_RATIO, MAX_ANISOTROPY as ANISOTROPY_LIMIT, BELT_DENSITY } from './performance.js';
import { createIcons, Rocket, X } from 'lucide';
import { createBodyLabels } from './bodyLabels.js';
import { createFlyMode } from './flyMode.js';
import { createBelts } from './belts.js';
import { createMoons } from './moons.js';
import { createBodyCard } from './bodyCard.js';
import { addRingShadows, useRadialUVs } from './ringShadows.js';
import { BODY_INFO } from './data/bodyInfo.js';

// ---------------------
// CONSTANTS TO USE THROUGHOUT
// ---------------------
const TWO_PI = Math.PI * 2;
const DEG_TO_RAD = Math.PI / 180;

/**
 * starting camera position: straight in front of the sun, so it sits in the
 * middle of the screen at every window size
 * @returns {{x: number, y: number, z: number}} the starting position
 */
function initialOffset() {
	return { x: 0, y: 0, z: 64 };
}
let { x: INIT_X, y: INIT_Y, z: INIT_Z } = initialOffset();

// camera end positions for scroll
const END_X = 0;
const END_Y = 300;
const END_Z = 1500;
const END_ROTATION_X = -0.35;

// scale factors
// simulated time, in Earth days per real second. motion is time-based, so it
// runs at the same speed on every display refresh rate
const ORBIT_DAYS_PER_SECOND = 1;      // Mercury orbits in ~88 s, Earth in ~6 min
const ROTATION_DAYS_PER_SECOND = 0.025; // Earth spins once in ~40 s

// the simulated date: orbits start at today's real positions, then move on at
// ORBIT_DAYS_PER_SECOND, and the fly-mode readout counts the days
const SIM_START = new Date();
let simDays = 0;

// body radii use a compressed (square-root) scale: size order stays true
// (Sun > Jupiter > Saturn > ... > Ceres) while small bodies stay visible.
// Earth comes out at ~1 unit, Jupiter ~3.3, the Sun ~10.4, Pluto ~0.43
const RADIUS_SCALE = 0.0125;
const RADIUS_EXPONENT = 0.5;
const scaleRadius = (km) => RADIUS_SCALE * Math.pow(km, RADIUS_EXPONENT);
const DISTANCE_SCALE = 4e-7; // used to scale orbital distances

// moons run on a slower clock than the planets, so the fastest (Phobos, 7.7 h)
// doesn't blur; their periods stay true relative to each other
const MOON_DAYS_PER_SECOND = 0.1;     // Io orbits in ~18 s, the Moon in ~4.5 min

const NIGHT_LIGHTS_INTENSITY = 1.3; // brightness of Earth's city lights

// pulsing sun parameters
const FLARE_BASE_SCALE = 60;
const FLARE_BASE_OPACITY = 0.55;
const FLARE_PULSE_FREQ = 0.2;
const FLARE_PULSE_AMPL = 0.12;
const SUN_BASE_INTENSITY = 1.0;
const SUN_PULSE_AMPL = 0.25;

// ---------------------
// SHARED RESOURCES
// ---------------------
const STAR_COUNT = 3000; // number of random stars generated
const ORBIT_SEGMENTS = 512; // line segments per orbit path

/**
 * load a colour texture, tagged as sRGB (untagged, maps come out washed-out
 * and white) and scaled down on devices that can't afford full size
 * @param {string} path - texture path
 * @returns {THREE.Texture} the loading texture
 */
function loadColorTexture(path) {
	return loadColorMap(path);
}

// ---------------------
// scene setup
// ---------------------
const scene = new THREE.Scene();

// ensure the camera far plane covers the outermost bodies
const maxScaledDist = Math.max(...BODIES.map(b => b.distKm * DISTANCE_SCALE));
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 1, Math.max(1000, maxScaledDist * 2));
camera.position.set(INIT_X, INIT_Y, INIT_Z);

// no antialias: the scene is drawn off-screen for the bloom pass, so the
// canvas's own antialiasing never applied and only cost memory
const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('#bg'), antialias: false, powerPreference: 'high-performance' });
// capped: a 3x phone screen would otherwise draw (and bloom) nine pixels per point
renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
renderer.setSize(window.innerWidth, window.innerHeight);

// shadows are disabled on purpose: planets should never shadow one another
renderer.shadowMap.enabled = false;
const MAX_ANISOTROPY = Math.min(renderer.capabilities.getMaxAnisotropy(), ANISOTROPY_LIMIT);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.04);
scene.add(ambientLight);

// cast sunlight to all bodies equally in this model
const sunLight = new THREE.PointLight(0xffffff, SUN_BASE_INTENSITY, 0, 0);
sunLight.position.set(0, 0, 0);
sunLight.castShadow = false;

sunLight.decay = 0;
sunLight.distance = 0;
scene.add(sunLight);

const flareSize = FLARE_BASE_SCALE;
const flareCanvas = document.createElement('canvas');
flareCanvas.width = flareCanvas.height = 256;
const fctx = flareCanvas.getContext('2d');
// a soft corona: warm and bright at the sun's edge, falling off smoothly into a
// faint violet haze (the old ring-shaped gradient read as a flat brown disc)
const g = fctx.createRadialGradient(128, 128, 0, 128, 128, 128);
// (the sun's disc covers roughly the inner third of this sprite)
g.addColorStop(0, 'rgba(255, 214, 160, 0.9)');
g.addColorStop(0.33, 'rgba(255, 190, 120, 0.7)');
g.addColorStop(0.42, 'rgba(255, 150, 80, 0.28)');
g.addColorStop(0.6, 'rgba(196, 120, 200, 0.08)');
g.addColorStop(0.8, 'rgba(139, 92, 246, 0.03)');
g.addColorStop(1, 'rgba(139, 92, 246, 0)');
fctx.fillStyle = g;
fctx.fillRect(0, 0, 256, 256);
const flareTex = new THREE.CanvasTexture(flareCanvas);
flareTex.colorSpace = THREE.SRGBColorSpace;
const flareMat = new THREE.SpriteMaterial({ map: flareTex, color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, opacity: FLARE_BASE_OPACITY });
const flareSprite = new THREE.Sprite(flareMat);
flareSprite.scale.set(flareSize, flareSize, 1);
flareSprite.position.set(0, 0, 0);
flareSprite.renderOrder = 0;
// tested against depth, so a planet between the camera and the sun hides the
// halo behind it; it writes none, so it never hides anything itself. each frame
// it sits on the sun's near surface (see animate), so the sun can't hide it
flareSprite.material.depthTest = true;
flareSprite.material.depthWrite = false;
scene.add(flareSprite);

// bloom
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.0, 0.4, 0.85);
// only the brightest pixels (the sun and its flare) should bloom; a threshold
// of 0 made every lit planet glow and look blown-out
bloomPass.threshold = 0.85;
bloomPass.strength = 0.7;
bloomPass.radius = 0.5;
composer.addPass(bloomPass);

// ---------------------
// helper functions
// ---------------------
/**
 * random point on a thick spherical shell around the origin, uniformly spread
 * over directions
 * @param {number} inner - inner radius
 * @param {number} outer - outer radius
 * @returns {number[]} [x, y, z]
 */
function randOnShell(inner, outer) {
	const u = Math.random() * 2 - 1;          // cos of the polar angle
	const phi = Math.random() * TWO_PI;
	const s = Math.sqrt(1 - u * u);
	const r = THREE.MathUtils.randFloat(inner, outer);
	return [r * s * Math.cos(phi), r * u, r * s * Math.sin(phi)];
}

// ---------------------
// factory functions
// ---------------------
/**
 * create a ring for a celestial body
 * @param {string} bodyName - body name as a lowercase string
 * @param {Object} ringRadii - the inner and outer ring radii in km
 * @returns {Object} the created ring mesh
 */
function createRing(bodyName, ringRadii) {
	const ringGeom = new THREE.RingGeometry(
		ringRadii.innerRadius,
		ringRadii.outerRadius,
		256
	);
	// the ring texture is one strip from the inner edge to the outer edge
	useRadialUVs(ringGeom, ringRadii.innerRadius, ringRadii.outerRadius);

	const ringPath = `assets/maps/planets/${bodyName}-ring.png`;
	const ringTexture = loadColorTexture(ringPath);
	ringTexture.anisotropy = MAX_ANISOTROPY;

	const ringMat = new THREE.MeshStandardMaterial({
		map: ringTexture,
		side: THREE.DoubleSide,
		transparent: true,
		depthWrite: false,
		roughness: 1,
		metalness: 0,
		// a faint self-glow keeps the rings readable when sunlight hits them edge-on
		emissive: 0xffffff,
		emissiveMap: ringTexture,
		emissiveIntensity: 0.12
	});
	const ring = new THREE.Mesh(ringGeom, ringMat);
	ring.userData.texture = ringTexture;
	return ring;
}

/**
 * create body orbit torus
 * @param {number} distance - body distance from Sun in AU
 * @returns {Object} the created orbit mesh
 */
function createOrbit(distance) {
	// a thin 1px line instead of a torus, which read as a thick white tube up close
	const points = [];
	for (let i = 0; i < ORBIT_SEGMENTS; i++) {
		const a = (i / ORBIT_SEGMENTS) * TWO_PI;
		points.push(new THREE.Vector3(Math.cos(a) * distance, Math.sin(a) * distance, 0));
	}
	const orbitGeom = new THREE.BufferGeometry().setFromPoints(points);
	const orbitMat = new THREE.LineBasicMaterial({
		color: 0x818cf8, // indigo-400
		transparent: true,
		opacity: 0.1,
		depthWrite: false
	});
	return new THREE.LineLoop(orbitGeom, orbitMat);
}

/**
 * create a celestial body
 * @param {Object} data - the body's entry from data/bodies.js
 * @param {number} bodyRadius - body radius in km
 * @param {number} distance - body distance from Sun in AU
 * @param {Object} ringRadii - the inner and outer ring radii in km
 * @returns {Object} the created celestial body
 */
/**
 * glow a city-lights map on the side of a body facing away from the sun.
 * the sun is the scene's only point light, so its direction is read from that
 * light in the shader; lights fade in across the terminator rather than switching on
 * @param {THREE.MeshStandardMaterial} material
 * @param {THREE.Texture} lightsMap - lights on black
 */
function addNightLights(material, lightsMap) {
	lightsMap.anisotropy = MAX_ANISOTROPY;
	material.emissiveMap = lightsMap;
	material.emissive = new THREE.Color(0xffffff);
	material.emissiveIntensity = NIGHT_LIGHTS_INTENSITY;
	material.onBeforeCompile = (shader) => {
		shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
			#include <emissivemap_fragment>
			#if NUM_POINT_LIGHTS > 0
				// view-space direction to the sun; -vViewPosition is this fragment's position
				vec3 sunDir = normalize( pointLights[ 0 ].position + vViewPosition );
				float sunFacing = dot( normalize( vNormal ), sunDir );
				totalEmissiveRadiance *= 1.0 - smoothstep( -0.2, 0.12, sunFacing );
			#endif
		`);
	};
}

function createBody(data, bodyRadius, distance, ringRadii) {
	const bodyName = data.id;
	// node: turned about the ecliptic pole to the orbit's ascending node, so
	// each orbit is tilted about its own line of nodes rather than a shared axis
	const node = new THREE.Object3D();
	scene.add(node);

	const bodyGeom = new THREE.SphereGeometry(bodyRadius, 64, 32);
	// bodies without a map are drawn in a plain colour
	const bodyTexture = data.texture ? loadColorTexture(data.texture) : null;
	if (bodyTexture) bodyTexture.anisotropy = MAX_ANISOTROPY;
	const bodyMat = new THREE.MeshStandardMaterial({ map: bodyTexture, color: bodyTexture ? 0xffffff : data.color, roughness: 1, metalness: 0 });
	const body = new THREE.Mesh(bodyGeom, bodyMat);

	if (bodyName === 'sun') {
		// show the sun texture directly and ensure it renders above the flare
		body.material = new THREE.MeshBasicMaterial({ map: bodyTexture });
		body.renderOrder = 1;
	}
	if (bodyName === 'earth') addNightLights(bodyMat, loadColorTexture('assets/maps/planets/earth-night.jpg'));
	const pivot = new THREE.Object3D();
	pivot.add(body);
	node.add(pivot);
	body.position.set(distance, 0, 0);
	const orbit = createOrbit(distance);
	node.add(orbit);
	orbit.rotation.x += 0.5 * Math.PI;

	// attach ring to the planet mesh so it inherits the planet's spin
	if (ringRadii) {
		const ring = createRing(bodyName, ringRadii);
		// add ring as a child of the body so it rotates with the body's spin
		body.add(ring);
		ring.position.set(0, 0, 0);
		ring.rotation.x = -0.5 * Math.PI;
		// the planet and its rings cast shadows on each other
		const ringShadows = addRingShadows(body, ring, ring.userData.texture, ringRadii.innerRadius, ringRadii.outerRadius);

		return { body, ring, ringShadows, pivot, orbit, node };
	}

	// no ring for this body
	return { body, pivot, orbit, node };
}

// ---------------------
// scene population
// ---------------------
/**
 * build the starfield as a single point cloud (one draw call) with slight
 * per-star brightness and colour variation
 * @returns {THREE.Points} the starfield
 */
function createStarfield() {
	const positions = new Float32Array(STAR_COUNT * 3);
	const colors = new Float32Array(STAR_COUNT * 3);
	const tint = new THREE.Color();
	for (let i = 0; i < STAR_COUNT; i++) {
		// on a shell beyond the outermost orbit (Eris, ~4,100 units) and inside
		// the camera's far plane
		positions.set(randOnShell(maxScaledDist * 1.3, maxScaledDist * 1.9), i * 3);
		const brightness = THREE.MathUtils.randFloat(0.35, 1);
		// mostly white, some tinted indigo or violet to match the site palette
		tint.setHSL(Math.random() < 0.6 ? 0.66 : 0.75, Math.random() * 0.5, 0.5 + 0.5 * brightness);
		tint.multiplyScalar(brightness);
		colors.set([tint.r, tint.g, tint.b], i * 3);
	}
	const geom = new THREE.BufferGeometry();
	geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
	geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
	const mat = new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, depthWrite: false });
	return new THREE.Points(geom, mat);
}

const starfield = createStarfield();
scene.add(starfield);
// the starfield is re-centred on the camera every frame (see animate), so the
// stars behave as if infinitely far away and can never be flown past

// asteroid belt and Kuiper belt
const belts = createBelts({ scene, distanceScale: DISTANCE_SCALE, daysPerSecond: ORBIT_DAYS_PER_SECOND, density: BELT_DENSITY });

// create bodies from data file
const bodyObjects = new Map(); // id -> { body, pivot, ring?, orbit }

for (const b of BODIES) {
	const scaledRadius = scaleRadius(b.radiusKm);
	const scaledDist = b.distKm * DISTANCE_SCALE;

	// rings keep their true size relative to their planet
	const ringParam = (b.ringOuterKm > b.ringInnerKm) ? {
		innerRadius: (b.ringInnerKm / b.radiusKm) * scaledRadius,
		outerRadius: (b.ringOuterKm / b.radiusKm) * scaledRadius,
	} : null;

	const created = createBody(b, scaledRadius, scaledDist, ringParam);

	// non-spherical bodies: stretch the sphere to the body's semi-axes, with the
	// shortest axis along the spin axis (local y)
	if (b.semiAxesKm) {
		const [a, c, bAxis] = b.semiAxesKm.map(k => k / b.radiusKm);
		created.body.scale.set(a, c, bAxis);
	}
	// cache the body data with the created object to avoid lookup in animate loop
	created.data = b;
	bodyObjects.set(b.id, created);

	// apply axial tilt and inclination immediately
	applyOrbitOrientation(created, b.axialTiltDeg, b.inclinationDeg, b.ascendingNodeDeg);

	// start each body where it really is today, measured along its orbit from
	// the ascending node; spin phase is still random
	created.pivot.rotation.y = orbitAngle(b.id, SIM_START, b.ascendingNodeDeg ?? 0) ?? Math.random() * TWO_PI;
	created.body.rotation.y += Math.random() * TWO_PI;
}

/**
 * orient a body's orbit and spin axis.
 * the scene's y axis is the ecliptic pole. the node object is turned about it
 * by the longitude of the ascending node, then the orbit (and the pivot the
 * body travels on) is tilted by the inclination about the node's local x axis,
 * which is now the line of nodes. the body crosses the ecliptic heading north
 * at that longitude, as in the real system
 * @param {Object} body - the celestial body object
 * @param {number} tilt - the axial tilt in degrees
 * @param {number} inclination - the orbital inclination to the ecliptic in degrees
 * @param {number} ascendingNode - longitude of the ascending node in degrees
 */
function applyOrbitOrientation(body, tilt, inclination, ascendingNode) {
	body.node.rotation.y = (ascendingNode ?? 0) * DEG_TO_RAD;
	body.pivot.rotation.x += (inclination ?? 0) * DEG_TO_RAD;
	body.orbit.rotation.x += (inclination ?? 0) * DEG_TO_RAD;
	body.body.rotation.x += (tilt ?? 0) * DEG_TO_RAD;
}

// ---------------------
// animation helpers (per-frame)
// ---------------------
/**
 * advance the body's spin and orbital angle
 * @param {Object} body - the celestial body object
 * @param {number} dayLength - body day length in Earth days (negative = retrograde)
 * @param {number} yearLength - body year length in Earth days, or null for the Sun
 * @param {number} dt - real seconds since the last frame
 */
function advanceRotationAndOrbit(body, dayLength, yearLength, dt) {
	body.body.rotation.y += (TWO_PI / dayLength) * ROTATION_DAYS_PER_SECOND * dt;

	// the Sun has no orbital motion in this model
	if (yearLength != null) {
		body.pivot.rotation.y += (TWO_PI / yearLength) * ORBIT_DAYS_PER_SECOND * dt;
	}
}

// ---------------------
// event handlers
// ---------------------
/**
 * handle window resize events
 */
function onWindowResize() {
	renderer.setSize(window.innerWidth, window.innerHeight);

	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	composer.setSize(window.innerWidth, window.innerHeight);

	({ x: INIT_X, y: INIT_Y, z: INIT_Z } = initialOffset());
	moveCamera();
}

window.addEventListener('resize', onWindowResize);

// linear interpolation helper
const interpolate = (a, b, p) => a + (b - a) * p;

/**
 * move the camera based on scroll position
 */
function moveCamera() {
	// the fly-mode camera is driven by the player, not by the page scroll
	if (flyMode.isActive()) return;

	// map scroll position to 0..1 progress over the whole page, so the camera
	// reaches the end of its path at the bottom whatever the page length
	const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
	const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));

	camera.position.x = interpolate(INIT_X, END_X, progress);
	camera.position.y = interpolate(INIT_Y, END_Y, progress);
	camera.position.z = interpolate(INIT_Z, END_Z, progress);
	camera.rotation.x = interpolate(0, END_ROTATION_X, progress);
}

window.addEventListener('scroll', moveCamera, { passive: true });

// major moons, attached to their planets
const moons = createMoons({ moons: MOONS, bodyObjects, scaleRadius, daysPerSecond: MOON_DAYS_PER_SECOND, anisotropy: MAX_ANISOTROPY });
const moonParent = new Map(MOONS.map(m => [m.id, m.parent]));
const moonsOf = new Map();
for (const m of MOONS) moonsOf.set(m.parent, [...(moonsOf.get(m.parent) ?? []), { id: m.id, name: m.name }]);

// a planet's moons show (labels, orbits, clickable) when you're focused on it
// or one of its moons, or flying within this many times its outermost moon's orbit
const MOON_SHOW_REACH = 4;
const MOON_SHOW_MIN_DIST = 12; // scene units, so tiny systems (Mars) don't need a near-touch
const shownSystems = new Set();
const systemPos = new THREE.Vector3();

/** work out which planets' moons are on show this frame */
function updateShownSystems() {
	shownSystems.clear();
	if (!flyMode.isActive()) return;
	const id = flyMode.selectedId();
	if (id) shownSystems.add(moonParent.get(id) ?? id);
	for (const [parent, reach] of moons.reach) {
		bodyObjects.get(parent).body.getWorldPosition(systemPos);
		if (systemPos.distanceTo(camera.position) < Math.max(reach * MOON_SHOW_REACH, MOON_SHOW_MIN_DIST)) shownSystems.add(parent);
	}
}

// fly-mode targets: planets always; moons only while their system is on show
const planetTargets = [...bodyObjects.values()].map(o => ({ id: o.data.id, name: o.data.name, object: o.body }));
const moonTargets = [...moons.objects.values()].map(o => ({
	id: o.data.id,
	name: o.data.name,
	object: o.mesh,
	moon: true,
	enabled: () => shownSystems.has(o.data.parent),
}));

// free-fly mode, toggled by the rocket button in the bottom-left corner
createIcons({ icons: { Rocket, X } });
// the card's close button clears the selection (and so any lock-on) in fly mode
const bodyCard = createBodyCard({
	bodies: [...BODIES, ...MOONS],
	info: BODY_INFO,
	moonsOf,
	// moon and planet buttons on the card focus that body
	onPick: (id) => flyMode.select(id),
	onClose: () => flyMode.select(null),
});
const flyMode = createFlyMode({
	camera,
	domElement: renderer.domElement,
	onExit: moveCamera,
	// clicking a body in fly mode opens its info card
	pickables: [...planetTargets, ...moonTargets],
	onSelect: bodyCard.show,
});

// name labels over every body in fly mode, so small, distant ones can be found;
// clicking a label selects that body, like clicking the body itself
const bodyLabels = createBodyLabels({
	camera,
	bodies: [
		...planetTargets.map(t => ({ ...t, dwarf: BODY_INFO[t.id]?.type === 'Dwarf planet' })),
		...moonTargets,
	],
	onClick: (id) => flyMode.select(id),
	isActive: () => flyMode.isActive(),
	selectedId: () => flyMode.selectedId(),
});
const clock = new THREE.Clock();

// cleanup on unload
window.addEventListener('beforeunload', () => {
	renderer.dispose();
	composer.dispose();
	starfield.geometry.dispose();
	starfield.material.dispose();
});

onWindowResize();

// ---------------------
// main animation loop
// ---------------------
const simDateEl = document.getElementById('sim-date');
const simDateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
let shownSimDay = -1;

/** show the simulated date in fly mode, rewriting it only when the day changes */
function updateSimDate() {
	const day = Math.floor(simDays);
	if (day === shownSimDay || !simDateEl) return;
	shownSimDay = day;
	const date = new Date(SIM_START.getTime() + day * 86400000);
	const label = day === 0 ? 'today' : `+${day.toLocaleString()} ${day === 1 ? 'day' : 'days'}`;
	simDateEl.innerHTML = `<strong>${simDateFormat.format(date)}</strong> · ${label} · 1 day per second`;
}

function animate() {
	requestAnimationFrame(animate);

	// cap the step so a backgrounded tab doesn't jump on return
	const dt = Math.min(clock.getDelta(), 0.1);

	// advance rotation and orbit for all created bodies
	for (const obj of bodyObjects.values()) {
		// use cached data reference instead of searching BODIES array
		const data = obj.data;

		// rotation and orbital period are both in days
		const dayLength = data.rotationDays;
		const yearLength = data.orbitalDays;

		// advance rotation for all bodies; orbital advance only when yearLength != null
		advanceRotationAndOrbit(obj, dayLength, yearLength, dt);
	}

	simDays += ORBIT_DAYS_PER_SECOND * dt;
	updateSimDate();

	for (const obj of bodyObjects.values()) obj.ringShadows?.update();
	belts.update(dt);
	updateShownSystems();
	moons.update(dt, shownSystems);

	// move the fly-mode camera after the bodies, so a followed body is tracked
	// at its position for this frame
	flyMode.update(dt);
	bodyLabels.update();

	starfield.position.copy(camera.position);

	// sun pulse
	const t = performance.now() / 1000;
	const p = 0.5 * (1 + Math.sin(2 * Math.PI * FLARE_PULSE_FREQ * t));

	flareSprite.material.opacity = FLARE_BASE_OPACITY + (p - 0.5) * FLARE_PULSE_AMPL;
	// move the halo from the sun's centre to just in front of its surface, shrunk
	// so it looks the same size from there. the gap is 5% of the way to the camera:
	// depth gets coarser with distance, and with a fixed gap the sun's surface
	// poked through the halo from far away as a dark circle
	const sunRadius = bodyObjects.get('sun').body.geometry.parameters.radius;
	const sunDistance = camera.position.length();
	const nearer = Math.min(sunRadius + 0.05 * (sunDistance - sunRadius), sunDistance * 0.9);
	flareSprite.position.copy(camera.position).multiplyScalar(nearer / sunDistance);
	const s = FLARE_BASE_SCALE * (1 + (p - 0.5) * FLARE_PULSE_AMPL) * (sunDistance - nearer) / sunDistance;
	flareSprite.scale.set(s, s, 1);

	sunLight.intensity = SUN_BASE_INTENSITY + (p - 0.5) * SUN_PULSE_AMPL;

	composer.render();
}

animate();
// expose scene internals for local debugging only (stripped from production builds)
if (import.meta.env.DEV) window.__three = { scene, camera, bodyObjects, moons, flyMode, composer, bloomPass };
