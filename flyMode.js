import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';

// ---------------------
// tuning
// ---------------------
const MIN_SPEED = 3;          // units/sec near the sun
const MAX_SPEED = 600;        // units/sec in the outer system
const SPEED_PER_DIST = 0.6;   // speed grows with distance from the sun
const BOOST = 5;              // multiplier while Shift is held
const DAMPING = 8;            // how quickly velocity eases toward the target
const FOV_MIN = 15;
const FOV_MAX = 100;
const FOV_STEP = 0.04;        // degrees per wheel delta unit
const FLY_NEAR = 0.05;        // closer near plane so planets can be approached
const PICK_MIN_ANGLE = 0.025; // radians (~1.4°): smallest target size, so distant planets stay clickable
const PICK_PADDING = 1.25;    // targets are this much larger than the body's visible disc
const SCREEN_CENTER = new THREE.Vector2(0, 0);

// lock-on and follow
const LOCK_TURN_RATE = 7;     // how quickly the view swings onto a locked target
const LOOK_AWAY_PX = 160;     // mouse travel (px) that breaks a lock by looking elsewhere
const FOLLOW_RADII = 4;       // follow distance, in radii of the followed body
const FOLLOW_MIN_RADII = 1.4; // never closer than this, so the camera stays outside the body
const FOLLOW_MAX = 400;       // furthest follow distance, scene units
const FLY_IN_SECONDS = 1.6;   // duration of the fly-in when following starts
const WHEEL_DOLLY = 0.0015;   // follow-distance change per wheel delta unit
const ZOOM_STIFFNESS = 11;    // how quickly scroll zoom catches up; eases in and out

const KEYMAP = {
	KeyW: 'forward', ArrowUp: 'forward',
	KeyS: 'back', ArrowDown: 'back',
	KeyA: 'left', ArrowLeft: 'left',
	KeyD: 'right', ArrowRight: 'right',
	KeyE: 'up', Space: 'up',
	KeyQ: 'down', KeyC: 'down',
	ShiftLeft: 'boost', ShiftRight: 'boost',
};

/**
 * one step of a critically damped spring: moves smoothly from rest toward
 * the target and settles without overshooting, so zooming eases in and out
 * @returns {[number, number]} new value and velocity
 */
function springStep(value, vel, target, dt) {
	const d = value - target;
	const e = Math.exp(-ZOOM_STIFFNESS * dt);
	const tmp = (vel + ZOOM_STIFFNESS * d) * dt;
	return [target + (d + tmp) * e, (vel - ZOOM_STIFFNESS * tmp) * e];
}

/**
 * free-fly camera mode: WASD to move, mouse to look, scroll to zoom
 * @param {Object} opts
 * @param {THREE.PerspectiveCamera} opts.camera - the scene camera
 * @param {HTMLElement} opts.domElement - element that captures the pointer
 * @param {Function} opts.onExit - called after leaving fly mode, to restore the scroll camera
 * @param {Array<{id: string, object: THREE.Mesh}>} opts.pickables - bodies that can be clicked
 * @param {Function} opts.onSelect - called as (id, mode) when the selection changes; mode is
 *   'locked' or 'following', and id is null when nothing is selected
 * @returns {{ update: (dt: number) => void, isActive: () => boolean, toggle: () => void, select: (id: string|null) => void }}
 */
export function createFlyMode({ camera, domElement, onExit, pickables = [], onSelect = () => {} }) {
	const controls = new PointerLockControls(camera, domElement);
	const pressed = new Set();
	const velocity = new THREE.Vector3();
	const target = new THREE.Vector3();
	const forward = new THREE.Vector3();
	const right = new THREE.Vector3();
	const up = new THREE.Vector3(0, 1, 0);

	let active = false;
	let saved = null;

	// selection: the camera locks on to the selected body, and follows it after a second click
	let selected = null;          // the selected entry from pickables
	let following = false;
	let flight = null;            // { from, t } while flying in to follow
	let lookAway = 0;             // accumulated mouse travel since locking on
	const followOffset = new THREE.Vector3();
	// the followed body's orbit frame (the arm it rides on), last frame and now:
	// the camera turns with it, so a fast moon like Phobos stays still on screen
	const orbitQuat = new THREE.Quaternion();
	const orbitQuatNow = new THREE.Quaternion();
	const orbitTurn = new THREE.Quaternion();
	const followUp = new THREE.Vector3(); // "up" for the view, turned with the orbit too
	const selectedPos = new THREE.Vector3();
	const lookMatrix = new THREE.Matrix4();
	const lookQuat = new THREE.Quaternion();
	const followGoal = new THREE.Vector3();

	// scroll sets a zoom goal; update() eases toward it
	let fovGoal = 0, fovVel = 0;
	let dolly = 0, dollyGoal = 0, dollyVel = 0; // follow distance, as log scale applied so far

	function resetDolly() {
		dolly = dollyGoal = dollyVel = 0;
	}

	const root = document.documentElement;
	const button = document.getElementById('fly-toggle');
	const hint = document.getElementById('fly-hint');
	const crosshair = document.getElementById('fly-crosshair');
	const crosshairLabel = document.getElementById('fly-crosshair-label');

	// ---------------------
	// picking: which body is under the crosshair or cursor
	// ---------------------
	const raycaster = new THREE.Raycaster();
	const pointer = new THREE.Vector2();
	const toBody = new THREE.Vector3();
	const bodyPos = new THREE.Vector3();
	let hovered = null;

	/**
	 * find the body nearest the given screen point; bodies are tested by angle
	 * rather than by exact mesh hits so that far-away planets a few pixels
	 * wide can still be selected
	 * @param {THREE.Vector2} ndc - point in normalised device coordinates
	 * @returns {string|null} the picked body's id
	 */
	function pick(ndc) {
		raycaster.setFromCamera(ndc, camera);
		const { origin, direction } = raycaster.ray;
		let direct = null, directDist = Infinity; // ray passes through the body itself
		let near = null, nearScore = 1;           // ray passes within the padded target

		for (const p of pickables) {
			if (p.enabled && !p.enabled()) continue;
			p.object.getWorldPosition(bodyPos);
			toBody.subVectors(bodyPos, origin);
			const dist = toBody.length();
			const along = toBody.dot(direction);
			if (along <= 0) continue; // behind the camera

			const angle = Math.acos(THREE.MathUtils.clamp(along / dist, -1, 1));
			const radius = p.object.geometry.parameters.radius;
			const angRadius = Math.asin(Math.min(1, radius / dist));

			if (angle <= angRadius) {
				// the nearest body wins when one sits in front of another
				if (dist < directDist) { direct = p.id; directDist = dist; }
				continue;
			}
			const score = angle / Math.max(angRadius * PICK_PADDING, PICK_MIN_ANGLE);
			if (score < nearScore) { near = p.id; nearScore = score; }
		}
		return direct ?? near;
	}

	function setHovered(id) {
		if (id === hovered) return;
		hovered = id;
		const name = id ? pickables.find(p => p.id === id).name : '';
		crosshair.classList.toggle('on-target', Boolean(id));
		crosshairLabel.textContent = name;
		domElement.style.cursor = id && !controls.isLocked ? 'pointer' : '';
	}

	const bodyRadius = (p) => p.object.geometry.parameters.radius;

	/**
	 * change the selection. selecting a body locks the view on to it;
	 * selecting the already-locked body again flies in and follows it;
	 * null clears the selection and ends any lock or follow
	 * @param {string|null} id - body id
	 */
	function select(id) {
		if (!id) {
			if (selected) onSelect(null);
			selected = null;
			following = false;
			flight = null;
			resetDolly();
			return;
		}
		if (selected && selected.id === id) {
			if (!following) startFollowing();
			return;
		}
		selected = pickables.find(p => p.id === id) ?? null;
		following = false;
		flight = null;
		lookAway = 0;
		resetDolly();
		onSelect(id, 'locked');
	}

	function startFollowing() {
		following = true;
		lookAway = 0;
		resetDolly();
		velocity.set(0, 0, 0);
		selected.object.getWorldPosition(selectedPos);
		// approach along the current line of sight, stopping a few radii out
		const r = bodyRadius(selected);
		followOffset.subVectors(camera.position, selectedPos).normalize()
			.multiplyScalar(Math.max(r * FOLLOW_RADII, r * FOLLOW_MIN_RADII + 0.5));
		flight = { from: camera.position.clone(), t: 0 };
		selected.object.parent.getWorldQuaternion(orbitQuat);
		followUp.copy(up);
		onSelect(selected.id, 'following');
	}

	const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

	function setButtonState() {
		button.setAttribute('aria-pressed', String(active));
		button.setAttribute('aria-label', active ? 'Exit free-fly mode' : 'Enter free-fly mode');
		button.title = active ? 'Exit free-fly mode (Esc)' : 'Fly around the solar system';
	}

	function enter() {
		if (active) return;
		active = true;
		saved = { fov: camera.fov, near: camera.near };
		camera.near = FLY_NEAR;
		camera.updateProjectionMatrix();
		fovGoal = camera.fov;
		fovVel = 0;
		velocity.set(0, 0, 0);
		root.classList.add('flying');
		setButtonState();
		// the button click is a user gesture, so the browser allows locking now
		controls.lock();
	}

	function exit() {
		if (!active) return;
		active = false;
		pressed.clear();
		if (controls.isLocked) controls.unlock();
		camera.fov = saved.fov;
		camera.near = saved.near;
		camera.rotation.set(0, 0, 0);
		camera.updateProjectionMatrix();
		root.classList.remove('flying', 'fly-locked');
		setHovered(null);
		select(null);
		setButtonState();
		onExit();
	}

	function toggle() {
		active ? exit() : enter();
	}

	controls.addEventListener('lock', () => {
		root.classList.add('fly-locked');
		domElement.style.cursor = '';
	});
	controls.addEventListener('unlock', () => {
		root.classList.remove('fly-locked');
		pressed.clear();
		setHovered(null);
	});

	button.addEventListener('click', toggle);

	// clicking the scene: with the mouse captured, select whatever is under the
	// crosshair; with it free, select the body under the cursor, or re-capture
	// the mouse if the click missed
	domElement.addEventListener('click', (e) => {
		if (!active) return;
		if (controls.isLocked) {
			select(pick(SCREEN_CENTER));
			return;
		}
		pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
		const id = pick(pointer);
		select(id);
		if (!id) controls.lock();
	});

	// looking well away from a locked body with the mouse releases it
	document.addEventListener('mousemove', (e) => {
		if (!active || !selected || !controls.isLocked) return;
		lookAway += Math.abs(e.movementX) + Math.abs(e.movementY);
		if (lookAway > LOOK_AWAY_PX) select(null);
	});

	domElement.addEventListener('mousemove', (e) => {
		if (!active || controls.isLocked) return;
		pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
		setHovered(pick(pointer));
	});

	hint.addEventListener('click', () => { if (active && !controls.isLocked) controls.lock(); });

	window.addEventListener('keydown', (e) => {
		if (!active) return;
		// Esc while the pointer is already free leaves fly mode entirely
		if (e.code === 'Escape' && !controls.isLocked) {
			exit();
			return;
		}
		const action = KEYMAP[e.code];
		if (!action) return;
		e.preventDefault();
		pressed.add(action);
	});

	window.addEventListener('keyup', (e) => {
		const action = KEYMAP[e.code];
		if (action) pressed.delete(action);
	});

	window.addEventListener('blur', () => pressed.clear());

	window.addEventListener('wheel', (e) => {
		if (!active) return;
		e.preventDefault(); // stop the page scrolling underneath
		if (following && !flight) {
			// while following, scroll moves closer to or further from the body
			// keep the goal within reach so the ease never pushes against a limit
			const len = followOffset.length();
			const lo = Math.log(bodyRadius(selected) * FOLLOW_MIN_RADII / len);
			const hi = Math.log(FOLLOW_MAX / len);
			dollyGoal = dolly + THREE.MathUtils.clamp(dollyGoal - dolly + e.deltaY * WHEEL_DOLLY, lo, hi);
			return;
		}
		fovGoal = THREE.MathUtils.clamp(fovGoal + e.deltaY * FOV_STEP, FOV_MIN, FOV_MAX);
	}, { passive: false });

	/**
	 * advance the camera; call once per frame
	 * @param {number} dt - seconds since the last frame
	 */
	function update(dt) {
		if (!active) return;

		// direction the camera faces, and its right-hand side
		camera.getWorldDirection(forward);
		right.crossVectors(forward, up).normalize();

		target.set(0, 0, 0);
		if (pressed.has('forward')) target.add(forward);
		if (pressed.has('back')) target.sub(forward);
		if (pressed.has('right')) target.add(right);
		if (pressed.has('left')) target.sub(right);
		if (pressed.has('up')) target.add(up);
		if (pressed.has('down')) target.sub(up);

		if (target.lengthSq() > 0) {
			// move slowly among the inner planets and fast across the outer system;
			// while following, speed scales with the distance to the followed body
			const dist = following ? followOffset.length() : camera.position.length();
			let speed = following
				? THREE.MathUtils.clamp(dist * 1.2, 0.3, MAX_SPEED)
				: THREE.MathUtils.clamp(dist * SPEED_PER_DIST, MIN_SPEED, MAX_SPEED);
			if (pressed.has('boost')) speed *= BOOST;
			// narrower field of view (zoomed in) also slows movement for precision
			speed *= camera.fov / saved.fov;
			target.normalize().multiplyScalar(speed);
		}

		// ease toward the target velocity for smooth starts and stops
		velocity.lerp(target, 1 - Math.exp(-DAMPING * dt));

		// ease the field of view toward the scroll goal
		if (Math.abs(camera.fov - fovGoal) > 1e-3 || Math.abs(fovVel) > 1e-3) {
			[camera.fov, fovVel] = springStep(camera.fov, fovVel, fovGoal, dt);
			camera.updateProjectionMatrix();
		}

		if (selected) selected.object.getWorldPosition(selectedPos);

		if (following) {
			// ride along with the body's orbit: turn the camera's offset, and its
			// view, by however far the orbit frame turned since the last frame
			selected.object.parent.getWorldQuaternion(orbitQuatNow);
			orbitTurn.copy(orbitQuat).invert().premultiply(orbitQuatNow);
			orbitQuat.copy(orbitQuatNow);
			followOffset.applyQuaternion(orbitTurn);
			followUp.applyQuaternion(orbitTurn);
			if (!flight) camera.quaternion.premultiply(orbitTurn);
			followGoal.addVectors(selectedPos, followOffset);
			if (flight) {
				// fly in along an eased path to a point that moves with the body
				flight.t = Math.min(1, flight.t + dt / FLY_IN_SECONDS);
				camera.position.lerpVectors(flight.from, followGoal, easeInOut(flight.t));
				if (flight.t >= 1) flight = null;
			} else {
				// ease the follow distance toward the scroll goal
				if (dollyGoal !== dolly || dollyVel !== 0) {
					const prev = dolly;
					[dolly, dollyVel] = springStep(dolly, dollyVel, dollyGoal, dt);
					if (Math.abs(dollyGoal - dolly) < 1e-4 && Math.abs(dollyVel) < 1e-4) {
						dolly = dollyGoal;
						dollyVel = 0;
					}
					followOffset.multiplyScalar(Math.exp(dolly - prev));
				}
				// WASD moves the camera around the body while still riding along with it
				followOffset.addScaledVector(velocity, dt);
				const minDist = bodyRadius(selected) * FOLLOW_MIN_RADII;
				if (followOffset.length() < minDist) followOffset.setLength(minDist);
				camera.position.addVectors(selectedPos, followOffset);
			}
		} else {
			camera.position.addScaledVector(velocity, dt);
		}

		if (selected) {
			// swing the view onto the selected body and keep it centred
			lookMatrix.lookAt(camera.position, selectedPos, following ? followUp : up);
			lookQuat.setFromRotationMatrix(lookMatrix);
			camera.quaternion.slerp(lookQuat, 1 - Math.exp(-LOCK_TURN_RATE * dt));
		}

		// show which body the crosshair is on
		if (controls.isLocked) setHovered(pick(SCREEN_CENTER));
	}

	setButtonState();

	return { update, isActive: () => active, toggle, select, selectedId: () => selected?.id ?? null };
}
