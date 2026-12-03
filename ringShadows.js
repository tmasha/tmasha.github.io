import * as THREE from 'three';

// ---------------------
// ring shadows: the planet shades its rings, and the rings shade the planet.
// shadow maps are off in this scene (planets must never shadow each other), so
// both are worked out per pixel from the geometry: a ray from the pixel toward
// the sun, tested against the planet's sphere or the ring's plane
// ---------------------
const PLANET_SHADOW = 0.04; // light left in the planet's shadow on the rings
const RING_SHADOW = 0.85;   // how dark the densest ring gets on the planet

/**
 * radial texture coordinates for a ring: u runs from the inner edge (0) to the
 * outer edge (1), so a ring texture is a single strip across the ring's width
 * @param {THREE.RingGeometry} geometry
 * @param {number} inner - inner radius
 * @param {number} outer - outer radius
 */
export function useRadialUVs(geometry, inner, outer) {
	const pos = geometry.attributes.position;
	const uv = geometry.attributes.uv;
	const v = new THREE.Vector3();
	for (let i = 0; i < pos.count; i++) {
		v.fromBufferAttribute(pos, i);
		uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5);
	}
	uv.needsUpdate = true;
}

/** pass the world position of each fragment to the fragment shader */
function addWorldPosition(shader) {
	shader.vertexShader = shader.vertexShader
		.replace('void main() {', 'varying vec3 vRingWorldPos;\nvoid main() {')
		.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
			vRingWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;`);
}

/**
 * shade a planet's rings and the planet itself with each other's shadows.
 * the sun sits at the world origin
 * @param {THREE.Mesh} planet - sphere mesh; its material is a MeshStandardMaterial
 * @param {THREE.Mesh} ring - ring mesh, a child of the planet, with radial UVs
 * @param {THREE.Texture} ringTexture - the ring's colour and opacity strip
 * @param {number} inner - ring inner radius, in the planet's local units
 * @param {number} outer - ring outer radius, in the planet's local units
 * @returns {{ update: () => void }} call once a frame, after the planet moves
 */
export function addRingShadows(planet, ring, ringTexture, inner, outer) {
	const uniforms = {
		planetCenter: { value: new THREE.Vector3() },
		planetRadius: { value: planet.geometry.parameters.radius },
		ringNormal: { value: new THREE.Vector3(0, 1, 0) },
		ringInner: { value: inner },
		ringOuter: { value: outer },
		ringShadowMap: { value: ringTexture },
	};

	// the planet's shadow on the rings: does the way to the sun pass through the planet?
	ring.material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms);
		addWorldPosition(shader);
		shader.fragmentShader = shader.fragmentShader
			.replace('void main() {', `uniform vec3 planetCenter;
				uniform float planetRadius;
				varying vec3 vRingWorldPos;
				void main() {`)
			.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
				vec3 toSun = normalize( -vRingWorldPos );
				vec3 fromCenter = vRingWorldPos - planetCenter;
				float along = dot( fromCenter, toSun );
				// closest the sun-ray comes to the planet's centre, if the planet is sunward
				float miss = length( fromCenter - along * toSun );
				float lit = along < 0.0 ? smoothstep( planetRadius * 0.98, planetRadius * 1.02, miss ) : 1.0;
				reflectedLight.directDiffuse *= mix( ${PLANET_SHADOW}, 1.0, lit );
				totalEmissiveRadiance *= mix( 0.3, 1.0, lit );`);
	};

	// the rings' shadow on the planet: does the way to the sun cross the ring plane
	// inside the rings? if so, dim by how opaque the ring is there
	planet.material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms);
		addWorldPosition(shader);
		shader.fragmentShader = shader.fragmentShader
			.replace('void main() {', `uniform vec3 planetCenter;
				uniform vec3 ringNormal;
				uniform float ringInner;
				uniform float ringOuter;
				uniform sampler2D ringShadowMap;
				varying vec3 vRingWorldPos;
				void main() {`)
			.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
				vec3 toSun = normalize( -vRingWorldPos );
				float facing = dot( toSun, ringNormal );
				if ( abs( facing ) > 1e-4 ) {
					float t = dot( planetCenter - vRingWorldPos, ringNormal ) / facing;
					if ( t > 0.0 ) {
						float r = length( vRingWorldPos + toSun * t - planetCenter );
						float u = ( r - ringInner ) / ( ringOuter - ringInner );
						if ( u > 0.0 && u < 1.0 ) {
							float opacity = texture2D( ringShadowMap, vec2( u, 0.5 ) ).a;
							reflectedLight.directDiffuse *= 1.0 - ${RING_SHADOW} * opacity;
						}
					}
				}`);
	};

	const scale = new THREE.Vector3();
	return {
		update() {
			planet.getWorldPosition(uniforms.planetCenter.value);
			// the rings lie in the ring mesh's local x-y plane
			uniforms.ringNormal.value.set(0, 0, 1).transformDirection(ring.matrixWorld);
			// radii in world units, in case the planet is ever scaled
			planet.getWorldScale(scale);
			uniforms.planetRadius.value = planet.geometry.parameters.radius * scale.x;
			uniforms.ringInner.value = inner * scale.x;
			uniforms.ringOuter.value = outer * scale.x;
		},
	};
}
