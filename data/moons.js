/**
 * major moons, with real data (NASA JPL planetary satellite mean elements)
 *
 * @typedef {Object} MoonData
 * @property {string} id
 * @property {string} name
 * @property {string} parent - id of the body it orbits, from bodies.js
 * @property {number} radiusKm - mean radius
 * @property {number} distKm - semi-major axis of its orbit around the parent
 * @property {number} orbitalDays - orbital period in Earth days
 * @property {number} inclinationDeg - orbit inclination to the parent's equator.
 *   over 90° means the moon orbits backwards (retrograde)
 * @property {'equator'|'ecliptic'} [plane] - what the inclination is measured
 *   from; the parent's equator unless set. Earth's Moon follows the ecliptic
 * @property {number} color - surface colour, used when there is no map
 * @property {boolean} [map] - true if it has a texture, at
 *   public/assets/maps/moons/<parent>/<id>.jpg; plain colour otherwise
 * @property {number} [barycentreKm] - for a moon heavy enough that its planet visibly
 *   circles their shared centre of mass: that centre's distance from the planet's centre
 * @property {number[]} [semiAxesKm] - for a lumpy moon: semi-axes in km, [longest, spin axis, middle]
 * @property {boolean} [tumbles] - spins chaotically instead of keeping one face to its planet
 *
 * every moon here is tidally locked: it turns once per orbit, keeping one face
 * toward its planet
 */
export const MOONS = [
	// Earth
	{ id: 'moon', name: 'Moon', parent: 'earth', radiusKm: 1737.4, distKm: 384399, orbitalDays: 27.321661, inclinationDeg: 5.145, plane: 'ecliptic', color: 0xaaaaaa, map: true },

	// Mars
	{ id: 'phobos', name: 'Phobos', parent: 'mars', radiusKm: 11.267, distKm: 9376, orbitalDays: 0.31891, inclinationDeg: 1.093, color: 0x7a6a5a, map: true, semiAxesKm: [13.0, 9.1, 11.4] },
	{ id: 'deimos', name: 'Deimos', parent: 'mars', radiusKm: 6.2, distKm: 23463.2, orbitalDays: 1.263, inclinationDeg: 0.93, color: 0x8a7a68, map: true, semiAxesKm: [7.8, 5.1, 6.0] },

	// Jupiter: the four Galilean moons
	{ id: 'io', name: 'Io', parent: 'jupiter', radiusKm: 1821.6, distKm: 421700, orbitalDays: 1.769138, inclinationDeg: 0.05, color: 0xd8c060, map: true },
	{ id: 'europa', name: 'Europa', parent: 'jupiter', radiusKm: 1560.8, distKm: 671034, orbitalDays: 3.551181, inclinationDeg: 0.47, color: 0xc8b89a, map: true },
	{ id: 'ganymede', name: 'Ganymede', parent: 'jupiter', radiusKm: 2634.1, distKm: 1070412, orbitalDays: 7.154553, inclinationDeg: 0.2, color: 0x9a8f82, map: true },
	{ id: 'callisto', name: 'Callisto', parent: 'jupiter', radiusKm: 2410.3, distKm: 1882709, orbitalDays: 16.689018, inclinationDeg: 0.192, color: 0x6a6058, map: true },

	// Saturn
	{ id: 'mimas', name: 'Mimas', parent: 'saturn', radiusKm: 198.2, distKm: 185539, orbitalDays: 0.942422, inclinationDeg: 1.574, color: 0xb0b0b0, map: true },
	{ id: 'enceladus', name: 'Enceladus', parent: 'saturn', radiusKm: 252.1, distKm: 237948, orbitalDays: 1.370218, inclinationDeg: 0.009, color: 0xf0f4f8, map: true },
	{ id: 'tethys', name: 'Tethys', parent: 'saturn', radiusKm: 531.1, distKm: 294619, orbitalDays: 1.887802, inclinationDeg: 1.12, color: 0xd8d8d8, map: true },
	{ id: 'dione', name: 'Dione', parent: 'saturn', radiusKm: 561.4, distKm: 377396, orbitalDays: 2.736915, inclinationDeg: 0.019, color: 0xc8c8c8, map: true },
	{ id: 'rhea', name: 'Rhea', parent: 'saturn', radiusKm: 763.8, distKm: 527108, orbitalDays: 4.518212, inclinationDeg: 0.345, color: 0xc0c0c0, map: true },
	{ id: 'titan', name: 'Titan', parent: 'saturn', radiusKm: 2574.73, distKm: 1221870, orbitalDays: 15.945, inclinationDeg: 0.349, color: 0xd8a050, map: true },
	// Hyperion: lumpy (360 × 266 × 205 km) and tumbling chaotically, not locked to Saturn
	{ id: 'hyperion', name: 'Hyperion', parent: 'saturn', radiusKm: 135, distKm: 1481009, orbitalDays: 21.276609, inclinationDeg: 0.43, color: 0xb59e80, semiAxesKm: [180, 102.5, 133], tumbles: true },
	{ id: 'iapetus', name: 'Iapetus', parent: 'saturn', radiusKm: 734.5, distKm: 3560820, orbitalDays: 79.3215, inclinationDeg: 15.47, color: 0x9a8a70, map: true },

	// Uranus: the five major moons
	{ id: 'miranda', name: 'Miranda', parent: 'uranus', radiusKm: 235.8, distKm: 129390, orbitalDays: 1.413479, inclinationDeg: 4.232, color: 0xa8a8a8, map: true },
	{ id: 'ariel', name: 'Ariel', parent: 'uranus', radiusKm: 578.9, distKm: 191020, orbitalDays: 2.520379, inclinationDeg: 0.26, color: 0xb8b8b8, map: true },
	{ id: 'umbriel', name: 'Umbriel', parent: 'uranus', radiusKm: 584.7, distKm: 266000, orbitalDays: 4.144177, inclinationDeg: 0.128, color: 0x6a6a6a, map: true },
	{ id: 'titania', name: 'Titania', parent: 'uranus', radiusKm: 788.4, distKm: 435910, orbitalDays: 8.705872, inclinationDeg: 0.34, color: 0xa8a49e, map: true },
	{ id: 'oberon', name: 'Oberon', parent: 'uranus', radiusKm: 761.4, distKm: 583520, orbitalDays: 13.463239, inclinationDeg: 0.058, color: 0x8a827a, map: true },

	// Neptune
	{ id: 'triton', name: 'Triton', parent: 'neptune', radiusKm: 1353.4, distKm: 354759, orbitalDays: 5.876854, inclinationDeg: 156.885, color: 0xd8c8c0, map: true },

	// Pluto
	// Charon is an eighth of Pluto's mass, so the point the two circle together
	// lies outside Pluto, 2,126 km from its centre: Pluto orbits it too
	{ id: 'charon', name: 'Charon', parent: 'pluto', radiusKm: 606, distKm: 19591, orbitalDays: 6.3872, inclinationDeg: 0.0, color: 0x8a8580, map: true, barycentreKm: 2126 },

	// Orcus: Vanth is big for a moon, about a sixth of Orcus's mass, so like
	// Charon it pulls the shared centre out of Orcus, and the two are locked
	// face to face
	{ id: 'vanth', name: 'Vanth', parent: 'orcus', radiusKm: 221, distKm: 8980, orbitalDays: 9.5393, inclinationDeg: 0.0, color: 0x9c8070, barycentreKm: 1240 },

	// Quaoar
	{ id: 'weywot', name: 'Weywot', parent: 'quaoar', radiusKm: 100, distKm: 13289, orbitalDays: 12.431, inclinationDeg: 14, plane: 'ecliptic', color: 0x8a7a70 },

	// Gonggong: Xiangliu's orbit is steeply tilted to the ecliptic
	{ id: 'xiangliu', name: 'Xiangliu', parent: 'gonggong', radiusKm: 50, distKm: 24021, orbitalDays: 25.22, inclinationDeg: 83, plane: 'ecliptic', color: 0x8a6a5a },
];
