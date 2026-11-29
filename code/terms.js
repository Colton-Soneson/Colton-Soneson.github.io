import { INK, SOFT, HAND, PAPER } from './charcoal.js'

/*
	THE TERMS OF USE (the main menu's, menu.js): what a player agrees to before playing. Shown over the menu (showTerms) on every visit to
	one not logged in; one logged in agrees once, and it is kept with their account (accountCore.js: agreeTerms), until the terms change
	(TERMS_VERSION: a new one asks again). Signing up agrees to them (the box ticked). Nothing of the game is imported here.
	THE PRIVACY POLICY (showPrivacy: from the main menu's corner, and the terms): what is kept about a player, where, and what for.
	Not legal advice: a plain statement of the rules, written for a personal project.
*/
export const TERMS_VERSION = 4;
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
	<li>tamper with the game or its messages to harm other players or their devices, or to get into anyone else's account or saves;</li>
	<li>attack Cosonio's database or accounts: that is, send anything to them other than through the game as it is played. In particular, you
	must not change, forge, rebuild or replace a save (your own or anyone else's) outside the game, whether on its way to the database or once it
	is there, nor read, change or delete anything that is not yours, nor flood the service with requests.</li>
</ul>
<p><b>4. Your account.</b> Keep your password to yourself. Your email address is used only for your account (signing in, confirming it,
resetting your password), so that your saves are kept for you: see the <a href="#" data-t="privacy" style="color:${INK};">Privacy Policy</a>. Accounts that break these terms may be suspended or deleted, and their saves with them.</p>
<p><b>5. Saves.</b> Saves are kept only on accounts, in up to three slots: to keep your game, make an account. There are no save files to
download or to load. A save is made and loaded by the game alone. Changing one by any other means (by hand, with other software, or by sending
the database a save the game did not make) breaks these terms, and is treated as an attack on the service: the account is deleted, with its
saves, and it may be reported where the law allows. Doing it to someone else's account or saves is getting into a computer system without
permission, which is against the law in most countries.</p>
<p><b>6. No guarantee.</b> Cosonio is provided as it is, with no warranty of any kind. It may change, stop working, or lose saves.</p>
<p><b>7. Responsibility.</b> As far as the law allows, the maker of Cosonio is not responsible for what other players do, for anything that
happens through a connection between players, or for any loss of data. You are responsible for what you do.</p>
<p><b>8. Changes.</b> These terms may be updated; when they are, you will be asked to agree again.</p>
<p style="color:${SOFT};">Last updated ${UPDATED} · version ${TERMS_VERSION}</p>`;

export const PRIVACY_VERSION = 4;
export const PRIVACY_HTML = `
<p>Cosonio is a personal project. This says what is kept about you, where, and why. In short: <b>an account is only there to keep your
saves, and your email address is only used for that account.</b> Nothing is sold, shared for advertising, or used to track you.</p>
<p><b>1. Playing without an account.</b> Nothing about you is sent to us. The game keeps its progress in your own browser (its local storage:
your Survival game, your settings, the name you play under), and you can clear it at any time by clearing the site's data in your browser.
To keep saves you can load again (from anywhere), you need an account: there are no save files to download or load.
There are no advertising or analytics cookies, and no tracking.</p>
<p><b>2. Your account.</b> If you make one, these are kept with it:</p>
<ul>
	<li><b>your email address</b>: used only to sign you in, to confirm the account is yours, and to send you a link if you forget your password.
	It is never shown to other players, never used for newsletters or advertising, and never sold or given to anyone;</li>
	<li><b>your username</b>: so the game can greet you; other players do not see it unless you choose it as your name in a game;</li>
	<li><b>your password</b>, but not in a form anyone can read: see 4;</li>
	<li><b>your saves</b> (up to three): your game as the game saved it, with the names and days you gave them. Only the game makes and loads
	them; changing one by any other means is against the <a href="#" data-t="terms" style="color:${INK};">Terms of Use</a> (5);</li>
	<li><b>when you agreed to the Terms of Use</b>, and which version.</li>
</ul>
<p><b>3. Where it is kept: Supabase.</b> Accounts and saves are kept by <a href="https://supabase.com" target="_blank" rel="noopener" style="color:${INK};">Supabase</a>,
a hosting service, which stores and processes them for Cosonio (on servers it runs with its own cloud providers). Supabase also sends the
account emails (confirming your account, resetting your password). Supabase keeps records of how its service is used (such as logs of
requests, which can include IP addresses) for its own running and security; how long it keeps those, and what else it does, is set out in
<a href="https://supabase.com/privacy" target="_blank" rel="noopener" style="color:${INK};">Supabase's privacy policy</a>.</p>
<p><b>4. Signing in, and your password.</b> Signing up and signing in are handled by Supabase's account service, with your email address and a
password (not through Google or any other outside account). Your password goes straight to Supabase over an encrypted connection and is stored
only as a one-way hash, so <b>the maker of Cosonio never sees or can read your password</b>: only your email address, your username and your
saves. Once you are signed in, Supabase gives your browser sign-in tokens (an access token that expires within the hour, and a refresh token to
get a new one: the same kind of tokens as OAuth uses), which your browser keeps so you stay signed in. Signing out ends them. The rules on the
database only ever let an account read and change its own saves.</p>
<p><b>5. How long it is kept.</b> For as long as your account exists. Ask, and your account, your email address and your saves are deleted;
anything still left in Supabase's own short-term records goes as they expire.</p>
<p><b>6. Multiplayer.</b> Games are hosted by the players themselves (peer to peer), so <b>the players you connect to can see your IP address</b>,
and you theirs; Cosonio does not collect it. When you use a room code, a free public matchmaking service (PeerJS's) passes the connection
details between the two of you, and connection helpers (Google's STUN servers) help your browsers find each other: both see your IP address
while they do. Only play with people you trust.</p>
<p><b>7. The website itself.</b> The site is hosted by GitHub Pages, and some of its code is downloaded from public libraries (cdnjs, jsDelivr):
like any website, they receive your IP address and browser details when your browser asks them for the files, under their own policies.</p>
<p><b>8. Children.</b> Cosonio is not for anyone under 13, and accounts are not to be made for them.</p>
<p><b>9. Your choices.</b> You can play without an account. You can ask for your account and saves to be deleted, or for a copy of what is
kept about you, by contacting the maker through <a href="https://github.com/Colton-Soneson" target="_blank" rel="noopener" style="color:${INK};">GitHub</a>.</p>
<p><b>10. Changes.</b> If this changes, the date below changes with it.</p>
<p style="color:${SOFT};">Last updated ${UPDATED} · version ${PRIVACY_VERSION}</p>`;

const style = document.createElement('style');
style.textContent = `
.terms { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; background: rgba(30, 22, 14, 0.55); font-family: ${HAND}; color: ${INK}; }
.terms .t-page { width: min(640px, calc(100vw - 32px)); max-height: calc(100vh - 40px); display: flex; flex-direction: column; background: url(${PAPER}); border: 1.8px solid ${INK}; border-radius: 4px 7px 3px 6px; box-shadow: 0 12px 50px rgba(0,0,0,0.6); }
.terms h2 { margin: 16px 22px 6px; font-size: 22px; filter: url(#charcoal); }
.terms .t-body { overflow-y: auto; padding: 0 22px; font-size: 14px; line-height: 1.5; }
.terms .t-body ul { margin: 0 0 8px; padding-left: 22px; }
.terms .t-body li { margin-bottom: 4px; }
.terms .t-foot { padding: 12px 22px 16px; border-top: 1px dashed rgba(43, 37, 32, 0.3); display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.terms button { font: inherit; font-size: 15px; color: ${INK}; background: transparent; border: 1.6px solid ${INK}; border-radius: 4px 2px 5px 3px; padding: 3px 14px; cursor: pointer; }
.terms button:hover { background: rgba(43, 37, 32, 0.12); }
.terms .t-note { font-size: 13px; color: ${SOFT}; }
`;
document.head.appendChild(style);

// shown: true once agreed. agree: false only to read them (a Close for it). declined: what is said if they decline. title, body: another
//		page shown the same way (THE PRIVACY POLICY); read from over the terms, they come back once it is closed
export function showTerms({ agree = true, declined = 'You need to agree to the Terms of Use to play', title = 'Terms of Use', body = TERMS_HTML } = {}) {
	const was = document.getElementById('terms');
	if (was && !agree) was.style.display = 'none';
	else was?.remove();
	const root = document.createElement('div');
	if (agree) root.id = 'terms';
	root.className = 'terms';
	root.innerHTML = `<div class="t-page"><h2>${title}</h2><div class="t-body">${body}</div><div class="t-foot">
		${agree ? '<button data-t="yes">I agree</button><button data-t="no">Decline</button><span class="t-note"></span>' : '<button data-t="close">Close</button>'}</div></div>`;
	document.body.appendChild(root);
	return new Promise((resolve) => {
		root.addEventListener('click', (event) => {
			const b = event.target.closest('[data-t]');
			if (!b) return;
			if (b.dataset.t == 'privacy') { event.preventDefault(); showPrivacy(); return; }
			if (b.dataset.t == 'terms') { event.preventDefault(); showTerms({ agree: false }); return; }
			if (b.dataset.t == 'no') { root.querySelector('.t-note').textContent = declined; return; }
			root.remove();
			if (was && !agree) was.style.display = '';
			resolve(b.dataset.t == 'yes');
		});
	});
}
// THE PRIVACY POLICY (see the top), to read
export const showPrivacy = () => showTerms({ agree: false, title: 'Privacy Policy', body: PRIVACY_HTML });
