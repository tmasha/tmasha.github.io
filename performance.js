import * as THREE from 'three';

// ---------------------
// performance: one guess at how capable the device is, and the limits that
// follow from it, so phones and older laptops get a lighter scene
// ---------------------

/**
 * a phone or tablet (touch is the main input), or a device that reports little
 * memory or few cores. browsers that don't report memory (Safari, Firefox)
 * are judged on the other two
 */
export const LOW_POWER = (() => {
	const touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
	const memory = navigator.deviceMemory ?? 8;
	const cores = navigator.hardwareConcurrency ?? 8;
	return touch || memory <= 4 || cores <= 4;
})();

/** sharper than this costs a lot of drawing (and the bloom pass) for little gain */
export const MAX_PIXEL_RATIO = LOW_POWER ? 1.5 : 2;

/** widest texture uploaded to the GPU; larger maps are scaled down as they load */
export const MAX_TEXTURE_WIDTH = LOW_POWER ? 2048 : 4096;

/** how sharply textures are filtered at grazing angles; 16 is costly and rarely visible */
export const MAX_ANISOTROPY = LOW_POWER ? 4 : 8;

/** share of the belt rocks drawn */
export const BELT_DENSITY = LOW_POWER ? 0.5 : 1;

const loader = new THREE.TextureLoader();

/**
 * load a colour map (authored in sRGB), scaled down if it is wider than the
 * device's limit. a 4096 map takes ~45 MB of GPU memory with mipmaps; at 2048
 * it takes a quarter of that
 * @param {string} path - texture path
 * @param {number} [anisotropy] - wanted anisotropy, capped to the device's limit
 * @param {(tex: THREE.Texture) => void} [onLoad] - called once the map is ready
 * @returns {THREE.Texture} the loading texture
 */
export function loadColorMap(path, anisotropy = MAX_ANISOTROPY, onLoad) {
	const tex = loader.load(path, (t) => {
		shrinkToLimit(t);
		onLoad?.(t);
	});
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = Math.min(anisotropy, MAX_ANISOTROPY);
	return tex;
}

/** scale a loaded texture's image down to the device's width limit, if over it */
function shrinkToLimit(t) {
	const img = t.image;
	if (img.width <= MAX_TEXTURE_WIDTH) return;
	const scale = MAX_TEXTURE_WIDTH / img.width;
	const canvas = document.createElement('canvas');
	canvas.width = MAX_TEXTURE_WIDTH;
	canvas.height = Math.max(1, Math.round(img.height * scale));
	canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
	t.image = canvas;
	t.needsUpdate = true;
}
