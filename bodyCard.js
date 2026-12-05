// ---------------------
// fly-mode info card: title, category, a one-line summary and key facts
// ---------------------
const KM_PER_AU = 149597870.7;
const EARTH_RADIUS_KM = 6378.1366;

const num = (value, digits = 0) =>
	value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** rotation period as hours when short, Earth days when long; negative = retrograde */
function formatRotation(days) {
	const abs = Math.abs(days);
	const text = abs < 2 ? `${num(abs * 24, 1)} hours` : `${num(abs, 1)} Earth days`;
	return days < 0 ? `${text} (retrograde)` : text;
}

/** orbital period as days within two years, otherwise years */
function formatYear(days) {
	const years = days / 365.25;
	if (days < 730) return `${num(days)} Earth days`;
	return `${num(years, years < 1000 ? 1 : 0)} Earth years`;
}

/**
 * rows for a moon: where it orbits and how fast
 * @param {Object} m - a moon from MOONS
 * @param {Object} parent - the body it orbits
 */
function moonFacts(m, parent) {
	const name = parent?.name ?? 'its planet';
	const period = m.orbitalDays < 2 ? `${num(m.orbitalDays * 24, 1)} hours` : `${num(m.orbitalDays, 1)} Earth days`;
	return [
		[`Distance from ${name}`, `${num(m.distKm)} km`],
		['Orbit', m.inclinationDeg > 90 ? `${period} (retrograde)` : period],
		['Rotation', m.tumbles ? 'Chaotic: it tumbles' : 'Tidally locked'],
	];
}

/**
 * build the rows shown on a body's card, skipping anything not known
 * @param {Object} b - a body from BODIES
 * @returns {Array<[string, string]>} label/value pairs
 */
function factsFor(b, byId) {
	const rows = [];
	const earths = b.radiusKm / EARTH_RADIUS_KM;
	if (b.semiAxesKm) {
		// a lumpy body: its full length along each axis, longest first
		const axes = [...b.semiAxesKm].sort((x, y) => y - x).map(km => num(km * 2));
		rows.push(['Size', `${axes.join(' × ')} km`]);
	} else {
		const share = earths < 0.005 ? '<0.01' : num(earths, earths < 10 ? 2 : 0);
		rows.push(['Radius', `${num(b.radiusKm)} km · ${share}× Earth`]);
	}
	// moons orbit a planet; planets and dwarf planets have the Sun as parent
	if (b.parent && b.parent !== 'sun') return rows.concat(moonFacts(b, byId.get(b.parent)));
	if (b.distKm > 0) {
		const km = b.distKm >= 1e10 ? `${num(b.distKm / 1e9, 1)}B km` : b.distKm >= 1e9 ? `${num(b.distKm / 1e9, 2)}B km` : `${num(b.distKm / 1e6)}M km`;
		const au = b.distKm / KM_PER_AU;
		rows.push(['Distance from Sun', `${num(au, au < 100 ? 2 : 0)} AU · ${km}`]);
	}
	if (b.orbitalDays != null) rows.push(['Year', formatYear(b.orbitalDays)]);
	if (b.rotationDays != null) rows.push(['Rotation', formatRotation(b.rotationDays)]);
	if (b.orbitalSpeedKmS != null) rows.push(['Orbital speed', `${num(b.orbitalSpeedKmS, 1)} km/s`]);
	if (b.axialTiltDeg != null) rows.push(['Axial tilt', `${num(b.axialTiltDeg, 1)}°`]);
	return rows;
}

/**
 * wire up the info card element
 * @param {Object} opts
 * @param {Array<Object>} opts.bodies - the BODIES data
 * @param {Object} opts.info - BODY_INFO, keyed by body id
 * @param {Map<string, Array<{id: string, name: string}>>} [opts.moonsOf] - each planet's moons
 * @param {Function} [opts.onPick] - called with a body id when a moon or planet button is pressed
 * @param {Function} [opts.onClose] - called when the card's close button is pressed
 * @returns {{ show: (id: string|null, mode?: string) => void }}
 */
export function createBodyCard({ bodies, info, moonsOf = new Map(), onPick, onClose }) {
	const card = document.getElementById('body-card');
	const type = document.getElementById('body-card-type');
	const name = document.getElementById('body-card-name');
	const blurb = document.getElementById('body-card-blurb');
	const facts = document.getElementById('body-card-facts');
	const close = document.getElementById('body-card-close');
	const status = document.getElementById('body-card-status');
	const related = document.getElementById('body-card-moons');
	const byId = new Map(bodies.map(b => [b.id, b]));

	const STATUS = {
		locked: 'Focused · click it again to follow',
		following: 'Following · scroll to zoom',
	};

	function show(id, mode = 'locked') {
		const b = id && byId.get(id);
		if (!b) {
			card.classList.remove('open');
			return;
		}
		const extra = info[id] ?? {};
		// the label: where it sits (a numeral, or its place from the Sun), then what it is
		const designation = document.createElement('span');
		designation.className = 'body-card-designation';
		designation.textContent = extra.designation ?? '';
		const kind = document.createElement('span');
		kind.className = 'body-card-kind';
		kind.textContent = extra.kind ?? '';
		type.replaceChildren(designation, kind);
		name.textContent = b.name;
		blurb.textContent = extra.blurb ?? '';
		facts.replaceChildren(...factsFor(b, byId).map(([label, value]) => {
			const row = document.createElement('div');
			const dt = document.createElement('dt');
			const dd = document.createElement('dd');
			dt.textContent = label;
			dd.textContent = value;
			row.append(dt, dd);
			return row;
		}));
		showRelated(b);
		status.textContent = STATUS[mode] ?? '';
		card.classList.add('open');
	}

	/** a button that focuses another body */
	function bodyButton(target) {
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'body-card-chip';
		btn.textContent = target.name;
		btn.addEventListener('click', () => onPick?.(target.id));
		return btn;
	}

	/**
	 * a planet's card lists its moons; a moon's card lists its planet and the
	 * other moons, so you can hop around a system from the card
	 */
	function showRelated(b) {
		const isMoon = b.parent && b.parent !== 'sun';
		const planetId = isMoon ? b.parent : b.id;
		const listed = moonsOf.get(planetId) ?? [];
		const siblings = listed.filter(m => m.id !== b.id);
		// the scene shows only the major moons; say how many more there are
		const unlisted = Math.max(0, (byId.get(planetId)?.moonCount ?? 0) - listed.length);
		related.replaceChildren();
		related.hidden = !isMoon && siblings.length === 0 && unlisted === 0;
		if (related.hidden) return;

		if (isMoon) {
			const label = document.createElement('p');
			label.className = 'body-card-related-label';
			label.textContent = 'Orbits';
			related.append(label, bodyButton(byId.get(planetId)));
		}
		if (siblings.length || unlisted) {
			const label = document.createElement('p');
			label.className = 'body-card-related-label';
			label.textContent = isMoon ? 'Other moons' : 'Moons';
			const list = document.createElement('div');
			list.className = 'body-card-chips';
			list.append(...siblings.map(bodyButton));
			if (unlisted) {
				const more = document.createElement('span');
				more.className = 'body-card-more';
				// with none listed, "+2 more" would read oddly
				more.textContent = listed.length
					? `+${unlisted} more`
					: `${unlisted} ${unlisted === 1 ? 'moon' : 'moons'}, not shown here`;
				list.append(more);
			}
			related.append(label, list);
		}
	}

	close.addEventListener('click', () => (onClose ? onClose() : show(null)));

	return { show };
}
