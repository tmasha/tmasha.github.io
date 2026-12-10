import * as THREE from 'three';
import { loadColorMap } from './performance.js';
import { applyGenericMap } from './genericMap.js';

// ---------------------
// moons: each orbits its planet in the planet's equatorial plane (or the
// ecliptic, for Earth's Moon), keeping one face toward it
// ---------------------
const ORBIT_SEGMENTS = 128;
const ORBIT_COLOR = 0x818cf8;
const ORBIT_OPACITY = 0.3;  // moon orbit lines, while their planet is focused
const ORBIT_FADE_RATE = 6;  // how quickly moon orbit lines fade in and out
const BARYCENTRE_CLEARANCE = 1.15; // a binary's shared centre sits at least this many planet radii out

/**
 * orbit distance in the scene. true distances would put most moons inside
 * their (enlarged) planets, so the gap between planet surface and moon is
 * compressed by a square root, like body sizes: order is kept, and the Moon
 * still sits ~60 Earth radii out in real terms
 * @param {number} distKm - true orbit radius
 * @param {number} parentRadiusKm - true radius of the planet
 * @param {number} parentRadius - the planet's radius in the scene
 */
function sceneDistance(distKm, parentRadiusKm, parentRadius) {
	return parentRadius * (1 + Math.sqrt(Math.max(0, distKm / parentRadiusKm - 1)));
}

/** a faint circle of the given radius in the local x-z plane */
function createOrbitLine(radius) {
	const points = [];
	for (let i = 0; i < ORBIT_SEGMENTS; i++) {
		const a = (i / ORBIT_SEGMENTS) * Math.PI * 2;
		points.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
	}
	const material = new THREE.LineBasicMaterial({ color: ORBIT_COLOR, transparent: true, opacity: 0, depthWrite: false });
	const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), material);
	line.visible = false;
	return line;
}

/**
 * build every moon and attach it to its planet
 * @param {Object} opts
 * @param {Array<import('./data/moons.js').MoonData>} opts.moons
 * @param {Map<string, Object>} opts.bodyObjects - planets by id, as built in main.js
 * @param {(km: number) => number} opts.scaleRadius - true radius to scene radius
 * @param {number} opts.anisotropy - texture anisotropy
 * @returns {{
 *   objects: Map<string, {mesh: THREE.Mesh, data: Object}>,
 *   reach: Map<string, number>,
 *   update: (dt: number, date: Date, days: number, shown: Set<string>) => void,
 * }} reach: each planet's outermost moon orbit radius, by planet id
 */
export function createMoons({ moons, bodyObjects, scaleRadius, anisotropy }) {
	// moon maps load the first time their planet's system is on show, not all
	// at once: most visits never go near most moons
	const unloadedMaps = new Map(); // planet id -> [{ material, path }]
	const objects = new Map();
	const systems = []; // { parent, lines: [] } for fading orbit lines per planet
	const orbiting = []; // { pivot, phase, radsPerDay }
	const tumbleStart = new Map(); // mesh -> its starting angles
	let ourMoon = null; // { node, pivot, frame, parent }: placed from its real elements
	const tumbling = []; // meshes of moons that spin chaotically
	const reach = new Map(); // planet id -> outermost moon orbit radius
	const binaries = []; // { planet, frame, moon, offset }: planets circling a centre they share with a moon

	for (const m of moons) {
		const parent = bodyObjects.get(m.parent);
		if (!parent) continue;

		// frame: rides along with the planet but doesn't spin with it. it
		// carries the planet's axial tilt, so its x-z plane is the equator
		let frame = parent.moonFrame;
		if (!frame) {
			frame = new THREE.Object3D();
			frame.position.copy(parent.body.position);
			frame.rotation.x = parent.body.rotation.x;
			parent.pivot.add(frame);
			parent.moonFrame = frame;
			// the ecliptic frame drops the tilt, for moons like ours
			parent.eclipticFrame = new THREE.Object3D();
			parent.eclipticFrame.position.copy(parent.body.position);
			parent.pivot.add(parent.eclipticFrame);
			systems.push({ parent: m.parent, lines: [] });
		}
		const base = m.plane === 'ecliptic' ? parent.eclipticFrame : frame;

		// orbit plane: turned to a random node, then tilted by the inclination
		const node = new THREE.Object3D();
		node.rotation.y = Math.random() * Math.PI * 2;
		const plane = new THREE.Object3D();
		plane.rotation.x = THREE.MathUtils.degToRad(m.inclinationDeg);
		node.add(plane);
		base.add(node);

		const parentRadius = parent.body.geometry.parameters.radius;
		const distance = sceneDistance(m.distKm, parent.data.radiusKm, parentRadius);
		reach.set(m.parent, Math.max(reach.get(m.parent) ?? 0, distance));
		const system = systems.find(s => s.parent === m.parent);
		// a binary pair circles a shared centre, which stays on the planet's
		// orbit: the moon circles it, and the planet does too, on the far side.
		// the centre takes its true share of the (compressed) gap between them,
		// so the lighter moon swings wider, but stays just outside the planet,
		// as the real one does; it never goes further out than its true
		// distance in planet radii
		const trueOffset = parentRadius * (m.barycentreKm ?? 0) / parent.data.radiusKm;
		const offset = m.barycentreKm
			? Math.min(trueOffset, Math.max(distance * m.barycentreKm / m.distKm, parentRadius * BARYCENTRE_CLEARANCE))
			: 0;
		const line = createOrbitLine(distance - offset);
		plane.add(line);
		system.lines.push(line);
		if (offset) {
			const planetLine = createOrbitLine(offset);
			plane.add(planetLine);
			system.lines.push(planetLine);
		}

		// the moon sits on a rotating arm, so it always faces its planet
		const pivot = new THREE.Object3D();
		pivot.rotation.y = Math.random() * Math.PI * 2;
		plane.add(pivot);

		const material = new THREE.MeshStandardMaterial({ color: m.color, roughness: 1, metalness: 0 });
		if (m.map) {
			const list = unloadedMaps.get(m.parent) ?? [];
			list.push({ material, path: `assets/maps/moons/${m.parent}/${m.id}.jpg` });
			unloadedMaps.set(m.parent, list);
		} else {
			// never mapped: a generic surface, tinted to its measured colour
			const list = unloadedMaps.get(m.parent) ?? [];
			list.push({ material, color: m.color });
			unloadedMaps.set(m.parent, list);
		}
		const mesh = new THREE.Mesh(new THREE.SphereGeometry(scaleRadius(m.radiusKm), 32, 16), material);
		mesh.position.set(distance - offset, 0, 0);
		// a lumpy moon: stretch the sphere to its true proportions
		if (m.semiAxesKm) {
			const [longest, spinAxis, middle] = m.semiAxesKm.map(km => km / m.radiusKm);
			mesh.scale.set(longest, spinAxis, middle);
		}
		// face the planet: the texture's prime meridian points back along the arm
		mesh.rotation.y = Math.PI;
		if (m.tumbles) {
			tumbleStart.set(mesh, [0, 1, 2].map(() => Math.random() * Math.PI * 2));
			tumbling.push(mesh);
		}
		pivot.add(mesh);

		// moons orbit the way their planet spins; an inclination over 90°
		// flips the plane, which makes the orbit retrograde
		const spin = Math.sign(parent.data.rotationDays) || 1;
		if (m.id === 'moon') ourMoon = { node, pivot, frame: base, parent };
		else orbiting.push({ pivot, phase: pivot.rotation.y, radsPerDay: spin * (Math.PI * 2) / m.orbitalDays });
		objects.set(m.id, { mesh, data: m });
		if (offset) binaries.push({ planet: parent.body, frame: base, moon: mesh, offset });
	}

	const moonPos = new THREE.Vector3();
	const centrePos = new THREE.Vector3();
	const away = new THREE.Vector3();

	/**
	 * put each binary planet opposite its moon, the right distance from their
	 * shared centre, and turn it so the same face always looks at the moon
	 * (Pluto and Charon are locked face to face)
	 */
	function placeBinaries() {
		for (const { planet, frame, moon, offset } of binaries) {
			moon.updateWorldMatrix(true, false);
			moon.getWorldPosition(moonPos);
			frame.getWorldPosition(centrePos);
			away.subVectors(centrePos, moonPos).normalize().multiplyScalar(offset * frame.getWorldScale(away.clone()).x);
			planet.position.copy(planet.parent.worldToLocal(centrePos.add(away)));
			// the moon's direction in the planet's equatorial frame gives the spin
			// angle; the texture's prime meridian (the sub-Charon side) faces +x
			const local = frame.worldToLocal(moonPos);
			planet.rotation.y = Math.atan2(-local.z, local.x);
		}
	}

	/**
	 * put our Moon where it really is, from its mean orbit plus the largest
	 * correction to its longitude (good to about a degree), so its phase in
	 * the scene is the real one. its frame turns with Earth's orbit, so the
	 * node is set against the frame's own heading each time
	 */
	function placeOurMoon(date) {
		if (!ourMoon) return;
		const d = date.getTime() / 86400000 + 2440587.5 - 2451545.0; // days from J2000
		const node = 125.045 - 0.0529538 * d; // longitude of the ascending node
		const fromNode = 93.272 + 13.2293505 * d; // mean argument of latitude
		const anomaly = 134.963 + 13.0649929 * d;
		const DEG = Math.PI / 180;
		const { parent } = ourMoon;
		const heading = parent.node.rotation.y + parent.pivot.rotation.y;
		ourMoon.node.rotation.y = node * DEG - heading;
		ourMoon.pivot.rotation.y = (fromNode + 6.289 * Math.sin(anomaly * DEG)) * DEG;
	}

	/**
	 * put the moons where they are on the clock's date, and fade orbit lines
	 * in for the systems on show
	 * @param {number} dt - real seconds since the last frame (for the fades)
	 * @param {Date} date - the simulated date
	 * @param {number} days - simulated days since the clock started
	 * @param {Set<string>} shown - ids of the planets whose moons are on show
	 */
	function update(dt, date, days, shown) {
		for (const parent of shown) {
			const list = unloadedMaps.get(parent);
			if (!list) continue;
			unloadedMaps.delete(parent);
			for (const { material, path, color } of list) {
				if (!path) {
					applyGenericMap(material, color, anisotropy);
					continue;
				}
				// keep the plain colour until the map arrives, so nothing flashes black or white
				loadColorMap(path, anisotropy, (map) => {
					material.map = map;
					material.color.set(0xffffff);
					material.needsUpdate = true;
				});
			}
		}
		for (const o of orbiting) o.pivot.rotation.y = o.phase + o.radsPerDay * days;
		placeOurMoon(date);
		// a tumbling moon turns about all three axes at unrelated rates, so its
		// spin never settles: about once every 13 days, like Hyperion's
		for (const mesh of tumbling) {
			const [x, y, z] = tumbleStart.get(mesh);
			mesh.rotation.set(x + (Math.PI * 2 / 19) * days, y + (Math.PI * 2 / 13) * days, z + (Math.PI * 2 / 31) * days);
		}
		placeBinaries();

		const k = 1 - Math.exp(-ORBIT_FADE_RATE * dt);
		for (const s of systems) {
			const target = shown.has(s.parent) ? ORBIT_OPACITY : 0;
			for (const line of s.lines) {
				const mat = line.material;
				mat.opacity += (target - mat.opacity) * k;
				line.visible = mat.opacity > 0.005;
			}
		}
	}

	return { objects, reach, update };
}
