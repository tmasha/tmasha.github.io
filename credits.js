import { CREDITS, LICENCES, LICENCE_LINKS } from './data/credits.js';

// ---------------------
// credits page: one row per map, grouped, from data/credits.js
// ---------------------

/** create an element with a class and text */
function el(tag, className, text) {
	const node = document.createElement(tag);
	if (className) node.className = className;
	if (text) node.textContent = text;
	return node;
}

/** a short class name for a licence, for its badge colour */
function licenceClass(licence) {
	return 'licence-' + licence.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

/** the licence key at the top of the page */
function renderLicences() {
	const list = document.getElementById('credits-licences');
	for (const [name, meaning] of Object.entries(LICENCES)) {
		const dd = el('dd', null, meaning);
		if (LICENCE_LINKS[name]) {
			const link = el('a', 'credits-licence-link', 'Read the licence');
			link.href = LICENCE_LINKS[name];
			link.target = '_blank';
			link.rel = 'noopener noreferrer';
			dd.append(' ', link);
		}
		list.append(el('dt', `licence-badge ${licenceClass(name)}`, name), dd);
	}
}

/** each group as a section of rows */
function renderCredits() {
	const root = document.getElementById('credits-list');
	for (const { group, items } of CREDITS) {
		const section = el('section', 'credits-group');
		section.append(el('h2', null, group));
		const list = el('ul', 'credits-rows');
		for (const c of items) {
			const row = el('li', 'credits-row');
			const head = el('div', 'credits-row-head');
			head.append(el('h3', null, c.body), el('span', `licence-badge ${licenceClass(c.licence)}`, c.licence));
			row.append(head, el('p', 'credits-source', c.source));
			if (c.notes) row.append(el('p', 'credits-notes', c.notes));
			if (c.url) {
				const link = el('a', 'credits-link', new URL(c.url).hostname.replace(/^www\./, '') + ' ↗');
				link.href = c.url;
				link.target = '_blank';
				link.rel = 'noopener noreferrer';
				row.append(link);
			}
			list.append(row);
		}
		section.append(list);
		root.append(section);
	}
}

renderLicences();
renderCredits();
