// ---------------------
// ephemeris: where each planet and dwarf planet really is on a given date.
// within its tilted orbit plane, a body is placed by its angle from the
// ascending node (the argument of latitude) and its distance from the Sun
// ---------------------

const DEG = Math.PI / 180;
const J2000 = 2451545.0; // Julian date of 2000 Jan 1, 12:00 TT
const GAUSS = 0.9856076686; // mean motion of a 1 AU orbit, degrees per day

/**
 * planets and Pluto: JPL's "Approximate Positions of the Planets" (E. M.
 * Standish), elements at J2000 and their change per Julian century, good to
 * well under a degree from 1800 to 2050.
 * [e, e/cy, mean longitude L, L/cy, longitude of perihelion, /cy, node, node/cy]
 * https://ssd.jpl.nasa.gov/planets/approx_pos.html
 */
const PLANETS = {
	mercury: [0.20563593, 0.00001906, 252.25032350, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081],
	venus: [0.00677672, -0.00004107, 181.97909950, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418],
	earth: [0.01671123, -0.00004392, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0, 0],
	mars: [0.09339410, 0.00007882, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343],
	jupiter: [0.04838624, -0.00013253, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106],
	saturn: [0.05386179, -0.00050991, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794],
	uranus: [0.04725744, -0.00004397, 313.23810451, 428.48202785, 170.95427630, 0.40805281, 74.01692503, 0.04240589],
	neptune: [0.00859048, 0.00005105, -55.12002969, 218.45945325, 44.96476227, -0.32241464, 131.78422574, -0.00508664],
	pluto: [0.24882730, 0.00005170, 238.92903833, 145.20780515, 224.06891629, -0.04062942, 110.30393684, -0.01183482],
};

/** the same table's semi-major axes, in AU (they barely change) */
const PLANET_AXES = {
	mercury: 0.38709927, venus: 0.72333566, earth: 1.00000261, mars: 1.52371034, jupiter: 5.20288700,
	saturn: 9.53667594, uranus: 19.18916464, neptune: 30.06992276, pluto: 39.48211675,
};

/**
 * the other dwarf planets: [e, argument of perihelion, ascending node, mean
 * anomaly at epoch, epoch as a Julian date, mean motion in degrees per day,
 * semi-major axis in AU]. Ceres, Haumea and Eris from JPL's Small-Body
 * Database, Makemake from its Wikipedia entry; Quaoar, Sedna and Orcus from
 * the Paris Observatory's Lucky Star orbit fits (NIMA), Gonggong from its
 * Wikipedia entry. they move slowly (Ceres aside), so these stay good for years
 */
const SMALL_BODIES = {
	ceres: [0.0796, 73.29, 80.25, 274.42, 2461200.5, 360 / 1680.0, 2.767],
	haumea: [0.19444, 240.7, 121.8, 223.2, 2461200.5, 360 / (284.0 * 365.25), 43.12],
	makemake: [0.162, 297.2, 79.6, 170.497, 2461000.5, 11.57 / 3600, 45.43],
	eris: [0.4361, 151.64, 35.95, 211.03, 2460800.5, 0.00175206, 67.86],
	quaoar: [0.036646104, 163.783746, 189.005210, 290.969056, 2460800.5, GAUSS / Math.pow(43.163010, 1.5), 43.163010],
	orcus: [0.223146340, 73.796622, 268.386134, 187.218035, 2460800.5, GAUSS / Math.pow(39.288978, 1.5), 39.288978],
	gonggong: [0.50426, 206.6442, 336.8401, 111.384, 2461200.5, GAUSS / Math.pow(67.0, 1.5), 67.0],
	// Sedna's distance at its closest (~76 AU, in 2075-76) fixes this orbit's
	// size from the fit's eccentricity
	sedna: [0.861812959, 310.875575, 144.394633, 358.594474, 2460600.5, GAUSS / Math.pow(551, 1.5), 551],
};

/** a JavaScript Date as a Julian date */
export const julianDate = (date) => date.getTime() / 86400000 + 2440587.5;

/** true anomaly (radians) from mean anomaly (radians), by Newton's method on Kepler's equation */
function trueAnomaly(M, e) {
	let E = M;
	for (let k = 0; k < 20; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
	return 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
}

/**
 * where a body is in its orbit on a date. angles are measured from the node
 * the scene's orbit is turned to. that node can differ a little from the one
 * in these elements (for Earth, whose orbit isn't tilted, the node is
 * arbitrary: bodies.js uses -11.26°, these elements 0°), and measuring from
 * the scene's node keeps the body at its true longitude either way
 * @param {string} id - body id from bodies.js
 * @param {Date} date
 * @param {number} [sceneNodeDeg] - the ascending node the scene uses for this orbit
 * @returns {{angle: number, distanceAu: number, a: number, e: number, perihelion: number}|null}
 *   angle: from the node, in radians; distanceAu: from the Sun; a, e: the
 *   orbit's size (AU) and shape; perihelion: the closest point's angle from
 *   the node, in radians. null for a body with no elements here
 */
export function orbitState(id, date, sceneNodeDeg = 0) {
	const jd = julianDate(date);
	let e, a, node, perihelionFromNode, M;
	if (PLANETS[id]) {
		const [e0, de, L0, dL, w0, dw, node0, dnode] = PLANETS[id];
		const T = (jd - J2000) / 36525;
		e = e0 + de * T;
		a = PLANET_AXES[id];
		const perihelion = w0 + dw * T;
		node = node0 + dnode * T;
		M = (L0 + dL * T - perihelion) * DEG;
		perihelionFromNode = perihelion - node;
	} else if (SMALL_BODIES[id]) {
		const [e0, argPerihelion, node0, M0, epoch, n, a0] = SMALL_BODIES[id];
		e = e0;
		a = a0;
		node = node0;
		M = (M0 + n * (jd - epoch)) * DEG;
		perihelionFromNode = argPerihelion;
	} else {
		return null;
	}
	const nu = trueAnomaly(M, e);
	const perihelion = (perihelionFromNode + node - sceneNodeDeg) * DEG;
	return {
		angle: perihelion + nu,
		distanceAu: (a * (1 - e * e)) / (1 + e * Math.cos(nu)),
		a,
		e,
		perihelion,
	};
}

/** how far along its orbit a body is on a date: orbitState's angle, or null */
export function orbitAngle(id, date, sceneNodeDeg = 0) {
	return orbitState(id, date, sceneNodeDeg)?.angle ?? null;
}
