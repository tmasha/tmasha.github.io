import * as THREE from 'three';

// ---------------------
// fly-mode name labels: a small marker and name over each body, so planets
// and dwarf planets only a pixel or two wide can still be found and clicked
// ---------------------
const HIDE_ABOVE_PX = 16; // hide a label once its body is drawn larger than this radius
const EDGE_INSET = 28;    // off-screen markers sit this far inside the screen edge

/**
 * @param {Object} opts
 * @param {THREE.PerspectiveCamera} opts.camera - the scene camera
 * @param {Array<{id: string, name: string, object: THREE.Mesh, dwarf?: boolean, moon?: boolean, enabled?: () => boolean}>} opts.bodies
 *   moons are labelled only while enabled() is true (their planet is focused)
 * @param {Function} opts.onClick - called with a body id when its label is clicked
 * @param {Function} opts.isActive - whether fly mode is on (labels only update then)
 * @param {Function} opts.selectedId - the focused body's id, or null
 * @returns {{ update: () => void }}
 */
export function createBodyLabels({ camera, bodies, onClick, isActive, selectedId }) {
	const container = document.getElementById('body-labels');
	const pos = new THREE.Vector3();
	const ndc = new THREE.Vector3();
	const view = new THREE.Vector3();

	const labels = bodies.map((b) => {
		const el = document.createElement('button');
		el.type = 'button';
		el.className = 'body-label' + (b.dwarf ? ' dwarf' : '') + (b.moon ? ' moon' : '');
		el.setAttribute('aria-label', `Focus on ${b.name}`);
		const dot = document.createElement('span');
		dot.className = 'body-label-dot';
		const arrow = document.createElement('span');
		arrow.className = 'body-label-arrow';
		arrow.textContent = '➤';
		const name = document.createElement('span');
		name.className = 'body-label-name';
		name.textContent = b.name;
		el.append(dot, arrow, name);
		el.addEventListener('click', (e) => {
			e.stopPropagation();
			onClick(b.id);
		});
		container.append(el);
		return { ...b, el, arrow, visible: true, edge: false };
	});

	function setVisible(label, visible) {
		if (label.visible === visible) return;
		label.visible = visible;
		// fades via CSS; hidden labels also stop taking clicks
		label.el.classList.toggle('hidden', !visible);
	}

	function setEdge(label, edge) {
		if (label.edge === edge) return;
		label.edge = edge;
		label.el.classList.toggle('edge', edge);
	}

	function update() {
		if (!isActive()) return;
		const halfW = window.innerWidth / 2;
		const halfH = window.innerHeight / 2;
		const focal = halfH / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);

		for (const label of labels) {
			if (label.enabled && !label.enabled()) {
				setVisible(label, false);
				continue;
			}
			label.object.getWorldPosition(pos);
			ndc.copy(pos).project(camera);
			const dist = pos.distanceTo(camera.position);
			const radiusPx = (label.object.geometry.parameters.radius / dist) * focal;

			const onScreen = ndc.z < 1 && Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1;

			if (onScreen) {
				setEdge(label, false);
				// a body drawn big enough to see needs no label
				setVisible(label, radiusPx <= HIDE_ABOVE_PX);
				const x = (ndc.x + 1) * halfW;
				const y = (1 - ndc.y) * halfH;
				label.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
				continue;
			}

			// off-screen: dwarf planets and the focused body get an arrow pinned to
			// the screen edge, pointing the way to turn to find them
			if (!label.dwarf && label.id !== selectedId()) {
				setVisible(label, false);
				continue;
			}
			// direction in view space works even for bodies behind the camera
			view.copy(pos).applyMatrix4(camera.matrixWorldInverse);
			const dx = view.x, dy = -view.y;
			const scale = Math.min((halfW - EDGE_INSET) / Math.abs(dx || 1e-6), (halfH - EDGE_INSET) / Math.abs(dy || 1e-6));
			const x = halfW + dx * scale;
			const y = halfH + dy * scale;
			setEdge(label, true);
			setVisible(label, true);
			label.arrow.style.transform = `rotate(${Math.atan2(dy, dx).toFixed(3)}rad)`;
			label.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
		}
	}

	return { update };
}
