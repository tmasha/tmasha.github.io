import * as THREE from 'three';
import { loadColorMap, MAX_ANISOTROPY } from './performance.js';

// ---------------------
// generic surface: bodies that no spacecraft has mapped share one made-up
// surface, drawn in grey and tinted to each body's own measured colour, so
// they have some relief without pretending to show the real thing. each body
// turns the map to its own longitude, so no two look alike side by side
// ---------------------

/** the shared surface; not a map of any real body */
export const GENERIC_MAP_PATH = 'assets/maps/generic/surface.jpg';

/** the grey version of the map, made once, with its mean brightness */
let grey = null;
/** callbacks waiting for the grey version */
const waiting = [];
let requested = false;

/** the grey map's average brightness, in linear light, before tinting */
const TARGET_MEAN = 0.5;

/**
 * turn a loaded map grey and even out its brightness, so its average sits at
 * TARGET_MEAN however light or dark the original was; a tint scaled by
 * 1 / mean then brings the average back to the body's own colour without
 * blowing out the bright spots
 * @param {HTMLImageElement|HTMLCanvasElement} image - the loaded map
 * @returns {{ canvas: HTMLCanvasElement, mean: number }}
 */
function toGrey(image) {
	const canvas = document.createElement('canvas');
	canvas.width = image.width;
	canvas.height = image.height;
	const ctx = canvas.getContext('2d', { willReadFrequently: true });
	ctx.drawImage(image, 0, 0);
	const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
	const d = pixels.data;
	const count = d.length / 4;

	// Rec. 709 luma of each pixel, in linear light
	const lum = new Float32Array(count);
	let sum = 0;
	for (let i = 0; i < count; i++) {
		const j = i * 4;
		lum[i] = 0.2126 * srgbToLinear(d[j] / 255) + 0.7152 * srgbToLinear(d[j + 1] / 255) + 0.0722 * srgbToLinear(d[j + 2] / 255);
		sum += lum[i];
	}
	const scale = TARGET_MEAN / Math.max(1e-3, sum / count);

	let mean = 0;
	for (let i = 0; i < count; i++) {
		const y = Math.min(1, lum[i] * scale);
		mean += y;
		const j = i * 4;
		d[j] = d[j + 1] = d[j + 2] = Math.round(linearToSrgb(y) * 255);
	}
	ctx.putImageData(pixels, 0, 0);
	return { canvas, mean: mean / count };
}

/** linear light (0–1) to an sRGB value */
function linearToSrgb(c) {
	return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
}

/** sRGB value (0–1) to linear light */
function srgbToLinear(c) {
	return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** load the map once, then hand its grey version to everyone waiting */
function whenGrey(callback) {
	if (grey) return callback(grey);
	waiting.push(callback);
	if (requested) return;
	requested = true;
	// if the map is missing, the bodies simply keep their plain colour
	loadColorMap(GENERIC_MAP_PATH, MAX_ANISOTROPY, (tex) => {
		grey = toGrey(tex.image);
		tex.dispose();
		for (const cb of waiting.splice(0)) cb(grey);
	});
}

/**
 * give a plain-coloured material the generic surface, tinted so its average
 * colour stays the body's measured colour. until the map arrives (or if it
 * never does) the material keeps its plain colour
 * @param {THREE.MeshStandardMaterial} material - the body's material
 * @param {number} color - the body's colour, as 0xrrggbb
 * @param {number} [anisotropy] - wanted anisotropy
 */
export function applyGenericMap(material, color, anisotropy = MAX_ANISOTROPY) {
	whenGrey(({ canvas, mean }) => {
		const map = new THREE.CanvasTexture(canvas);
		map.colorSpace = THREE.SRGBColorSpace;
		map.anisotropy = anisotropy;
		// each body shows the surface from its own longitude
		map.wrapS = THREE.RepeatWrapping;
		map.offset.x = Math.random();
		material.map = map;
		// the grey map darkens by its mean; scale the tint up to make that back
		material.color.set(color).multiplyScalar(1 / mean);
		material.needsUpdate = true;
	});
}
