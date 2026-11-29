import { INK, SOFT, HAND, PAPER } from './charcoal.js'

/*
	THE TERMS OF USE (the main menu's, menu.js): what a player agrees to before playing. Shown over the menu (showTerms) on every visit to
	one not logged in; one logged in agrees once, and it is kept with their account (accountCore.js: agreeTerms), until the terms change
	(TERMS_VERSION: a new one asks again). Signing up agrees to them (the box ticked). Nothing of the game is imported here.
	Not legal advice: a plain statement of the rules, written for a personal project.
*/
export const TERMS_VERSION = 1;
const UPDATED = 'November 2026';

export const TERMS_HTML = `
<p><b>Cosonio</b> is a personal project, free to play. By playing it, or making an account, you agree to these terms. If you do not agree,
please do not use it.</p>
<p><b>1. Age.</b> You must be 13 or older to make an account or play online with others.</p>
<p><b>2. Multiplayer is peer to peer.</b> There is no game server: games are hosted on the players' own computers, and the players connect to each
other directly. <b>Everyone in a game can see the IP address of the players they are connected to</b> (the host sees everyone's; everyone sees the
host's). Only host or join games with people you trust.</p>
<p><b>3. What you must not do.</b> You must not use Cosonio, or anything you learn through it (including other players' IP addresses), to:</p>
<ul>
	<li>commit or attempt any cybercrime: hacking, attacking, overloading or flooding another player's computer, network or connection,
	spreading malware, or getting into anything you are not allowed to;</li>
	<li>track, look up, collect, store, publish or share another player's IP address, location or personal information, or dox anyone;</li>
	<li>harass, threaten, stalk or impersonate anyone;</li>
	<li>tamper with the game or its messages to harm other players or their devices, or to get into anyone else's account or saves.</li>
</ul>
<p><b>4. Your account.</b> Keep your password to yourself. Your email address is used only for your account (signing in, confirming it,
resetting your password); your saves are kept with it. Accounts that break these terms may be suspended or deleted, and their saves with them.</p>
<p><b>5. No guarantee.</b> Cosonio is provided as it is, with no warranty of any kind. It may change, stop working, or lose saves.</p>
<p><b>6. Responsibility.</b> As far as the law allows, the maker of Cosonio is not responsible for what other players do, for anything that
happens through a connection between players, or for any loss of data. You are responsible for what you do.</p>
<p><b>7. Changes.</b> These terms may be updated; when they are, you will be asked to agree again.</p>
<p style="color:${SOFT};">Last updated ${UPDATED} · version ${TERMS_VERSION}</p>`;

const style = document.createElement('style');
style.textContent = `
#terms { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; background: rgba(30, 22, 14, 0.55); font-family: ${HAND}; color: ${INK}; }
#terms .t-page { width: min(640px, calc(100vw - 32px)); max-height: calc(100vh - 40px); display: flex; flex-direction: column; background: url(${PAPER}); border: 1.8px solid ${INK}; border-radius: 4px 7px 3px 6px; box-shadow: 0 12px 50px rgba(0,0,0,0.6); }
#terms h2 { margin: 16px 22px 6px; font-size: 22px; filter: url(#charcoal); }
#terms .t-body { overflow-y: auto; padding: 0 22px; font-size: 14px; line-height: 1.5; }
#terms .t-body ul { margin: 0 0 8px; padding-left: 22px; }
#terms .t-body li { margin-bottom: 4px; }
#terms .t-foot { padding: 12px 22px 16px; border-top: 1px dashed rgba(43, 37, 32, 0.3); display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
#terms button { font: inherit; font-size: 15px; color: ${INK}; background: transparent; border: 1.6px solid ${INK}; border-radius: 4px 2px 5px 3px; padding: 3px 14px; cursor: pointer; }
#terms button:hover { background: rgba(43, 37, 32, 0.12); }
#terms .t-note { font-size: 13px; color: ${SOFT}; }
`;
document.head.appendChild(style);

// shown: true once agreed. agree: false only to read them (a Close for it). declined: what is said if they decline
export function showTerms({ agree = true, declined = 'You need to agree to the Terms of Use to play' } = {}) {
	document.getElementById('terms')?.remove();
	const root = document.createElement('div');
	root.id = 'terms';
	root.innerHTML = `<div class="t-page"><h2>Terms of Use</h2><div class="t-body">${TERMS_HTML}</div><div class="t-foot">
		${agree ? '<button data-t="yes">I agree</button><button data-t="no">Decline</button><span class="t-note"></span>' : '<button data-t="close">Close</button>'}</div></div>`;
	document.body.appendChild(root);
	return new Promise((resolve) => {
		root.addEventListener('click', (event) => {
			const b = event.target.closest('[data-t]');
			if (!b) return;
			if (b.dataset.t == 'no') { root.querySelector('.t-note').textContent = declined; return; }
			root.remove();
			resolve(b.dataset.t == 'yes');
		});
	});
}
