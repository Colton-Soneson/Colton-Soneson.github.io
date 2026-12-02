import {canvas} from './deviceSelection.js'

import { mat4 } from 'https://wgpu-matrix.org/dist/3.x/wgpu-matrix.module.js';

import * as hunting from './hunting.js'
import * as weapons from './weapons.js'
import * as vm from './viewmodel.js'
import { MESHES } from './itemMeshes.js'
import * as inventory from './inventory.js'

/*
	THE JOURNAL: everything a Survival player reads and works from is written in it, by hand, in charcoal, as the map is (survivalMap.js). This is the look of that, for what uses it (inventoryUI.js, stations.js, cabins.js), and the model pulled out of the coat for it:
		PAPER		the page, as a picture (warm, uneven, the same marks every time)
		the style	.jr classes: a hand's letters, boxes gone over twice, and the charcoal filter (#charcoal: shakes every stroke a little)
		pull, put	the journal drawn out of the coat and opened (journal: itemMeshes.js; PULL seconds), and whatever is to be shown shown once it is; and put away. While it is out, the mouse is free.
		menu		a page of its own for a workstation or a plan: shown at once, Tab, Esc or F shuts it
*/
// (the inks, the hand, the paper and the charcoal filter: charcoal.js's, the main menu's too)
import { INK, SOFT, FAINT, RED, HAND, PAPER } from './charcoal.js'
export { INK, SOFT, FAINT, RED, HAND, PAPER };
const PULL = 0.42;

// THE STYLE
const style = document.createElement('style');
style.textContent = `
.jr-page { background: url(${PAPER}); color: ${INK}; font-family: ${HAND}; box-shadow: 0 12px 50px rgba(0,0,0,0.65), inset 0 0 60px rgba(70,50,30,0.3); }
.jr-spread { background: linear-gradient(90deg, rgba(40,28,18,0) 47.5%, rgba(40,28,18,0.2) 49.6%, rgba(40,28,18,0.32) 50%, rgba(40,28,18,0.2) 50.4%, rgba(40,28,18,0) 52.5%), url(${PAPER}); color: ${INK}; font-family: ${HAND}; box-shadow: 0 12px 50px rgba(0,0,0,0.65), inset 0 0 70px rgba(70,50,30,0.3); border-radius: 4px; }
.jr-title { font-size: 15px; font-weight: bold; letter-spacing: 0.04em; border-bottom: 2px solid ${INK}; filter: url(#charcoal); padding-bottom: 1px; margin-bottom: 7px; display: inline-block; }
.jr-box { border: 1.6px solid ${INK}; border-radius: 3px 5px 2px 6px; outline: 1px solid ${FAINT}; outline-offset: 1px; filter: url(#charcoal); }
.jr-btn { display: inline-block; font-family: ${HAND}; color: ${INK}; background: transparent; border: 1.6px solid ${INK}; border-radius: 4px 2px 5px 3px; padding: 2px 10px; cursor: pointer; font-size: 13px; }
.jr-btn:hover:not(:disabled) { background: rgba(43,37,32,0.14); }
.jr-btn:disabled { opacity: 0.4; cursor: default; text-decoration: line-through; }
.jr-row { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 6px 2px; border-bottom: 1px dashed ${FAINT}; }
.jr-need { font-size: 12px; color: ${SOFT}; }
.jr-short { color: ${RED}; font-weight: bold; }
/* THE BOOK (inventoryUI.js): the same size whatever is in it, wider than tall and short of the screen's foot; two leaves, nothing
	written over the crease (the gutter between them), each read down on its own; the tabs stand up off the top edge like a folder's,
	the open one in front of the page and run into it */
.jr-book { position: relative; flex: none; margin: auto; width: min(1480px, 94vw); height: min(740px, calc(100vh - 120px)); }
.jr-leaves { background-size: 100% 100%, 100% 100%; position: absolute; inset: 0; z-index: 1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 76px; padding: 0 26px; }
.jr-leaf { overflow: auto; padding: 24px 2px 46px; display: flex; flex-wrap: wrap; gap: 16px; align-content: flex-start; align-items: flex-start; scrollbar-width: thin; scrollbar-color: rgba(43,37,32,0.35) transparent; }
.jr-help { position: absolute; left: calc(50% + 40px); right: 26px; bottom: 10px; text-align: center; font-size: 11px; color: rgba(43,37,32,0.62); }
.jr-tabs { position: absolute; top: -29px; display: flex; gap: 4px; }
.jr-tab { position: relative; z-index: 0; padding: 6px 20px 9px; font-size: 13px; cursor: pointer; background: url(${PAPER}); color: ${INK}; clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 100%, 0 100%); filter: brightness(0.8) sepia(0.15); box-shadow: inset 0 -7px 9px rgba(40,28,18,0.3); }
.jr-tab:hover { filter: brightness(0.92) sepia(0.1); }
.jr-tab-on { z-index: 2; filter: none; font-weight: bold; box-shadow: none; padding-bottom: 12px; margin-bottom: -3px; cursor: default; }
.jr-tab-on:hover { filter: none; }
`;
document.head.appendChild(style);

// A PAGE TURNED: the sound of it (sound.js fills it in), later seconds from now: as the journal is opened, and a tab clicked
//		(hoisted, and no starting value: sound.js may be loaded first, and set it before this module has run)
var pageSound;
export function onPageTurn(fn) { pageSound = fn; }
export function pageTurn(later = 0) { pageSound?.(later); }

// PULLED OUT, AND PUT AWAY
const view = new vm.Viewmodel('held journal', MESHES.journal.data);
const state = { phase: 'away', t: 0, before: 'none', shown: null, closed: null };
export const journalState = state;
export const journalOut = () => state.phase != 'away';
export function pull(shown) {
	if (state.phase == 'putting') { state.phase = 'pulling'; state.t = Math.max(PULL - state.t, 0); state.shown = shown; return true; }
	if (state.phase != 'away') return false;
	state.before = weapons.weaponState.current;
	if (state.before != 'none') weapons.equipWeapon('none');
	state.phase = 'pulling'; state.t = 0; state.shown = shown;
	pageTurn(PULL * 0.55);		// (as the cover comes open)
	hunting.input.menuOpen = true;
	if (document.pointerLockElement) document.exitPointerLock();
	return true;
}
export function put(closed = null) {
	if (state.phase == 'away' || state.phase == 'putting') return;
	state.phase = 'putting'; state.t = 0; state.closed = closed;
}
let lastTime = performance.now();
export function journalUpdate() {
	const now = performance.now(), dt = Math.min((now - lastTime) / 1000, 0.1);
	lastTime = now;
	if (state.phase == 'away' || state.phase == 'open') return;
	state.t += dt;
	if (state.t < PULL) return;
	if (state.phase == 'pulling') { state.phase = 'open'; const fn = state.shown; state.shown = null; fn?.(); return; }
	state.phase = 'away';
	hunting.input.menuOpen = false;
	hunting.releaseKeys();
	const fn = state.closed; state.closed = null; fn?.();
	if (hunting.hunterLife.alive && inventory.survivalOn()) canvas.requestPointerLock?.()?.catch?.(() => {});
	if (state.before != 'none') weapons.equipWeapon(state.before);
}
// over the finished frame (rotatingCube.js, with the guns and the map)
export function journalPass() {
	if (state.phase != 'pulling' && state.phase != 'putting') return;
	const k = vm.ease(state.phase == 'pulling' ? state.t / PULL : 1 - state.t / PULL), open = vm.ease(Math.max(k * 1.7 - 0.7, 0));
	const hinge = -0.085, parts = [];
	parts[1] = mat4.multiply(mat4.translation([hinge, 0, 0]), mat4.multiply(mat4.rotationY(-open * 2.9), mat4.translation([-hinge, 0, 0])));
	let mtx = mat4.translation([0.04 * (1 - k), -0.36 + k * 0.33, -0.5 + k * 0.2]);
	mtx = mat4.rotateX(mtx, 1.05 * (1 - k) + 0.05);
	mtx = mat4.rotateY(mtx, Math.PI);
	mtx = mat4.scale(mtx, [1, 1, -1]);
	view.draw(mtx, parts);
}

// A PAGE of its own (see the top): render() gives what is on it, and a click on anything with a data-act is act(its value, the element). Open at most one
const root = document.createElement('div');
root.style.cssText = 'position: fixed; inset: 0; z-index: 20; display: none; background: rgba(10, 8, 6, 0.72); align-items: center; justify-content: center; user-select: none;';
const page = document.createElement('div');
page.className = 'jr-page';
page.style.cssText = 'min-width: 460px; max-width: min(92vw, 980px); max-height: 90vh; overflow: auto; padding: 22px 30px 18px; border-radius: 4px;';
root.appendChild(page);
document.body.appendChild(root);
let current = null;
export const menuOpen = () => current;
export function openMenu(menu, viaJournal = false) {
	if (current) closeMenu(true);
	current = menu;
	const show = () => { root.style.display = 'flex'; refreshMenu(); };
	if (viaJournal) { pull(show); return; }
	hunting.input.menuOpen = true;
	if (document.pointerLockElement) document.exitPointerLock();
	show();
}
export function refreshMenu() { if (current && root.style.display != 'none') { page.innerHTML = current.render(); current.shown?.(page); } }
export function closeMenu(quietly = false) {
	if (!current) return;
	const was = current;
	current = null;
	root.style.display = 'none';
	if (journalOut()) { put(); return; }
	if (quietly) return;
	hunting.input.menuOpen = false;
	hunting.releaseKeys();
	was.closed?.();
	canvas.requestPointerLock?.()?.catch?.(() => {});
}
page.addEventListener('click', (e) => {
	const el = e.target.closest('[data-act]');
	if (el && !el.disabled) { current?.act?.(el.dataset.act, el); refreshMenu(); }
});
window.addEventListener('keydown', (e) => {
	if (current && (e.code == 'Escape' || e.code == 'Tab' || e.code == 'KeyF')) { e.preventDefault(); closeMenu(); }
});
