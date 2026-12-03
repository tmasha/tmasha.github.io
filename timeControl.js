// ---------------------
// time control: one simulated clock for the whole scene, like Celestia's.
// every orbit and spin is worked out from this clock's date, so everything
// keeps its true speed relative to everything else, whatever the rate. the
// rate can be slowed, sped up, paused or reversed, and "Live" goes back to
// the present at real speed
// ---------------------

const MINUTE = 60;
const HOUR = 3600;
const DAY = 86400;

/** speeds on offer, in simulated seconds per real second, with their labels */
const RATES = [
	[1, 'real time'],
	[MINUTE, '1 minute / s'],
	[10 * MINUTE, '10 minutes / s'],
	[HOUR, '1 hour / s'],
	[6 * HOUR, '6 hours / s'],
	[DAY, '1 day / s'],
	[7 * DAY, '1 week / s'],
	[30.436875 * DAY, '1 month / s'],
	[365.2425 * DAY, '1 year / s'],
];
const DEFAULT_RATE = 3; // 1 hour per second: Earth turns in 24 s, the Moon circles in ~11 min

// the planets' positions come from elements that hold well over these
// centuries; the clock stops at either end
const EARLIEST = Date.UTC(1800, 0, 1);
const LATEST = Date.UTC(2200, 0, 1);

const KEYS = {
	BracketLeft: 'slower',
	BracketRight: 'faster',
	KeyP: 'pause',
	KeyR: 'reverse',
	KeyN: 'live',
};

/**
 * @param {Object} opts
 * @param {HTMLElement} [opts.bar] - the time bar, with [data-time] buttons and the readout
 * @param {() => boolean} [opts.keysActive] - whether keyboard shortcuts apply right now
 * @returns {{
 *   advance: (dt: number) => void,
 *   date: () => Date,
 *   daysSince: (ms: number) => number,
 *   startMs: number,
 * }}
 */
export function createTimeControl({ bar, keysActive = () => true } = {}) {
	const startMs = Date.now();
	let simMs = startMs;
	let rateIndex = DEFAULT_RATE;
	let direction = 1;
	let paused = false;

	const dateEl = bar?.querySelector('[data-time-date]');
	const rateEl = bar?.querySelector('[data-time-rate]');
	const pauseBtn = bar?.querySelector('[data-time="pause"]');
	const reverseBtn = bar?.querySelector('[data-time="reverse"]');
	const liveBtn = bar?.querySelector('[data-time="live"]');
	const dayFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
	const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
	let shownDate = '';
	let shownRate = '';

	const rate = () => (paused ? 0 : direction * RATES[rateIndex][0]);
	/** in step with the real clock: the present, at real speed */
	const isLive = () => !paused && direction === 1 && rateIndex === 0 && Math.abs(simMs - Date.now()) < 60000;

	const actions = {
		slower() {
			rateIndex = Math.max(0, rateIndex - 1);
		},
		faster() {
			rateIndex = Math.min(RATES.length - 1, rateIndex + 1);
			paused = false;
		},
		pause() {
			paused = !paused;
		},
		reverse() {
			direction = -direction;
			paused = false;
		},
		live() {
			simMs = Date.now();
			rateIndex = 0;
			direction = 1;
			paused = false;
		},
	};

	function run(action) {
		actions[action]?.();
		render();
	}

	bar?.addEventListener('click', (e) => {
		const btn = e.target.closest('[data-time]');
		if (!btn) return;
		run(btn.dataset.time);
		// after a mouse click, let go of focus: Space (fly up) would press it again
		if (e.detail > 0) btn.blur();
	});

	window.addEventListener('keydown', (e) => {
		const action = KEYS[e.code];
		if (!action || e.repeat || !keysActive() || e.ctrlKey || e.metaKey || e.altKey) return;
		e.preventDefault();
		run(action);
	});

	/** rewrite the readout, touching the page only when its text changes */
	function render() {
		if (!bar) return;
		const date = new Date(simMs);
		// the time of day only matters while it visibly moves
		const text = rateIndex <= 4 || paused
			? `${dayFormat.format(date)}, ${timeFormat.format(date)}`
			: dayFormat.format(date);
		if (text !== shownDate) dateEl.textContent = shownDate = text;

		const live = isLive();
		const label = live ? 'live'
			: paused ? 'paused'
				: `${direction < 0 ? '−' : ''}${RATES[rateIndex][1]}`;
		if (label !== shownRate) {
			rateEl.textContent = shownRate = label;
			bar.classList.toggle('is-live', live);
			bar.classList.toggle('is-paused', paused);
			bar.classList.toggle('is-reversed', direction < 0 && !paused);
			pauseBtn?.setAttribute('aria-pressed', String(paused));
			pauseBtn?.setAttribute('aria-label', paused ? 'Play (P)' : 'Pause (P)');
			reverseBtn?.setAttribute('aria-pressed', String(direction < 0));
			liveBtn?.setAttribute('aria-pressed', String(live));
		}
	}

	/** move the clock on by dt real seconds */
	function advance(dt) {
		simMs += rate() * dt * 1000;
		if (simMs < EARLIEST || simMs > LATEST) {
			simMs = Math.min(LATEST, Math.max(EARLIEST, simMs));
			paused = true;
		}
		render();
	}

	render();

	return {
		advance,
		date: () => new Date(simMs),
		/** simulated days since a moment (ms since 1970), negative before it */
		daysSince: (ms) => (simMs - ms) / (DAY * 1000),
		startMs,
	};
}
