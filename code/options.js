import { PRESETS, PRESET_NAMES } from './graphicsPresets.js';
import { RESOLUTIONS } from './display.js';

/*
	THE OPTIONS: the player's own graphics, sound and general settings, set from the main menu's Options (menu.js) before any of the
	game is loaded, and put into the settings once it is (imguiLoader.js: optionSettings; controlsHelp.js reads showKeyHints).
	Kept in this browser (STORED) and with the account logged in (its own metadata, as the terms are: accountCore.js putOptions), so a
	player has them on any machine they log in from. Of the two, the newer is kept (updated); an account's own always over what another
	account left in this browser (owner).
	NOT THE WORLD: every setting here is a joiner's own (net.js LOCAL_KEYS: how well it draws, how loud), so the world made, a save,
	and a host's world are the same whatever they say.
	THE PRESET: 'auto' (a short benchmark picks it as the game starts, and steps it down while the frame rate is low: graphicsPresets.js),
	one of PRESET_NAMES, or 'custom': a setting a preset sets changed by hand (base: the preset it was changed from, which sets all the
	rest). The settings a preset sets are shown as that preset has them; the rest (the render resolution, the cloud's look, the
	sliders under each effect...) are the player's whatever the preset, and only put in once changed from settings.js's own (def).
	UPSCALING and ANTI-ALIASING are one setting in the game (antiAliasing), two here: upscaling on, the anti-aliasing is its own (FSR's)
	and the other is greyed out.
*/
export const STORED = 'cosonioOptions';
const AUTO_PRESET = 'cosonioAutoPreset';		// the preset the benchmark last landed on (imguiLoader.js: rememberAuto)
const DEPTH = 'reversedDepth';					// (depthMode.js's REMEMBERED: decided as the game loads, from the preset chosen here)

export const UPSCALING = { 'Off': 'off', 'FSR 3 Quality (1.5x)': 'fsr-quality', 'FSR 3 Balanced (1.7x)': 'fsr-balanced', 'FSR 3 Performance (2x)': 'fsr-performance' };
export const ANTI_ALIASING = { 'SMAA': 'smaa', 'FXAA': 'fxaa', 'TAA': 'taa', 'TAA + FXAA': 'taa+fxaa', 'FSR 3 Native AA': 'fsr-native', 'Off': 'off' };

// THE ROWS, in the order shown: { group } a heading, or { key, name, note, and one of: choices { label: value }, toggle, range [least,
//		most, step] (shown times show, with unit) }, def: settings.js's own (for those no preset sets: put in only once changed from this),
//		off(options): greyed out (offNote says why). Only what draws: nothing the world is made from (net.js LOCAL_KEYS)
const g = (o) => o.graphics;
const postOff = (o) => !g(o).enablePostEffects;
const POST_NOTE = 'Screen effects are off';
const toggled = (key, why) => ({ off: (o) => !g(o)[key], offNote: why });
const screened = (key, why) => ({ off: (o) => postOff(o) || !g(o)[key], offNote: why });
const DYNAMIC_ONLY = { off: (o) => g(o).cloudResolution != 0, offNote: 'Only with dynamic cloud resolution' };
const MIDDLE_ONLY = { off: (o) => g(o).cloudLayers < 3, offNote: 'Only with three cloud layers' };
const HIGH_ONLY = { off: (o) => g(o).cloudLayers < 2, offNote: 'Only with a high cloud layer' };
export const SECTIONS = [
	{ id: 'general', name: 'General', rows: [
		{ key: 'showKeyHints', name: 'Key Hints', toggle: true, note: 'What the keys do, on the left of the screen' },
	] },
	{ id: 'sound', name: 'Sound', rows: [
		{ key: 'soundVolume', name: 'Master Volume', range: [0, 1, 0.01], show: 100, unit: '%' },
	] },
	{ id: 'graphics', name: 'Graphics', rows: [
		{ key: 'preset', name: 'Graphics Preset', note: 'Changing any setting a preset sets makes it Custom' },

		{ group: 'Display' },
		{ key: 'renderResolution', name: 'Render Resolution', choices: RESOLUTIONS, def: 1080, note: 'Pixels the picture is drawn with, across the short side' },
		{ key: 'dynamicResolution', name: 'Dynamic Resolution', toggle: true, note: 'Draws at less while the frame rate is under the target' },
		{ key: 'dynamicResolutionTarget', name: 'Target Frame Rate', range: [0, 60, 1], unit: ' fps', def: 30, ...toggled('dynamicResolution', 'Dynamic resolution is off') },
		{ key: 'upscaling', name: 'Upscaling', choices: UPSCALING, note: 'Draws at less and upscales to the screen' },
		{ key: 'aa', name: 'Anti-Aliasing', choices: ANTI_ALIASING, off: (o) => g(o).upscaling != 'off', offNote: 'Upscaling smooths the edges itself' },
		{ key: 'fxaaSubpixel', name: 'FXAA Softening', range: [0, 1, 0.05], def: 0.75, off: (o) => g(o).upscaling != 'off' || !g(o).aa.includes('fxaa'), offNote: 'Only with FXAA' },
		{ key: 'anisotropicFiltering', name: 'Anisotropic Filtering', choices: { '1x (off)': 1, '2x': 2, '4x': 4, '8x': 8, '16x': 16 }, note: 'Keeps the ground sharp at low angles' },
		{ key: 'painterly', name: 'Painterly', toggle: true, def: false, note: 'Paints the picture over in brush strokes' },
		{ key: 'painterlyBrushWidth', name: 'Brush Width', range: [0.25, 4, 0.05], def: 1, ...toggled('painterly', 'Painterly is off') },

		{ group: 'View Distance' },
		{ key: 'worldViewDistance', name: 'World Render Distance', range: [1000, 8000, 250], unit: ' m', def: 2500, note: 'How far the near world is drawn in full' },
		{ key: 'landOcclusion', name: 'Hide What the Land Hides', toggle: true, def: true, note: 'Skips drawing what is behind hills' },

		{ group: 'Lighting and Shadows' },
		{ key: 'enableSunShadows', name: 'Tree and Bush Shadows', toggle: true, note: 'Sun shadows from the trees and bushes' },
		{ key: 'shadowMapPCFKernelSize', name: 'Shadow Softening', range: [0, 8, 1], note: 'Samples blended along a shadow\'s edge' },
		{ key: 'enablePostEffects', name: 'Screen Effects', toggle: true, def: true, note: 'Contact shadows, ambient occlusion and water reflections' },
		{ key: 'enableScreenShadows', name: 'Contact Shadows', toggle: true, off: postOff, offNote: POST_NOTE },
		{ key: 'screenShadowStrength', name: 'Contact Shadow Strength', range: [0, 1, 0.01], show: 100, unit: '%', def: 1, ...screened('enableScreenShadows', 'Contact shadows are off') },
		{ key: 'screenShadowThickness', name: 'Contact Shadow Thickness', range: [0.0005, 0.04, 0.0005], def: 0.005, ...screened('enableScreenShadows', 'Contact shadows are off') },
		{ key: 'screenShadowContrast', name: 'Contact Shadow Contrast', range: [1, 8, 0.1], def: 4, ...screened('enableScreenShadows', 'Contact shadows are off') },
		{ key: 'enableSSAO', name: 'Ambient Occlusion', toggle: true, off: postOff, offNote: POST_NOTE },
		{ key: 'ssaoRadius', name: 'Ambient Occlusion Radius', range: [0.25, 20, 0.25], unit: ' m', def: 3, ...screened('enableSSAO', 'Ambient occlusion is off') },
		{ key: 'ssaoStrength', name: 'Ambient Occlusion Strength', range: [0, 2, 0.05], def: 1, ...screened('enableSSAO', 'Ambient occlusion is off') },
		{ key: 'enableLightShafts', name: 'Light Shafts', toggle: true, note: 'Sunbeams through the trees and clouds' },
		{ key: 'lightShaftStrength', name: 'Light Shaft Strength', range: [0, 4, 0.05], def: 1, ...toggled('enableLightShafts', 'Light shafts are off') },

		{ group: 'Water' },
		{ key: 'enableSSR', name: 'Water Reflections', toggle: true, note: 'The land and trees in the water, not only the sky', off: postOff, offNote: POST_NOTE },
		{ key: 'ssrStrength', name: 'Reflection Strength', range: [0, 1, 0.05], show: 100, unit: '%', def: 1, ...screened('enableSSR', 'Water reflections are off') },
		{ key: 'ssrDistance', name: 'Reflection Distance', range: [100, 6000, 50], unit: ' m', def: 1500, ...screened('enableSSR', 'Water reflections are off') },
		{ key: 'enableUnderwater', name: 'Underwater View', toggle: true, def: true, note: 'The murk, light and caustics under the surface' },
		{ key: 'causticStrength', name: 'Caustic Strength', range: [0, 4, 0.05], def: 1, ...toggled('enableUnderwater', 'Underwater view is off') },
		{ key: 'waterTileResolution', name: 'Ocean Tile Resolution', choices: { '32': 32, '64': 64, '128': 128, '256': 256, '512': 512, '1024': 1024 }, note: 'Cells along the sea\'s nearest tile' },
		{ key: 'waterCascadeResolution', name: 'Ocean Wave Resolution', choices: { '128': 128, '256': 256, '512': 512 }, note: 'The size of the waves\' FFTs' },
		{ key: 'waterTileInstanceCount', name: 'Ocean Tiles', choices: { '1': 1, '3': 3, '5': 5, '7': 7, '9': 9, '11': 11 }, note: 'Tiles of near sea across' },

		{ group: 'Land' },
		{ key: 'terrainResolution', name: 'Land Mesh Resolution', choices: { '256': 256, '512': 512, '1k': 1024, '2k': 2048 }, note: 'How fine the land is near you' },
		{ key: 'terrainDetailDistance', name: 'Land Detail Distance', range: [0.75, 5, 0.05], unit: 'x', note: 'How far out the land stays fine' },
		{ key: 'terrainFarBake', name: 'Far Land Bake', choices: { '256 (about 140 MB)': 256, '128 (about 35 MB)': 128, 'Off (worked out live)': 0 }, note: 'The far land\'s look, baked ahead' },
		{ key: 'terrainRockDetail', name: 'Rock Detail', range: [0, 3, 0.05] },
		{ key: 'terrainRockVeins', name: 'Rock Veins', range: [0, 2, 0.05] },
		{ key: 'terrainGroundDetail', name: 'Sand, Turf and Forest Floor', range: [0, 2, 0.05] },

		{ group: 'Grass and Plants' },
		{ key: 'enableGrass', name: 'Grass', toggle: true, def: true },
		{ key: 'grassTotalBladeCount', name: 'Grass Blades', range: [1000, 2000000, 1000], show: 0.001, unit: 'k', ...toggled('enableGrass', 'Grass is off') },
		{ key: 'grassDrawDistance', name: 'Grass Draw Distance', range: [20, 1500, 5], unit: ' m', ...toggled('enableGrass', 'Grass is off') },
		{ key: 'grassLodRings', name: 'Grass Detail Rings', range: [1, 8, 1], ...toggled('enableGrass', 'Grass is off') },
		{ key: 'grassLodNearDistance', name: 'Grass Full Detail Distance', range: [5, 200, 1], unit: ' m', def: 120, ...toggled('enableGrass', 'Grass is off') },
		{ key: 'grassLodFarBlades', name: 'Far Grass Blade Share', range: [0.2, 1, 0.01], show: 100, unit: '%', def: 0.8, ...toggled('enableGrass', 'Grass is off') },
		{ key: 'grassWindStrength', name: 'Grass Sway', range: [0, 3, 0.05], def: 1 },
		{ key: 'floraDrawDistance', name: 'Plant Draw Distance', range: [60, 300, 5], unit: ' m', def: 130, note: 'Flowers, ferns and small plants' },

		{ group: 'Trees and Rocks' },
		{ key: 'hdVegetation', name: 'HD Textures and Models', toggle: true, note: 'Finer leaves, needles and bark' },
		{ key: 'forestLeafDensity', name: 'Leaf Density', choices: { 'Low': 'low', 'Medium': 'medium', 'High': 'high', 'Ultra': 'ultra' } },
		{ key: 'forestLeafSize', name: 'Leaf Card Size', range: [0.6, 1.6, 0.05], def: 1 },
		{ key: 'forestLeafThickness', name: 'Leaf Thickness', range: [0.6, 2, 0.05], def: 1.3 },
		{ key: 'forestWindStrength', name: 'Tree Sway', range: [0, 3, 0.05], def: 1 },
		{ key: 'forestDetailDistance', name: 'Tree Full Detail Distance', range: [10, 300, 5], unit: ' m' },
		{ key: 'forestMidDistance', name: 'Tree Mid Detail Distance', range: [20, 800, 5], unit: ' m' },
		{ key: 'forestThinnedRings', name: 'Thinned Leaf Rings', range: [0, 2, 1] },
		{ key: 'forestBillboardDistance', name: 'Tree Billboard Distance', range: [50, 3000, 10], unit: ' m', note: 'Past this, trees are flat cards' },
		{ key: 'forestDrawDistance', name: 'Tree Draw Distance', range: [100, 12000, 50], unit: ' m' },
		{ key: 'forestGpuCulling', name: 'GPU Tree Culling', toggle: true, def: true },
		{ key: 'forestDepthFirst', name: 'Leaf Depth Pre-pass', toggle: true, def: true },
		{ key: 'boulderDrawDistance', name: 'Boulder Draw Distance', range: [200, 8000, 50], unit: ' m' },

		{ group: 'Weather Effects' },
		{ key: 'enableRain', name: 'Rain', toggle: true, def: true },
		{ key: 'rainAmount', name: 'Rain Amount', range: [0, 1, 0.01], show: 100, unit: '%', def: 1, ...toggled('enableRain', 'Rain is off') },
		{ key: 'enableSnow', name: 'Snow', toggle: true, def: true },
		{ key: 'snowAmount', name: 'Snow Amount', range: [0, 1, 0.01], show: 100, unit: '%', def: 1, ...toggled('enableSnow', 'Snow is off') },
		{ key: 'rainDistance', name: 'Rain and Snow Distance', range: [10, 150, 1], unit: ' m', def: 45 },
		{ key: 'enableLeaves', name: 'Falling Leaves', toggle: true, def: true, note: 'In the fall' },
		{ key: 'leavesAllYear', name: 'Leaves All Year', toggle: true, def: false, ...toggled('enableLeaves', 'Falling leaves are off') },
		{ key: 'leafAmount', name: 'Leaf Amount', range: [0, 5, 0.05], def: 1, ...toggled('enableLeaves', 'Falling leaves are off') },
		{ key: 'leafSize', name: 'Leaf Size', range: [0.1, 2, 0.01], def: 0.42, ...toggled('enableLeaves', 'Falling leaves are off') },
		{ key: 'leafWeight', name: 'Leaf Weight', range: [0.3, 3, 0.05], def: 1, ...toggled('enableLeaves', 'Falling leaves are off') },
		{ key: 'enableSeaSpray', name: 'Sea Spray', toggle: true, def: true },
		{ key: 'sprayAmount', name: 'Spray Amount', range: [0, 1, 0.01], show: 100, unit: '%', def: 0.8, ...toggled('enableSeaSpray', 'Sea spray is off') },

		{ group: 'Cloud Quality' },
		{ key: 'cloudResolution', name: 'Cloud Resolution', choices: { 'Dynamic (by distance)': 0, 'Full': 1, 'Half': 2, 'Third': 3, 'Quarter': 4 }, note: 'How finely the clouds are ray marched' },
		{ key: 'cloudFullResWithin', name: 'Full Resolution Within', range: [100, 32000, 50], unit: ' m', def: 16000, ...DYNAMIC_ONLY },
		{ key: 'cloudCoarsest', name: 'Coarsest Resolution', choices: { 'Quarter': 4, 'Eighth': 8 }, ...DYNAMIC_ONLY },
		{ key: 'cloudSteps', name: 'Cloud Steps', range: [16, 128, 1], note: 'Steps through each cloud' },
		{ key: 'cloudLightSteps', name: 'Sunlight Steps', range: [2, 12, 1], def: 6, note: 'Steps toward the sun, for the shading' },
		{ key: 'cloudUpdateEvery', name: 'Update Every', range: [1, 32, 1], unit: ' frames', def: 16, note: 'A share of the clouds is redrawn each frame' },
		{ key: 'cloudSkipping', name: 'Stride Clear Air', toggle: true, def: true, note: 'Skips quickly through where there is no cloud' },
		{ key: 'cloudFarDetail', name: 'Fine Detail Fades From', range: [0, 30000, 500], def: 3000 },
		{ key: 'cloudDrawDistance', name: 'Cloud Draw Distance', range: [8000, 80000, 500] },

		{ group: 'Clouds' },
		{ key: 'cloudLayers', name: 'Cloud Layers', choices: { 'Low': 1, 'Low and high': 2, 'Low, middle and high': 3 }, def: 1 },
		{ key: 'cloudCoverageBias', name: 'More / Less Cloud', range: [-0.5, 0.5, 0.01], def: 0.32, note: 'On top of the weather\'s own' },
		{ key: 'cloudDensity', name: 'Density', range: [0.2, 3, 0.05], def: 0.65 },
		{ key: 'cloudCrispness', name: 'Crispness', range: [0, 1, 0.01], def: 0.17 },
		{ key: 'cloudHeight', name: 'Height', range: [-400, 4000, 50], def: 100 },
		{ key: 'cloudSizeX', name: 'Size East-West', range: [0.5, 6, 0.05], def: 1.5 },
		{ key: 'cloudSizeY', name: 'Size Up and Down', range: [0.5, 6, 0.05], def: 0.8 },
		{ key: 'cloudSizeZ', name: 'Size North-South', range: [0.5, 6, 0.05], def: 1 },
		{ key: 'cloudDriftSpeed', name: 'Drift Speed', range: [0, 20, 0.5], def: 6.5 },

		{ group: 'Cloud Shapes' },
		{ key: 'cloudHeapAmount', name: 'Heap Amount', range: [0, 3, 0.05], def: 0.3 },
		{ key: 'cloudPuffAmount', name: 'Small Puffs', range: [0, 3, 0.05], def: 0.45 },
		{ key: 'cloudHeapSpacing', name: 'Heap Spacing', range: [0.4, 3, 0.05], def: 3 },
		{ key: 'cloudHeapWidth', name: 'Heap Width', range: [0.5, 1.5, 0.01], def: 1.5 },
		{ key: 'cloudLobes', name: 'Lobed Outline', range: [0, 2, 0.05], def: 1.55 },
		{ key: 'cloudHeapLean', name: 'Lean Downwind', range: [0, 0.6, 0.01], def: 0.46 },
		{ key: 'cloudBulbSize', name: 'Bulb Size', range: [0.3, 3, 0.05], def: 2.8 },
		{ key: 'cloudBulbDepth', name: 'Bulb Depth', range: [0, 1, 0.01], def: 0.82 },
		{ key: 'cloudEdgeSoftness', name: 'Edge Thickness', range: [0.05, 1, 0.01], def: 0.86 },
		{ key: 'cloudBaseRagged', name: 'Ragged Bottoms', range: [0, 1000, 10], def: 320 },
		{ key: 'cloudWispiness', name: 'Wispy Edges', range: [0, 1, 0.01], def: 0.36 },

		{ group: 'Cloud Heights' },
		{ key: 'cloudBaseScale', name: 'Cloud Base Height', range: [0.3, 3, 0.05], def: 1.5 },
		{ key: 'cloudHeapTop', name: 'Tallest Fair Heap', range: [1000, 16000, 100], def: 5800 },
		{ key: 'cloudToweringTop', name: 'Tallest Towering Heap', range: [2000, 24000, 100], def: 19600 },
		{ key: 'cloudTowering', name: 'More Towering', range: [-1, 1, 0.01], def: 0.28 },
		{ key: 'cloudHeightVariety', name: 'Height Variety', range: [0, 1, 0.01], def: 0.83 },
		{ key: 'cloudSteepness', name: 'Steep Sides', range: [0.3, 3, 0.05], def: 1.65 },
		{ key: 'cloudTowerTop', name: 'Cumulonimbus Top', range: [6000, 30000, 250], def: 13250 },
		{ key: 'cloudTowerWidth', name: 'Cumulonimbus Width', range: [0.5, 6, 0.05], def: 5.2 },
		{ key: 'cloudDeckFrom', name: 'Deck From Coverage', range: [0.3, 1.01, 0.01], def: 0.62 },
		{ key: 'cloudDeckDepth', name: 'Deck Depth', range: [0.3, 5, 0.05], def: 2 },

		{ group: 'Cloud Lighting' },
		{ key: 'cloudSunStrength', name: 'Sunlight', range: [0.2, 3, 0.05], def: 1 },
		{ key: 'cloudAmbient', name: 'Skylight', range: [0, 4, 0.05], def: 1.6 },
		{ key: 'cloudForwardScatter', name: 'Silver Lining', range: [0, 0.95, 0.01], def: 0.75 },
		{ key: 'cloudBackScatter', name: 'Back Glow', range: [0, 0.9, 0.01], def: 0.25 },
		{ key: 'cloudBackShare', name: 'Back Glow Share', range: [0, 1, 0.01], def: 0.4 },
		{ key: 'cloudMultiScatter', name: 'Multiple Scattering', range: [0, 0.95, 0.01], def: 0.7 },
		{ key: 'cloudScatterDepth', name: 'Scatter Reach', range: [0.05, 1, 0.01], def: 0.22 },
		{ key: 'cloudShadowStrength', name: 'Self Shadow', range: [0, 3, 0.05], def: 1 },
		{ key: 'cloudShadowReach', name: 'Shadow Reach', range: [0.3, 3, 0.05], def: 1 },
		{ key: 'cloudCrevices', name: 'Dark Crevices', range: [0, 1, 0.01], def: 0.7 },
		{ key: 'cloudUndersides', name: 'Dark Undersides', range: [0, 1, 0.01], def: 0.4 },

		{ group: 'High Clouds' },
		{ key: 'cloudMiddleAmount', name: 'Middle Amount', range: [0, 3, 0.05], def: 1, ...MIDDLE_ONLY },
		{ key: 'cloudMiddleHeight', name: 'Middle Height', range: [3000, 20000, 250], def: 9500, ...MIDDLE_ONLY },
		{ key: 'cloudMiddleScale', name: 'Middle Size', range: [0.5, 6, 0.05], def: 2.5, ...MIDDLE_ONLY },
		{ key: 'cloudCirrusAmount', name: 'Cirrus Amount', range: [0, 3, 0.05], def: 1.45, ...HIGH_ONLY },
		{ key: 'cloudCirrusHeight', name: 'Cirrus Height', range: [6000, 30000, 250], def: 16000, ...HIGH_ONLY },
		{ key: 'cloudCirrusScale', name: 'Cirrus Size', range: [0.5, 6, 0.05], def: 2.4, ...HIGH_ONLY },
	] },
];
const ROWS = SECTIONS.flatMap((s) => s.rows).filter((r) => r.key && r.key != 'preset');
const ROW_OF = Object.fromEntries(ROWS.map((r) => [r.key, r]));
const UNTIL_V2 = new Set(['cloudFullResWithin', 'cloudUpdateEvery']);	// (a preset's until v2: what was kept then was the preset's, not the player's)
export const TOP_LEVEL = new Set(['soundVolume', 'showKeyHints']);		// (the rest are in options.graphics)
// the graphics settings a preset sets (upscaling and aa: antiAliasing)
const settingOf = (key) => key == 'upscaling' || key == 'aa' ? 'antiAliasing' : key;
export const PRESET_OWNED = new Set(ROWS.map((r) => r.key).filter((key) => !TOP_LEVEL.has(key) && settingOf(key) in PRESETS.high));

// a preset's values of the rows it sets
export function presetValues(name) {
	const P = PRESETS[name] ?? PRESETS.high, out = {};
	for (const key of PRESET_OWNED) if (key != 'upscaling' && key != 'aa') out[key] = P[key];
	const upscales = Object.values(UPSCALING).includes(P.antiAliasing) && P.antiAliasing != 'off';
	out.upscaling = upscales ? P.antiAliasing : 'off';
	out.aa = upscales ? 'smaa' : P.antiAliasing;
	return out;
}
export const matchesPreset = (graphics, name) => [...PRESET_OWNED].every((key) => graphics[key] === presetValues(name)[key]);
export function lastAuto() { try { const p = localStorage.getItem(AUTO_PRESET); if (PRESET_NAMES.includes(p)) return p; } catch (e) { /* */ } return 'high'; }
export function rememberAuto(name) { try { localStorage.setItem(AUTO_PRESET, name); } catch (e) { /* */ } }

// (settings.js's own, for those a preset does not set)
export function defaults() {
	return { v: 2, updated: 0, owner: null, preset: 'auto', base: 'high',
		graphics: { ...Object.fromEntries(ROWS.filter((r) => 'def' in r && !TOP_LEVEL.has(r.key)).map((r) => [r.key, r.def])), ...presetValues(lastAuto()) },
		soundVolume: 0.8, showKeyHints: true };
}
function valid(row, value) {
	if (row.toggle) return typeof value == 'boolean';
	if (row.range) return typeof value == 'number' && value >= row.range[0] && value <= row.range[1];
	return Object.values(row.choices).includes(value);
}
// what was kept (here or on the account), each value checked, the rest the defaults: null for nothing
export function clean(raw) {
	if (!raw || typeof raw != 'object') return null;
	const o = defaults();
	if (raw.preset == 'auto' || raw.preset == 'custom' || PRESET_NAMES.includes(raw.preset)) o.preset = raw.preset;
	if (PRESET_NAMES.includes(raw.base)) o.base = raw.base;
	for (const row of ROWS) {
		const value = TOP_LEVEL.has(row.key) ? raw[row.key] : raw.graphics?.[row.key];
		if (!valid(row, value) || (!(raw.v >= 2) && UNTIL_V2.has(row.key))) continue;
		if (TOP_LEVEL.has(row.key)) o[row.key] = value; else o.graphics[row.key] = value;
	}
	// (a preset's own: as it has them now, whatever it had when they were kept)
	if (o.preset != 'custom') Object.assign(o.graphics, presetValues(o.preset == 'auto' ? lastAuto() : o.preset));
	o.updated = Number(raw.updated) || 0;
	o.owner = typeof raw.owner == 'string' ? raw.owner : null;
	return o;
}
export function load() {
	try { return clean(JSON.parse(localStorage.getItem(STORED) ?? 'null')) ?? defaults(); } catch (e) { return defaults(); }
}
// kept in this browser, and the depth buffer the preset has remembered for the game's load (depthMode.js); Auto leaves that to the GPU
export function store(o) {
	try {
		localStorage.setItem(STORED, JSON.stringify(o));
		if (o.preset == 'auto') localStorage.removeItem(DEPTH);
		else localStorage.setItem(DEPTH, PRESETS[o.preset == 'custom' ? o.base : o.preset]?.reversedDepth ? '1' : '0');
	} catch (e) { /* (nowhere to keep them: this visit only) */ }
}
// what goes to the account: no owner (it is the account's)
export const forAccount = (o) => ({ v: o.v, updated: o.updated, preset: o.preset, base: o.base, graphics: o.graphics, soundVolume: o.soundVolume, showKeyHints: o.showKeyHints });

// THE MENU'S CHANGES: a preset chosen (its values shown), or one row
export function choosePreset(o, name) {
	o.preset = name;
	if (name != 'auto') o.base = name;
	Object.assign(o.graphics, presetValues(name == 'auto' ? lastAuto() : name));
}
export function setRow(o, key, value) {
	if (TOP_LEVEL.has(key)) { o[key] = value; return; }
	o.graphics[key] = value;
	if (!PRESET_OWNED.has(key)) return;
	if (o.preset != 'custom') { o.base = o.preset == 'auto' ? lastAuto() : o.preset; o.preset = 'custom'; }
	if (matchesPreset(o.graphics, o.base)) o.preset = o.base;		// (changed back to the preset's own)
}

// THE GAME'S SETTINGS from them (imguiLoader.js): the preset to start on (null: Auto, the benchmark's), and what to put in over it
export function optionSettings(o) {
	const gr = o.graphics, out = { soundVolume: o.soundVolume, showKeyHints: o.showKeyHints };
	for (const [key, value] of Object.entries(gr)) {
		if (key == 'upscaling' || key == 'aa') continue;
		// (a preset's own only when Custom; the rest only once changed from settings.js's own, so a change there still comes through)
		if (PRESET_OWNED.has(key) ? o.preset == 'custom' : value !== ROW_OF[key]?.def) out[key] = value;
	}
	if (o.preset == 'custom') out.antiAliasing = gr.upscaling != 'off' ? gr.upscaling : gr.aa;
	return { preset: o.preset == 'auto' ? null : o.preset == 'custom' ? o.base : o.preset, settings: out };
}
