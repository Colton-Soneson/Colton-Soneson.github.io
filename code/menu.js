import { INK, SOFT, FAINT, RED, HAND, PAPER } from './charcoal.js'
import { hideLoading, showLoading } from './loading.js'
import * as core from './accountCore.js'
import { showTerms, showPrivacy, TERMS_VERSION } from './terms.js'
import * as options from './options.js'
import { PRESET_NAMES } from './graphicsPresets.js'

/*
	THE MAIN MENU: the first thing on the page, before any of the game is loaded (main.js loads it once something is chosen here). Charcoal
	on paper, as the journal (charcoal.js). In the middle:
		New Survival		a new game of the Survival mode (gameMode 'Hunting'): what this browser kept of the last one (the inventory,
							the body, the bank, the towns: every key of it, SURVIVAL_KEYS) cleared first. The saves on the account stay
		New Observation		the camera flying over the world (gameMode 'Observe')
		War Mode			the War game mode ('War': war.js)
		Horde Mode			the Horde ('Horde': horde.js)
		Load Save			the account's save slots (accountCore.js), on the right: one clicked is loaded. Struck out until logged in with
							one (saves are kept on accounts only: there are no save files)
		Join Game			a room code (and a name to go by), on the right: the Survival mode, joined to the game with that code (net.js)
		Options				the player's own settings (options.js): Graphics, Sound and General listed down the left, all of them in one
							list on the right that scrolls (a tab clicked goes to its part; the part scrolled to is the tab underlined).
							Kept in the browser and with the account logged in (THE OPTIONS SYNCED), put in as the game loads
	New Survival and New Observation ask for THE WORLD'S SEED first, on the right: a number, or any word (made a number: seedFrom), or
	nothing for the usual world (settings.js's). The same seed always makes the same world
	THE ACCOUNT, top right: log in, sign up, a new password, log out. Logging in looks for the account's saves.
	THE TERMS OF USE (terms.js): agreed to before anything can be played, on every visit while not logged in; an account agrees once (kept
	with it: accountCore.js), and signing up agrees to them (its box ticked). Read at any time from the foot of the menu. THE PRIVACY POLICY
	(terms.js) from the icon in the bottom right corner.
	What is chosen is given back to main.js ({ mode, join }) and the loading screen comes back (loading.js). A save already waiting (the game
	loaded one: the page loaded again with it, saveGame.js) goes straight on, with no menu.
*/
const SURVIVAL_KEYS = (key) => /^(survival|town)/.test(key) && key != 'survivalSaveLoading';
const MODES = { survival: 'Hunting', observe: 'Observe', war: 'War', horde: 'Horde' };

const style = document.createElement('style');
style.textContent = `
#menu { position: fixed; inset: 0; z-index: 30; background: url(${PAPER}); color: ${INK}; font-family: ${HAND}; overflow: hidden; user-select: none; transition: opacity 0.4s; }
#menu::after { content: ""; position: absolute; inset: 0; pointer-events: none; box-shadow: inset 0 0 160px rgba(60, 40, 22, 0.45); }
#menu .m-title { position: absolute; left: 0; right: 0; top: 9vh; text-align: center; font-size: clamp(38px, 7vh, 68px); font-weight: bold; letter-spacing: 0.06em; filter: url(#charcoal); }
#menu .m-list { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -46%); display: flex; flex-direction: column; align-items: center; gap: 8px; z-index: 1; transition: left 0.3s; }
#menu .m-list.m-aside { left: min(50%, calc(94vw - min(340px, 40vw) - 230px)); }
#menu .m-item { font: inherit; font-size: clamp(20px, 3.4vh, 30px); color: ${INK}; background: none; border: none; padding: 2px 16px; cursor: pointer; position: relative; }
#menu .m-item::after { content: ""; position: absolute; left: 14%; right: 14%; bottom: 2px; height: 2px; background: ${INK}; transform: scaleX(0); transition: transform 0.25s; filter: url(#charcoal); }
#menu .m-item:hover:not(:disabled)::after, #menu .m-item.m-on::after { transform: scaleX(1); }
#menu .m-item:disabled { color: ${SOFT}; cursor: default; text-decoration: line-through; text-decoration-thickness: 2px; }
#menu .m-corner { position: absolute; right: 18px; bottom: 14px; z-index: 2; display: flex; align-items: center; gap: 6px; font: inherit; font-size: 13px; color: ${INK}; background: rgba(240, 232, 212, 0.55); border: 1.6px solid ${INK}; border-radius: 14px 12px 15px 11px; padding: 4px 10px 4px 6px; cursor: pointer; filter: url(#charcoal); }
#menu .m-corner:hover { background: rgba(43, 37, 32, 0.12); }
#menu .m-small { font: inherit; font-size: 13px; color: ${SOFT}; background: none; border: none; cursor: pointer; text-decoration: underline; margin-top: 4px; }
#menu .m-account { position: absolute; top: 18px; right: 26px; font-size: 15px; text-align: right; z-index: 2; }
#menu .m-account button { font: inherit; color: ${INK}; background: none; border: none; cursor: pointer; text-decoration: underline; padding: 0 0 0 12px; }
#menu .m-side { position: absolute; right: 6vw; top: 22vh; width: min(340px, 40vw); padding: 16px 20px 18px; border: 1.8px solid ${INK}; border-radius: 4px 7px 3px 6px; outline: 1px solid ${FAINT}; outline-offset: 2px; background: rgba(240, 232, 212, 0.55); z-index: 2; }
#menu .m-side h3 { margin: 0 0 8px; font-size: 19px; font-weight: normal; border-bottom: 2px solid ${INK}; display: inline-block; filter: url(#charcoal); }
#menu .m-side label { display: block; font-size: 13px; color: ${SOFT}; margin: 8px 0 2px; }
#menu .m-side input { width: 100%; box-sizing: border-box; font: inherit; font-size: 15px; color: ${INK}; background: rgba(255, 252, 240, 0.5); border: none; border-bottom: 1.6px solid ${INK}; padding: 3px 4px; outline: none; }
#menu .m-btn { font: inherit; font-size: 15px; color: ${INK}; background: transparent; border: 1.6px solid ${INK}; border-radius: 4px 2px 5px 3px; padding: 2px 12px; margin: 12px 8px 0 0; cursor: pointer; }
#menu .m-btn:hover:not(:disabled) { background: rgba(43, 37, 32, 0.12); }
#menu .m-btn:disabled { opacity: 0.4; cursor: default; }
#menu .m-link { font: inherit; font-size: 13px; color: ${INK}; background: none; border: none; padding: 0; margin: 12px 12px 0 0; cursor: pointer; text-decoration: underline; }
#menu .m-slot { display: block; width: 100%; text-align: left; font: inherit; color: ${INK}; background: none; border: 1.4px solid ${INK}; border-radius: 3px 6px 2px 5px; padding: 8px 10px; margin-top: 10px; cursor: pointer; }
#menu .m-slot:hover:not(:disabled) { background: rgba(43, 37, 32, 0.1); }
#menu .m-slot:disabled { cursor: default; color: ${SOFT}; }
#menu .m-slot .m-when { font-size: 12px; color: ${SOFT}; }
#menu .m-msg { margin-top: 12px; font-size: 14px; }
#menu .m-err { margin-top: 12px; font-size: 14px; color: ${RED}; font-weight: bold; }
#menu .o-panel { position: absolute; left: 50%; top: calc(9vh + clamp(38px, 7vh, 68px) * 1.25 + 2vh); bottom: 46px; transform: translateX(-50%); width: min(880px, calc(100vw - 32px)); display: flex; border: 1.8px solid ${INK}; border-radius: 4px 7px 3px 6px; outline: 1px solid ${FAINT}; outline-offset: 2px; background: rgba(240, 232, 212, 0.72); z-index: 3; }
#menu .o-tabs { flex: none; width: 170px; padding: 22px 6px 16px 14px; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; border-right: 1.6px solid ${FAINT}; }
#menu .o-tabs .m-item { font-size: clamp(19px, 3vh, 26px); padding: 2px 10px; text-align: left; }
#menu .o-tabs .m-item::after { left: 10px; right: 10px; }
#menu .o-back { margin-top: auto; }
#menu .o-scroll { flex: 1; position: relative; overflow-y: auto; padding: 6px 28px 0 26px; scrollbar-width: thin; scrollbar-color: ${SOFT} transparent; }
#menu .o-section h2 { margin: 16px 0 2px; font-size: 26px; font-weight: normal; display: inline-block; border-bottom: 2px solid ${INK}; filter: url(#charcoal); }
#menu .o-group { margin: 16px 0 2px; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: ${SOFT}; }
#menu .o-row { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 8px 0; border-bottom: 1px dashed ${FAINT}; }
#menu .o-name { font-size: 17px; }
#menu .o-note { font-size: 12px; color: ${SOFT}; margin-top: 1px; }
#menu .o-off .o-name { color: ${SOFT}; }
#menu .o-off .o-note { font-style: italic; }
#menu .o-ctl { flex: none; display: flex; align-items: center; gap: 10px; }
#menu .o-ctl select { font: inherit; font-size: 15px; color: ${INK}; background: rgba(255, 252, 240, 0.55); border: 1.4px solid ${INK}; border-radius: 3px 5px 2px 4px; padding: 3px 6px; width: 230px; cursor: pointer; }
#menu .o-ctl select:disabled { color: ${SOFT}; border-color: ${SOFT}; cursor: default; opacity: 0.6; }
#menu .o-ctl input[type=range] { width: 170px; accent-color: ${INK}; cursor: pointer; }
#menu .o-ctl input[type=range]:disabled { opacity: 0.4; cursor: default; }
#menu .o-val { min-width: 58px; text-align: right; font-size: 15px; }
#menu .o-off .o-val { color: ${SOFT}; }
#menu .o-switch { position: relative; width: 46px; height: 24px; border: 1.6px solid ${INK}; border-radius: 13px 12px 14px 11px; background: rgba(255, 252, 240, 0.55); cursor: pointer; padding: 0; }
#menu .o-switch span { position: absolute; top: 3px; left: 3px; width: 15px; height: 15px; border-radius: 50%; background: ${SOFT}; transition: left 0.18s, background 0.18s; }
#menu .o-switch.o-yes span { left: 24px; background: ${INK}; }
#menu .o-switch:disabled { opacity: 0.4; cursor: default; }
#menu .o-saved { font-size: 12px; color: ${SOFT}; padding: 0 10px; line-height: 1.4; }
@media (max-width: 760px) {
	#menu .o-panel { top: calc(9vh + clamp(38px, 7vh, 68px) * 1.2); bottom: 40px; }
	#menu .o-tabs { width: 104px; padding: 14px 2px 12px 6px; }
	#menu .o-scroll { padding: 4px 12px 0 12px; }
	#menu .o-row { flex-direction: column; align-items: stretch; gap: 6px; }
	#menu .o-ctl select { width: 100%; }
	#menu .o-ctl input[type=range] { flex: 1; width: auto; }
}
@media (max-width: 760px) { #menu .m-side { left: 16px; right: 16px; width: auto; top: auto; bottom: 16px; } #menu .m-list, #menu .m-list.m-aside { top: 40%; left: 50%; } }
`;
document.head.appendChild(style);

const html = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = (t) => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); };
const ui = { side: null, busy: false, msg: '', err: '', seedFor: null, tab: options.SECTIONS[0].id };	// side: 'login', 'signup', 'forgot', 'newPassword', 'load', 'join', 'seed', or null
let root = null, chosen = null;
let opt = null;		// THE OPTIONS being changed (options.js), while their panel is open

// THE OPTIONS' PANEL (see the top): a row's control (options.js: SECTIONS), from what opt has
const title = (name) => name.replace(/\b\w/g, (c) => c.toUpperCase());
const ROW = Object.fromEntries(options.SECTIONS.flatMap((s) => s.rows).filter((r) => r.key).map((r) => [r.key, r]));
const valueOf = (key) => options.TOP_LEVEL.has(key) ? opt[key] : opt.graphics[key];
const decimals = (step) => (String(step).split('.')[1] ?? '').length;
const shownValue = (row, value) => (row.show ? Math.round(value * row.show) : Number(value).toFixed(decimals(row.range[2]))) + (row.unit ?? '');
function rowHtml(row) {
	if (row.group) return `<div class="o-group">${html(row.group)}</div>`;
	const off = !!row.off?.(opt), dis = off ? 'disabled' : '';
	let control, note = off ? row.offNote : row.note;
	if (row.key == 'preset') {
		const names = [['auto', 'Auto (benchmark)'], ...PRESET_NAMES.map((n) => [n, title(n)]), ...(opt.preset == 'custom' ? [['custom', `Custom (from ${title(opt.base)})`]] : [])];
		control = `<select data-o="preset">${names.map(([v, l]) => `<option value="${v}" ${opt.preset == v ? 'selected' : ''}>${html(l)}</option>`).join('')}</select>`;
		if (opt.preset == 'auto') note = `Picked by a short benchmark as the game starts (last time: ${title(options.lastAuto())}), and stepped down if the frame rate falls under 30`;
	} else if (row.toggle) {
		const on = valueOf(row.key);
		control = `<span class="o-val">${on ? 'On' : 'Off'}</span><button class="o-switch ${on ? 'o-yes' : ''}" data-act="otoggle:${row.key}" aria-pressed="${on}" aria-label="${html(row.name)}" ${dis}><span></span></button>`;
	} else if (row.range) {
		const [least, most, step] = row.range, value = valueOf(row.key);
		control = `<input type="range" data-o="${row.key}" min="${least}" max="${most}" step="${step}" value="${value}" aria-label="${html(row.name)}" ${dis}><span class="o-val" data-v="${row.key}">${shownValue(row, value)}</span>`;
	} else {
		const entries = Object.entries(row.choices), value = valueOf(row.key);
		control = `<select data-o="${row.key}" aria-label="${html(row.name)}" ${dis}>${entries.map(([l, v], k) => `<option value="${k}" ${v === value ? 'selected' : ''}>${html(l)}</option>`).join('')}</select>`;
	}
	return `<div class="o-row ${off ? 'o-off' : ''}"><div><div class="o-name">${html(row.name)}</div>${note ? `<div class="o-note">${html(note)}</div>` : ''}</div><div class="o-ctl">${control}</div></div>`;
}
function optionsHtml() {
	const tabs = options.SECTIONS.map((s) => `<button class="m-item ${ui.tab == s.id ? 'm-on' : ''}" data-act="otab:${s.id}">${s.name}</button>`).join('');
	const sections = options.SECTIONS.map((s) => `<div class="o-section" data-section="${s.id}"><h2>${s.name}</h2>${s.rows.map(rowHtml).join('')}</div>`).join('');
	const kept = core.loggedIn() ? 'Kept with your account' : 'Kept in this browser. Log in to keep them with your account';
	return `<div class="o-panel" role="dialog" aria-label="Options"><div class="o-tabs">${tabs}<div class="o-back"><div class="o-saved">${kept}</div><button class="m-item" data-act="ooptions:close">Back</button></div></div>
		<div class="o-scroll">${sections}<div class="o-end"></div></div></div>`;
}
// (after it is written: room under the last part, so each part can be scrolled to the top; and the tab of the part scrolled to)
function fitOptions(scrollTop) {
	const scroll = root.querySelector('.o-scroll');
	if (!scroll) return;
	const parts = [...scroll.querySelectorAll('.o-section')];
	scroll.querySelector('.o-end').style.height = Math.max(0, scroll.clientHeight - parts.at(-1).offsetHeight - 8) + 'px';
	scroll.scrollTop = scrollTop ?? 0;
	scroll.addEventListener('scroll', () => {
		let on = parts[0];
		for (const part of parts) if (part.offsetTop <= scroll.scrollTop + scroll.clientHeight * 0.35) on = part;
		ui.tab = on.dataset.section;
		for (const tab of root.querySelectorAll('[data-act^="otab:"]')) tab.classList.toggle('m-on', tab.dataset.act == 'otab:' + ui.tab);
	});
}

function render() {
	if (!root) return;
	const scrolled = root.querySelector('.o-scroll')?.scrollTop;
	const A = core.account, dis = ui.busy ? 'disabled' : '';
	const saves = (A.slots ?? []).filter(Boolean).length;
	const account = A.session
		? `<b>${html(A.profile?.username ?? A.session.user.email)}</b><button data-act="logout" ${dis}>Log out</button><button data-act="side:newPassword">Password</button>`
		: `<button data-act="side:login">Log in</button><button data-act="side:signup">Sign up</button>`;
	let side = '';
	if (ui.side == 'login') side = `<h3>Log in</h3><label>Email</label><input data-f="email" type="email" autocomplete="email"><label>Password</label><input data-f="password" type="password" autocomplete="current-password">
		<div><button class="m-btn" data-act="login" ${dis}>Log in</button><button class="m-link" data-act="side:forgot">Forgot password</button><button class="m-link" data-act="side:signup">Sign up</button></div>`;
	else if (ui.side == 'signup') side = `<h3>Sign up</h3><div class="m-when" style="font-size:13px; color:${SOFT};">Three saves kept on the site, to load from anywhere</div>
		<label>Username</label><input data-f="username" autocomplete="username" maxlength="20"><label>Email</label><input data-f="email" type="email" autocomplete="email"><label>Password</label><input data-f="password" type="password" autocomplete="new-password">
		<label style="display:flex; gap:8px; align-items:flex-start; color:${INK}; font-size:13px; margin-top:10px;"><input data-f="agree" type="checkbox" style="width:auto; margin-top:3px;"><span>I agree to the <a href="#" data-act="terms" style="color:${INK};">Terms of Use</a>, and have read the <a href="#" data-act="privacy" style="color:${INK};">Privacy Policy</a></span></label>
		<div><button class="m-btn" data-act="signup" ${dis}>Sign up</button><button class="m-link" data-act="side:login">I have an account</button></div>`;
	else if (ui.side == 'forgot') side = `<h3>A new password</h3><label>Email</label><input data-f="email" type="email" autocomplete="email">
		<div><button class="m-btn" data-act="forgot" ${dis}>Email me a link</button><button class="m-link" data-act="side:login">Back</button></div>`;
	else if (ui.side == 'newPassword') side = `<h3>Set a password</h3><label>New password</label><input data-f="password" type="password" autocomplete="new-password">
		<div><button class="m-btn" data-act="setPassword" ${dis}>Set it</button><button class="m-link" data-act="side:">Not now</button></div>`;
	else if (ui.side == 'load') {
		const rows = (A.slots ?? Array(core.SLOTS).fill(undefined)).map((s, k) => s === undefined ? `<button class="m-slot" disabled>Slot ${k + 1} · …</button>`
			: s ? `<button class="m-slot" data-act="load:${k + 1}" ${dis}><b>${html(s.name || 'Day ' + s.day)}</b><div class="m-when">Slot ${k + 1} · day ${s.day} · ${html(when(s.updated_at))}</div></button>`
			: `<button class="m-slot" disabled>Slot ${k + 1} · empty</button>`).join('');
		side = `<h3>Load a save</h3>${rows}<div><button class="m-link" data-act="side:">Close</button></div>`;
	} else if (ui.side == 'join') {
		let name = '';
		try { name = localStorage.getItem('huntName') || ''; } catch (e) { /* */ }
		side = `<h3>Join a game</h3><label>Your name</label><input data-f="name" maxlength="20" value="${html(name)}"><label>Room code (the host's)</label><input data-f="code" maxlength="8" style="text-transform:uppercase; letter-spacing:0.2em;">
			<div><button class="m-btn" data-act="join" ${dis}>Join</button><button class="m-link" data-act="side:">Close</button></div>
			<div style="margin-top:10px; font-size:12px; line-height:1.45; color:${SOFT};">Games are hosted by the players themselves: the host will see your IP address, and you theirs. Join only people you trust. The host has to let you in.</div>`;
	} else if (ui.side == 'seed') {
		side = `<h3>${ui.seedFor == 'survival' ? 'New Survival' : 'New Observation'}</h3><label>World seed</label><input data-f="seed" maxlength="40" placeholder="Blank for the usual world" autocomplete="off">
			<div style="margin-top:6px; font-size:12px; line-height:1.45; color:${SOFT};">A number, or any word. The same seed always makes the same world.</div>
			<div><button class="m-btn" data-act="begin" ${dis}>Start</button><button class="m-link" data-act="randomSeed">Random</button><button class="m-link" data-act="side:">Back</button></div>`;
	}
	const typed = Object.fromEntries([...root.querySelectorAll('[data-f]')].map((el) => [el.dataset.f, el.type == 'checkbox' ? el.checked : el.value]));
	root.innerHTML = `<div class="m-title">Cosonio</div>
		<div class="m-account">${account}</div>
		${opt ? optionsHtml() : `<div class="m-list ${side || ui.msg || ui.err ? 'm-aside' : ''}">
			<button class="m-item ${ui.side == 'seed' && ui.seedFor == 'survival' ? 'm-on' : ''}" data-act="new:survival" ${dis}>New Survival</button>
			<button class="m-item ${ui.side == 'seed' && ui.seedFor == 'observe' ? 'm-on' : ''}" data-act="new:observe" ${dis}>New Observation</button>
			<button class="m-item" data-act="new:war" ${dis}>War Mode</button>
			<button class="m-item" data-act="new:horde" ${dis}>Horde Mode</button>
			<button class="m-item ${ui.side == 'load' ? 'm-on' : ''}" data-act="side:load" ${saves && !ui.busy ? '' : 'disabled'} title="${A.session ? (saves ? '' : 'No saves on your account yet') : 'Log in to load your saves'}">Load Save</button>
			<button class="m-item ${ui.side == 'join' ? 'm-on' : ''}" data-act="side:join" ${dis}>Join Game</button>
			<button class="m-item" data-act="ooptions:open" ${dis}>Options</button>
		</div>`}
		<button class="m-small" data-act="terms" style="position:absolute; left:50%; bottom:14px; transform:translateX(-50%);">Terms of Use</button>
		<button class="m-corner" data-act="privacy" title="Privacy Policy"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 2.5 L20 5.5 V11.5 C20 16.5 16.5 20 12 21.5 C7.5 20 4 16.5 4 11.5 V5.5 Z" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><rect x="8.8" y="10.5" width="6.4" height="5.2" rx="0.8" fill="${INK}"/><path d="M10 10.5 V9 a2 2 0 0 1 4 0 V10.5" fill="none" stroke="${INK}" stroke-width="1.6"/></svg><span>Privacy</span></button>
		${!opt && (side || ui.msg || ui.err) ? `<div class="m-side">${side}${ui.msg ? `<div class="m-msg">${html(ui.msg)}</div>` : ''}${ui.err ? `<div class="m-err">${html(ui.err)}</div>` : ''}</div>` : ''}`;
	for (const el of root.querySelectorAll('[data-f]')) if (typed[el.dataset.f] !== undefined && el.type != 'password') { if (el.type == 'checkbox') el.checked = typed[el.dataset.f]; else el.value = typed[el.dataset.f]; }
	root.querySelector('.m-side input')?.focus();
	if (opt) fitOptions(scrolled);
}
const field = (name) => root.querySelector(`[data-f="${name}"]`)?.value.trim() ?? '';
const password = () => root.querySelector('[data-f="password"]')?.value ?? '';
// (what is typed read before the panel is written again for the wait: a password box is written again empty)
async function run(work) {
	ui.busy = true; ui.err = ''; ui.msg = ''; render();
	try { ui.msg = (await work()) ?? ''; } catch (e) { ui.err = e.message || String(e); }
	ui.busy = false; render();
}
function start(mode, more = {}) {
	if (pushTimer) { clearTimeout(pushTimer); pushOptions(); }		// (the options' last change sent on: the game does not wait for it)
	if (chosen) chosen({ mode, ...more });
	chosen = null;
	root.style.opacity = '0';
	setTimeout(() => { root.remove(); root = null; }, 420);
	showLoading('Getting ready');
}
// THE WORLD'S SEED (see the top): what was typed, made a number from 0 to 999999 (a word: its hash, FNV-1a); null for the usual world
function seedFrom(text) {
	text = text.trim();
	if (!text) return null;
	if (/^\d+$/.test(text)) return Number(text.slice(-6));
	let h = 2166136261;
	for (const ch of text.toLowerCase()) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
	return h % 1000000;
}
function newGame(kind, seed = null) {
	if (kind == 'survival') {
		// (a new Survival game: what this browser kept of the last one cleared, SURVIVAL_KEYS)
		const keys = [];
		try { for (let k = 0; k < localStorage.length; k++) if (SURVIVAL_KEYS(localStorage.key(k))) keys.push(localStorage.key(k)); } catch (e) { /* */ }
		if (keys.length && !confirm('Start a new Survival game? The game kept in this browser is cleared (the saves on your account are kept).')) return;
		for (const key of keys) localStorage.removeItem(key);
	}
	start(MODES[kind], seed === null ? {} : { seed });
}

// THE OPTIONS SYNCED (options.js): every change kept in the browser at once and sent to the account a moment after (PUSH_MS: a slider
//		dragged is one send). Logged in (or the account told again), the account's are taken unless this browser's are newer and its own
//		(or made while logged out); this browser's newer ones are sent up
const PUSH_MS = 1200;
let pushTimer = 0;
function pushOptions() {
	pushTimer = 0;
	if (!core.loggedIn()) return;
	core.putOptions(options.forAccount(options.load())).catch((e) => console.warn('menu: the options not kept with the account', e));
}
function changedOptions() {
	opt.updated = Date.now();
	if (core.loggedIn()) opt.owner = core.account.session.user.id;
	options.store(opt);
	clearTimeout(pushTimer);
	pushTimer = setTimeout(pushOptions, PUSH_MS);
}
function syncOptions() {
	if (!core.loggedIn()) return;
	const id = core.account.session.user.id, mine = options.load(), theirs = options.clean(core.accountOptions());
	if (theirs && (mine.owner && mine.owner != id || theirs.updated >= mine.updated)) {
		if (mine.owner == id && theirs.updated == mine.updated) return;
		theirs.owner = id;
		options.store(theirs);
		if (opt) { opt = theirs; render(); }
	} else if (mine.updated > (theirs?.updated ?? 0)) {
		mine.owner = id;
		options.store(mine);
		if (opt) opt.owner = id;
		clearTimeout(pushTimer);
		pushOptions();
	}
}
function optionChanged(event) {
	const el = event.target.closest?.('[data-o]');
	if (!el || !opt || !root) return;
	const key = el.dataset.o;
	if (key == 'preset') options.choosePreset(opt, el.value);
	else {
		const row = ROW[key];
		options.setRow(opt, key, row.range ? Number(el.value) : Object.values(row.choices)[Number(el.value)]);
	}
	changedOptions();
	render();
}
// (a slider as it is dragged: its value, without writing the panel again)
function optionSliding(event) {
	const el = event.target.closest?.('input[type=range][data-o]');
	if (!el || !opt) return;
	const row = ROW[el.dataset.o];
	options.setRow(opt, row.key, Number(el.value));
	const shown = root.querySelector(`[data-v="${row.key}"]`);
	if (shown) shown.textContent = shownValue(row, Number(el.value));
}
async function loadFrom(bytes) {
	await core.startSave(bytes);
	start('Hunting', { loaded: true });
}
// THE TERMS OF USE (see the top): agreed to now, if they are not already (by the account, or on this visit); an account logged in keeps it
let agreedNow = false;
async function terms() {
	if (core.termsAgreed(TERMS_VERSION)) return;
	if (!agreedNow) { await showTerms(); agreedNow = true; }
	if (core.loggedIn()) { try { await core.agreeTerms(TERMS_VERSION); } catch (e) { console.warn('menu: the terms not kept with the account', e); } }
}
function clicked(event) {
	const el = event.target.closest('[data-act]');
	if (!el || el.disabled) return;
	if (el.dataset.act == 'terms') { event.preventDefault(); showTerms({ agree: false }); return; }
	if (el.dataset.act == 'privacy') { event.preventDefault(); showPrivacy(); return; }
	const [act, arg] = el.dataset.act.split(':');
	if (act == 'side') { ui.side = arg || null; ui.err = ui.msg = ''; render(); if (arg == 'load' && core.loggedIn()) run(() => core.loadSlots().then(() => '')); return; }
	if (act == 'ooptions') { opt = arg == 'open' ? options.load() : null; ui.side = null; ui.err = ui.msg = ''; ui.tab = options.SECTIONS[0].id; render(); return; }
	if (act == 'otab') {
		const part = root.querySelector(`.o-section[data-section="${arg}"]`), scroll = root.querySelector('.o-scroll');
		if (part && scroll) scroll.scrollTo({ top: part.offsetTop - 4, behavior: 'smooth' });
		return;
	}
	if (act == 'otoggle') { options.setRow(opt, arg, !valueOf(arg)); changedOptions(); render(); return; }
	if (act == 'randomSeed') { const box = root.querySelector('[data-f="seed"]'); if (box) box.value = String(Math.floor(Math.random() * 1000000)); return; }
	if (act == 'new') {
		// (Survival and Observation: the seed asked for first)
		if (arg == 'survival' || arg == 'observe') { ui.side = 'seed'; ui.seedFor = arg; ui.err = ui.msg = ''; render(); return; }
		newGame(arg);
	}
	else if (act == 'begin') newGame(ui.seedFor, seedFrom(field('seed')));
	else if (act == 'login') { const email = field('email'), pass = password(); run(async () => { await core.logIn(email, pass); await terms(); ui.side = (core.account.slots ?? []).some(Boolean) ? 'load' : null; return `Logged in as ${core.account.profile?.username}`; }); }
	else if (act == 'signup') {
		if (!root.querySelector('[data-f="agree"]')?.checked) { ui.err = 'Tick the box to agree to the Terms of Use'; ui.msg = ''; render(); return; }
		const name = field('username'), email = field('email'), pass = password(); run(async () => { const r = await core.signUp(name, email, pass, TERMS_VERSION); ui.side = core.loggedIn() ? null : 'login'; return r; }); }
	else if (act == 'forgot') { const email = field('email'); run(() => core.sendReset(email)); }
	else if (act == 'setPassword') { const pass = password(); run(async () => { const r = await core.setPassword(pass); ui.side = null; return r; }); }
	else if (act == 'logout') run(async () => { await core.logOut(); ui.side = null; return 'Logged out'; });
	else if (act == 'load') run(async () => { await loadFrom(await core.slotBytes(Number(arg))); return ''; });
	else if (act == 'join') {
		const code = field('code').toUpperCase(), name = field('name');
		if (!/^[A-Z0-9]{8}$/.test(code)) { ui.err = 'A room code is 8 letters'; render(); return; }
		try { if (name) localStorage.setItem('huntName', name.slice(0, 20)); } catch (e) { /* */ }
		start('Hunting', { join: code });
	}
}

// THE MENU, shown: given back once something is chosen (see the top)
export async function startMenu() {
	if (core.saveWaiting()) {
		hideLoading();
		try { await core.emailLink(); } catch (e) { /* (offline) */ }
		await terms();
		showLoading('Loading the save');
		return { mode: 'Hunting', loaded: true };
	}
	hideLoading();
	root = document.createElement('div');
	root.id = 'menu';
	document.body.appendChild(root);
	root.addEventListener('click', clicked);
	root.addEventListener('keydown', (event) => { if (event.key == 'Enter') root.querySelector('.m-side .m-btn')?.click(); });
	root.addEventListener('change', optionChanged);
	root.addEventListener('input', optionSliding);
	// (Escape: the options' panel shut)
	document.addEventListener('keydown', (event) => { if (event.key == 'Escape' && root && opt) { opt = null; render(); } });
	core.onAccount(() => { syncOptions(); render(); });
	syncOptions();
	render();
	// (back from an email's link: logged in, or to set a new password)
	// (and the terms agreed to, once it is known whether the account has: THE TERMS OF USE)
	core.emailLink().then((kind) => { if (kind == 'recovery') ui.side = 'newPassword'; else if (kind == 'login') ui.msg = `Logged in as ${core.account.profile?.username}`; render(); })
		.catch((e) => { ui.err = e.message || String(e); render(); })
		.finally(() => terms());
	return new Promise((resolve) => { chosen = resolve; });
}
