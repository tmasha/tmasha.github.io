import * as THREE from 'three';

// ---------------------
// asteroid belt and Kuiper belt: thousands of small rocks, drawn as a few
// instanced meshes so they cost a handful of draw calls
// ---------------------
const KM_PER_AU = 149597870.7;
const BANDS = 6; // each belt is split into rings that orbit at their own speed
const DUST_PER_ROCK = 3; // faint dust points per rock, so the belt reads as a ring from afar

/**
 * @typedef {Object} BeltSpec
 * @property {number} count - number of rocks
 * @property {number} innerAu - inner edge, AU
 * @property {number} outerAu - outer edge, AU
 * @property {number} peakAu - most rocks sit near this distance, AU
 * @property {number} spreadDeg - typical inclination above or below the ecliptic, degrees
 * @property {[number, number]} size - smallest and largest rock radius, scene units
 * @property {number} color - rock colour
 * @property {number} dustOpacity - opacity of the dust points
 * @property {number} dustFade - dust beyond this distance from the camera fades out, scene units
 */

/** @type {Record<string, BeltSpec>} */
const BELTS = {
	// main asteroid belt, between Mars and Jupiter
	asteroid: { count: 2200, innerAu: 2.1, outerAu: 3.3, peakAu: 2.7, spreadDeg: 6, size: [0.03, 0.2], color: 0x8a847c, dustOpacity: 0.3, dustFade: 90 },
	// Kuiper belt, beyond Neptune: most objects in the classical belt near 44 AU
	kuiper: { count: 4000, innerAu: 30, outerAu: 55, peakAu: 44, spreadDeg: 9, size: [0.15, 0.8], color: 0x9a9ca3, dustOpacity: 0.3, dustFade: 500 },
};

/** standard normal sample (Box-Muller) */
function gaussian() {
	const u = 1 - Math.random();
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}

/**
 * distance from the sun, clustered around the peak and clipped to the belt's edges
 * @param {BeltSpec} spec
 */
function sampleDistanceAu(spec) {
	const sigma = (spec.outerAu - spec.innerAu) / 4;
	let r;
	do {
		r = spec.peakAu + gaussian() * sigma;
	} while (r < spec.innerAu || r > spec.outerAu);
	return r;
}

/**
 * a random point on a belt at the given distance, scattered above and below the ecliptic
 * @param {number} r - distance from the sun, scene units
 * @param {BeltSpec} spec
 * @param {THREE.Vector3} out
 */
function placeInBelt(r, spec, out) {
	const angle = Math.random() * Math.PI * 2;
	const tilt = THREE.MathUtils.degToRad(gaussian() * spec.spreadDeg);
	return out.set(Math.cos(angle) * r, Math.tan(tilt) * r * Math.random(), Math.sin(angle) * r);
}

/**
 * a lumpy, rock-like shape: an icosphere pushed in and out by a few overlapping
 * smooth waves, so it reads as one irregular boulder rather than a faceted gem.
 * normals are averaged across the texture seam so the shading stays smooth
 */
function createRockGeometry() {
	// 80 faces: rocks are a few pixels across at most, so finer detail (320
	// faces, at 6,000+ rocks) was millions of triangles a frame for nothing
	const geom = new THREE.IcosahedronGeometry(1, 1);
	const pos = geom.attributes.position;
	const waves = Array.from({ length: 5 }, () => ({
		dir: new THREE.Vector3().randomDirection(),
		freq: 1.5 + Math.random() * 2.5,
		phase: Math.random() * Math.PI * 2,
		amp: 0.06 + Math.random() * 0.08,
	}));
	const v = new THREE.Vector3();
	for (let i = 0; i < pos.count; i++) {
		v.fromBufferAttribute(pos, i);
		let r = 1;
		for (const w of waves) r += w.amp * Math.sin(v.dot(w.dir) * w.freq + w.phase);
		v.multiplyScalar(r);
		pos.setXYZ(i, v.x, v.y, v.z);
	}

	// smooth normals: average the face normals of every copy of each corner
	geom.computeVertexNormals();
	const normal = geom.attributes.normal;
	const sums = new Map();
	const keyOf = (i) => `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
	for (let i = 0; i < pos.count; i++) {
		const key = keyOf(i);
		const sum = sums.get(key) ?? sums.set(key, new THREE.Vector3()).get(key);
		sum.x += normal.getX(i); sum.y += normal.getY(i); sum.z += normal.getZ(i);
	}
	for (let i = 0; i < pos.count; i++) {
		const n = sums.get(keyOf(i)).clone().normalize();
		normal.setXYZ(i, n.x, n.y, n.z);
	}
	return geom;
}

/**
 * dim each dust point by its own distance from the camera. dust nearby shows
 * as specks; the far side of a belt, which would otherwise pile up along the
 * line of sight into a bright band, fades away
 * @param {THREE.PointsMaterial} material
 * @param {number} fadeDistance - full strength within this distance, scene units
 */
function fadeWithDistance(material, fadeDistance) {
	material.onBeforeCompile = (shader) => {
		shader.uniforms.fadeDistance = { value: fadeDistance };
		shader.vertexShader = shader.vertexShader
			.replace('void main() {', 'uniform float fadeDistance;\nvarying float vFade;\nvoid main() {')
			.replace('#include <project_vertex>', `#include <project_vertex>
				float near = clamp( fadeDistance / -mvPosition.z, 0.0, 1.0 );
				vFade = near * near;`);
		shader.fragmentShader = shader.fragmentShader
			.replace('void main() {', 'varying float vFade;\nvoid main() {')
			.replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.a *= vFade;');
	};
}

/**
 * build both belts and add them to the scene
 * @param {Object} opts
 * @param {THREE.Scene} opts.scene
 * @param {number} opts.distanceScale - scene units per km
 * @param {number} opts.daysPerSecond - simulated Earth days per real second
 * @param {number} [opts.density] - share of the rocks to draw, 0 to 1, for lighter devices
 * @returns {{ update: (dt: number) => void }}
 */
export function createBelts({ scene, distanceScale, daysPerSecond, density = 1 }) {
	const unitsPerAu = KM_PER_AU * distanceScale;
	const geometry = createRockGeometry();
	const bands = []; // { group, radsPerDay }

	const matrix = new THREE.Matrix4();
	const position = new THREE.Vector3();
	const rotation = new THREE.Quaternion();
	const euler = new THREE.Euler();
	const scale = new THREE.Vector3();

	for (const spec of Object.values(BELTS)) {
		// plain grey rock
		const material = new THREE.MeshStandardMaterial({
			color: spec.color,
			roughness: 1,
			metalness: 0,
		});
		// fixed pixel size, so far-off dust stays a faint speck rather than vanishing
		const dustMaterial = new THREE.PointsMaterial({
			color: spec.color,
			size: 1.5,
			sizeAttenuation: false,
			transparent: true,
			opacity: spec.dustOpacity,
			depthWrite: false,
		});
		fadeWithDistance(dustMaterial, spec.dustFade);

		// sort rocks into bands by distance, so inner rocks can lap outer ones
		const width = (spec.outerAu - spec.innerAu) / BANDS;
		const byBand = Array.from({ length: BANDS }, () => []);
		const count = Math.round(spec.count * density);
		for (let i = 0; i < count; i++) {
			const au = sampleDistanceAu(spec);
			byBand[Math.min(BANDS - 1, Math.floor((au - spec.innerAu) / width))].push(au);
		}

		byBand.forEach((distances, b) => {
			if (distances.length === 0) return;
			// rocks and dust in a band orbit together
			const group = new THREE.Group();
			const mesh = new THREE.InstancedMesh(geometry, material, distances.length);
			const dust = new Float32Array(distances.length * DUST_PER_ROCK * 3);
			distances.forEach((au, i) => {
				const r = au * unitsPerAu;
				for (let d = 0; d < DUST_PER_ROCK; d++) {
					// dust spreads across the band, not only where the rocks are
					const dustAu = spec.innerAu + (b + Math.random()) * width;
					placeInBelt(dustAu * unitsPerAu, spec, position).toArray(dust, (i * DUST_PER_ROCK + d) * 3);
				}
				placeInBelt(r, spec, position);
				euler.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
				rotation.setFromEuler(euler);
				// most rocks small, a few large; stretched unevenly so no two look alike
				const size = THREE.MathUtils.lerp(spec.size[0], spec.size[1], Math.pow(Math.random(), 3));
				scale.set(size * (0.7 + Math.random() * 0.6), size * (0.6 + Math.random() * 0.4), size * (0.7 + Math.random() * 0.6));
				matrix.compose(position, rotation, scale);
				mesh.setMatrixAt(i, matrix);
			});
			mesh.instanceMatrix.needsUpdate = true;
			// bounds for the whole ring, so it isn't culled while the camera is inside it
			mesh.computeBoundingSphere();
			const dustGeometry = new THREE.BufferGeometry();
			dustGeometry.setAttribute('position', new THREE.BufferAttribute(dust, 3));
			group.add(mesh, new THREE.Points(dustGeometry, dustMaterial));
			group.rotation.y = Math.random() * Math.PI * 2;
			scene.add(group);

			// Kepler's third law: period in years = (distance in AU)^1.5
			const midAu = spec.innerAu + (b + 0.5) * width;
			bands.push({ group, radsPerDay: (Math.PI * 2) / (365.25 * Math.pow(midAu, 1.5)) });
		});
	}

	/**
	 * advance each band along its orbit
	 * @param {number} dt - seconds since the last frame
	 */
	function update(dt) {
		for (const band of bands) band.group.rotation.y += band.radsPerDay * daysPerSecond * dt;
	}

	return { update };
}
