import './topologyView.js'	// (first: it wraps WebGPU before anything is made with it, for Debug > View Mode: Topology)
import { DEPTH_FORMAT, depthTest, DEPTH_CLEAR } from './depthMode.js'
import {device} from './deviceSelection.js'
import { frameTexture, drawn } from './deviceSelection.js'
import {canvas} from './deviceSelection.js'
import {context} from './deviceSelection.js'
import {canvasFormat} from './deviceSelection.js'
import {onRenderResize, setRenderSize} from './deviceSelection.js'
import {settledRenderSize, dynamicResolution} from './display.js'

import { mat4, vec3 } from 'https://wgpu-matrix.org/dist/3.x/wgpu-matrix.module.js';

import {screenEffectsPass} from './screenEffects.js'
import {fxaaPass} from './fxaa.js'
import * as temporalAA from './temporalAA.js'
import './fsr3.js'	//(FSR 3: temporalAA.js runs it)
import {smaaPass} from './smaa.js'
import * as textureFiltering from './textureFiltering.js'
import {postEffectPassTextureDebug_DEPTH32FLOAT} from './debugTextureDisplay.js'
import {postEffectPassTextureDebug_RGBA8UNORM} from './debugTextureDisplay.js'
import {postEffectPassTextureDebug_RGBA32FLOAT} from './debugTextureDisplay.js'
import {postEffectPassTextureDebug_RGBA16FLOAT} from './debugTextureDisplay.js'
import {postEffectPassTextureDebug_R32FLOAT} from './debugTextureDisplay.js'
import {grassPass} from './computeGrass.js'
import {forestPass} from './forest.js'
import {waterPass} from './water.js'
import {atmospherePass} from './atmosphere.js'

import * as primitives from '../models/primitives.js'
import * as shadowMapping from './shadowMapping.js'
import * as transformations from './transformations.js'
import * as scene from './scene.js'
import * as grass from './computeGrass.js'
import * as water from './water.js'
import * as atmosphere from './atmosphere.js'
import * as terrain from './terrain.js'
import * as forest from './forest.js'
import * as boulders from './boulders.js'
import * as rivers from './rivers.js'
import * as jobs from './jobs.js'
import * as rates from './rates.js'
import * as wind from './wind.js'
import * as clouds from './clouds.js'
import * as sunShadows from './sunShadows.js'
import * as meadowPalette from './meadowPalette.js'
import * as particles from './particles.js'
import * as lightShafts from './lightShafts.js'
import * as lightning from './lightning.js'
import * as birds from './birds.js'
import * as geese from './geese.js'
import * as wildBirds from './wildBirds.js'
import * as painterly from './painterly.js'
import * as grassThrow from './grassThrow.js'
import * as fireteams from './fireteams.js'
import * as tracks from './tracks.js'
import * as taverns from './taverns.js'
import * as footmen from './footmen.js'
import './commands.js'			//(the command wheel, B: the player's fireteams told what to do)
import * as deer from './deer.js'
import * as horde from './horde.js'
import * as cameraControls from './cameraControls.js'
import * as hunting from './hunting.js'
import * as rifle from './rifle.js'
import * as ballistics from './ballistics.js'
import * as net from './net.js'
import * as players from './players.js'
import * as boat from './boat.js'
import * as horse from './horse.js'
import * as plane from './plane.js'
import * as shipGuns from './shipGuns.js'
import * as sound from './sound.js'
import * as weapons from './weapons.js'
import * as survival from './survival.js'
import * as loot from './loot.js'
import * as inventoryUI from './inventoryUI.js'
import * as survivalTools from './survivalTools.js'
import * as bedrolls from './bedrolls.js'
import * as campfires from './campfires.js'
import * as survivalMap from './survivalMap.js'
import * as props from './props.js'
import * as outfits from './outfits.js'
import * as shops from './shops.js'
import * as camp from './camp.js'
import * as highlights from './highlights.js'
import * as skyCover from './skyCover.js'
import * as rabbits from './rabbits.js'
import * as beasts from './beasts.js'
import * as medical from './medical.js'
import * as flares from './flares.js'
import * as ice from './ice.js'
import * as mining from './mining.js'
import * as stations from './stations.js'
import * as farms from './farms.js'
import * as cabins from './cabins.js'
import * as critters from './critters.js'
import * as journal from './journalUI.js'
import * as interiors from './interiors.js'
import * as fish from './fish.js'
import * as whaling from './whaling.js'
import * as npcHunters from './npcHunters.js'
import * as flora from './flora.js'
import * as shotgun from './shotgun.js'
import * as revolver from './revolver.js'
import * as mauser from './mauser.js'
import * as lewis from './lewis.js'
import * as sharps from './sharps.js'
import * as discgolf from './discgolf.js'
import * as staff from './staff.js'
import * as town from './town.js'
import * as tunnels from './tunnels.js'
import * as fireTowers from './fireTowers.js'
import * as controlTower from './controlTower.js'
import * as smoke from './smoke.js'
import * as townFolk from './townFolk.js'
import * as npcs from './npcs.js'
import * as npcRiders from './npcRiders.js'
import * as carts from './carts.js'
import * as farmsteads from './farmsteads.js'
import * as trains from './trains.js'
import * as npcPlanes from './npcPlanes.js'
import * as npcShips from './npcShips.js'
import * as war from './war.js'
import * as townEconomy from './townEconomy.js'
import * as survivalWar from './survivalWar.js'
import * as saveGame from './saveGame.js'
import * as npcDinghies from './npcDinghies.js'
import * as pointLights from './pointLights.js'
import { settings } from './settings.js';
import * as userInterface from './imguiLoader.js';
import * as profiler from './profiler.js';
import { frameDrawn } from './loading.js';

import { vf_p_generic3D } from '../shaders/js/vf_p_generic.js'

//-----------------BASIC LIGHTING--------------------
function getLightsInfo() {
	const lightsBuffer = [];

	const lightViewProjMat = transformations.getLightViewProjectionMat();
	
	for(let i = 0; i < 16; ++i) {
		lightsBuffer.push(lightViewProjMat[i]);
	}
	
	lightsBuffer.push(settings.sunPosX);
	lightsBuffer.push(settings.sunPosY);
	lightsBuffer.push(settings.sunPosZ);
	lightsBuffer.push(1.0);//uniform buffers HATE vec3f, keep it to scalars, 2, and 4 bytes. Otherwise shit will break.
	
	lightsBuffer.push(settings.sunColor[0]);
	lightsBuffer.push(settings.sunColor[1]);
	lightsBuffer.push(settings.sunColor[2]);
	lightsBuffer.push(1.0);//uniform buffers HATE vec3f, keep it to scalars, 2, and 4 bytes. Otherwise shit will break.
	
	lightsBuffer.push(settings.camPosX);
	lightsBuffer.push(settings.camPosY);
	lightsBuffer.push(settings.camPosZ);
	lightsBuffer.push(1.0);
	
	lightsBuffer.push(settings.sunIntensity);
	
	lightsBuffer.push(settings.shadowMapPCFKernelSize);
	
	lightsBuffer.push(settings.shadowMapSize);
	
	lightsBuffer.push(settings.shadowMapAcneBias);
	
	lightsBuffer.push(settings.displayLightingMode);

	//the moon: which way it is and how bright (the 3 numbers before it are only there to start it on a 16 byte boundary, as a vec4f has to)
	lightsBuffer.push(0.0, 0.0, 0.0);
	const moonDistance = Math.hypot(settings.moonPosX, settings.moonPosY, settings.moonPosZ) || 1;
	lightsBuffer.push(settings.moonPosX / moonDistance);
	lightsBuffer.push(settings.moonPosY / moonDistance);
	lightsBuffer.push(settings.moonPosZ / moonDistance);
	lightsBuffer.push(settings.enableMoon ? settings.moonBrightness : 0.0);
	
	return new Float32Array(lightsBuffer);
}
//-------------------MAIN-----------------------

//function should return GPUShaderModule object if compiled with valid results, code itself is WGSL
// the water needs to know where the boulders standing in the sea are (see setRockFinder in water.js)
water.setRockFinder(boulders.bouldersNear);

const genericShaderModule = device.createShaderModule({
label: "generic vf shader",
code: vf_p_generic3D
});

//-------------------UBO--------------------------------
const uboOffset = 256;	//this is a defaulted max for UBO, nothing I wrote equals up to 256, its a limiter
const singleObjectUniformArraySpacesSize = 208; //(4 * 4 * 4) + (4 * 4 * 4) + (4 x 4 x 4) 4x4 matrix for MVP + iMV + normal, then a vec4 for the haze (see SpacesUniforms in vf_p_generic.js)
const totalUniformArraySpacesSize = uboOffset * scene.entityModels.length;	//one 256 byte slot for every model
const uniformBufferSpaces = device.createBuffer({
  label: "3D Space Transformations Uniform Buffer",
  size: totalUniformArraySpacesSize,
  usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,	//this makes it another GPUBuffer Object but this time uniform
});

//lights
const uniformArrayLights = 256;
export const uniformBufferLights = device.createBuffer({
  label: "Lights Uniform Buffer",
  size: uniformArrayLights,
  usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,	//this makes it another GPUBuffer Object but this time uniform
});

// (made again when the size the frame is drawn at changes, see display.js)
const makeDepthTexture = () => device.createTexture({
  size: [drawn.width, drawn.height],
  format: DEPTH_FORMAT,
  usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC,	//read back by the screen space effects, and copied for the water's reflections
});
let depthTexture = makeDepthTexture();
onRenderResize(() => {
	depthTexture.destroy();
	depthTexture = makeDepthTexture();
});

//GPUBindGroup, bind groups connect uniform in the shader
//	collection of resources for shader to access, cant change resources in bind group but you can change their contents

// Create the bind group layout and pipeline layout.
const bindGroupLayout = device.createBindGroupLayout({
  label: "Uniform Bind Group Layout",
  entries: [
  {
    binding: 0,
    visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT | GPUShaderStage.COMPUTE,	//visibility is GPUShaderStage flags that indicate which shader stages can use resource
    buffer: {}, //buffer key, other options are things like "texture" or "sampler", default is uniform, leave empty for binding 0
	//resource: { type: 'uniform-buffer' }
  },
  {
    binding: 1,
    visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT | GPUShaderStage.COMPUTE,
    buffer: {},
	//resource: { type: 'uniform-buffer' }
  },
  {
    binding: 2,
    visibility: GPUShaderStage.FRAGMENT | GPUShaderStage.COMPUTE,
    texture: {
		sampleType: 'float',
		viewDimension: '2d',
		multiSample: false,
	},
	//resource: { type: 'sampled-texture', viewDimension: '2d', textureSampleType: 'float' }
  },
  {
    binding: 3,
    visibility: GPUShaderStage.FRAGMENT | GPUShaderStage.COMPUTE,	//not sure if sampler is allowed on compute
    sampler: {
		type: 'filtering',
	},
	//resource: { type: 'sampler' }
  },
  {
    binding: 4,
    visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
    texture: {
		sampleType: 'depth',
		//viewDimension: '2d',
		//multiSample: false, 
	},
	//resource: { type: 'sampled-texture', viewDimension: '2d', textureSampleType: 'float' }
  },
  {
    binding: 5,
    visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,	//not sure if sampler is allowed on compute
    sampler: {
		type: 'comparison',		//check if this needs to be chagned
	},
	//resource: { type: 'sampler' }
  },
  {
    binding: 6,		//the sky view LUT: the haze the models fade into far off is the color of the sky on the horizon (see vf_p_generic.js)
    visibility: GPUShaderStage.FRAGMENT,
    texture: {},
  },
  {
    binding: 7,
    visibility: GPUShaderStage.FRAGMENT,
    sampler: {},
  }]
});

const skySampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });

//multi bind group
function createGenericBindGroups(numModels){
	//essentially we want a bind group per model, and thats okay
	//	its only not okay if we use different groups per instance of the same model, then its inefficient
	
	const result = [];
	for(let i = 0; i < numModels; ++i) {
		
			result.push(device.createBindGroup({
				label: "renderer generic model uniform bind group",
				layout: bindGroupLayout,
				entries: [
				{
				binding: 0,
				resource: { buffer: uniformBufferSpaces, offset: i * uboOffset, size: singleObjectUniformArraySpacesSize, }	//buffer key, other options are things like "texture" or "sampler"
				},
				{
				binding: 1,
				resource: { buffer: uniformBufferLights }
				},
				{
				binding: 2,
				resource: scene.modelsTexturesList[i].createView()
				},
				{
				binding: 3,
				resource: textureFiltering.filteredSampler()	//the models' textures: anisotropic, at whatever level the setting is on 
				},
				{
				binding: 4,
				resource: shadowMapping.shadowMapView
				},
				{
				binding: 5,
				resource: shadowMapping.shadowMapSampler
				},
				{
				binding: 6,
				resource: atmosphere.skyViewLUTtexture.createView()
				},
				{
				binding: 7,
				resource: skySampler
				}],
			}));
			
			console.log("Generic Bind Group Buffer offset: ", i * uboOffset);
	}
	
	return result;
}

let bindGroups = createGenericBindGroups(scene.entityModels.length);
let bindGroupsFiltering = textureFiltering.filteringLevel();	//the level the sampler in them is at. They are made again when the setting moves

const shadowMapBindGroups = shadowMapping.createShadowMapBindGroups(scene.entityModels.length);

const heightMapBindGroups = scene.createHeightMapBindGroups(scene.entityModels.length);

const pipelineLayout = device.createPipelineLayout({
  label: "Generic Pipeline Layout",
  bindGroupLayouts: [ bindGroupLayout ],
});

//---------------------PIPELINES----------------------
const genericPipeline = device.createRenderPipeline({
	label: "Generic pipeline",
	layout: pipelineLayout,				// types of inputs other than vertex buffers needed can be passed, can be "auto"
	vertex: {							// vertex stage details
		module: genericShaderModule,	
		entryPoint: "vertexMain",		// our name of function, as you can have multiple vertex/fragment functions in one shader module
		buffers: [scene.vertexBufferLayout]	// GPUVertexBufferLayout that describe data packed into vertex buffers used
	},
	fragment: {							// fragment stage details
		module: genericShaderModule,		
		entryPoint: "fragmentMain",
		targets: [{						// array of dictionaries giving details (like the texture "format") of color attachments pipeline outputs to
		format: canvasFormat			// we used textures from canvas context, and value saved from canvasFormat for format, so pass the same here
		}]
	},
	
	primitive: {
		topology: 'triangle-list',
	
		// Backface culling since the cube is solid piece of geometry.
		// Faces pointing away from the camera will be occluded by faces
		// pointing toward the camera.
		cullMode: 'none',
	},

	// Enable depth testing so that the fragment closest to the camera
	// is rendered in front.
	depthStencil: {
		depthWriteEnabled: true,
		depthCompare: depthTest('less'),
		format: DEPTH_FORMAT,
	},
});

function genericUniformBufferUpdates(models) {
	for(let i = 0; i < models.length; ++i)
	{	
		const spaceTrans = transformations.getMatrixTransformSpaces(models[i], 1);

		device.queue.writeBuffer(uniformBufferSpaces, 
								i * uboOffset,	//apparently uniform buffer size defaults to a need of 256 
								spaceTrans.buffer,
								spaceTrans.byteOffset,
								spaceTrans.byteLength);
		// and the haze, after the three matrices: how far off it is about two thirds over the color, and whether the atmosphere is on
		device.queue.writeBuffer(uniformBufferSpaces, i * uboOffset + 192, new Float32Array([settings.waterHorizonFogDistance, settings.enableAtmosphere ? 1 : 0, 0, 0]));
	}

	const lights = getLightsInfo();
	device.queue.writeBuffer(uniformBufferLights, 
								0, 
								lights.buffer,
								lights.byteOffset,
								lights.byteLength);
}

//skybox
function updateSkyboxPosition(skyboxEntity)
{
	skyboxEntity.worldTranslation[0] = settings.camPosX;
	skyboxEntity.worldTranslation[1] = 0.0;
	skyboxEntity.worldTranslation[2] = settings.camPosZ;
}

// Move all of our rendering code into a function
export function updateRotatingCubePass() {

	profiler.beginFrame();		//the Performance window: every pass from here to endFrame is timed while it is on
	profiler.cpuMark('Controls and Camera');	//(and the CPU time of the frame is noted a stretch at a time, at each cpuMark down to cpuFrameDone)
	const encoder = device.createCommandEncoder();
	
	// ImGUI setting updates
	userInterface.refreshControlsUI();

	// the window, the Resolution setting or dynamic resolution changed size: before anything is drawn, everything drawn at the canvas's size is made again (see display.js)
	//		(the canvas at the Resolution setting's size; drawn at that too, or less for FSR's upscaling: temporalAA.js)
	const newSize = settledRenderSize(canvas, settings.renderResolution * dynamicResolution.scale, performance.now());
	const outSize = newSize ?? [canvas.width, canvas.height], insideSize = temporalAA.drawnFor(outSize);
	if (newSize || insideSize[0] !== drawn.width || insideSize[1] !== drawn.height) {
		setRenderSize(insideSize[0], insideSize[1], outSize[0], outSize[1]);
	}
	temporalAA.beginFrame();	//(a temporal anti-aliasing: the frame drawn into a texture of its own, and this frame's jitter)

	// fly camera: after the controls have written their values (so the Pos sliders still work), before anything reads the camera
	cameraControls.updateCamera();
	profiler.cpuMark('NPCs');
	const npcSeconds = npcs.npcUpdate();	//the people out in the world decide what to do (their horses, planes and boats then go on with the rest)
	profiler.cpuMark('NPCs: War');
	war.warUpdate();				//(and in the War game mode, the two towns' forces put out, and the townsfolk at it)
	townEconomy.economyUpdate();	//(and in the Survival mode, the towns' taxes, budgets, forces and people)
	survivalWar.survivalWarUpdate();	//(and its wars between the towns' nations)
	saveGame.savesUpdate();			//(a save being loaded: what is not kept in the browser put back once the world is made)
	profiler.cpuMark('NPCs: Riders');
	npcRiders.ridersUpdate(npcSeconds);
	carts.cartsUpdate(npcSeconds);		//(the trading carts, their guards being riders)
	farmsteads.farmsteadsUpdate(npcSeconds);	//(the river towns' farms, their farmers)
	trains.trainsUpdate(npcSeconds);		//(the trains on the main lines)
	profiler.cpuMark('NPCs: Airmen');
	npcPlanes.planesUpdate(npcSeconds);
	profiler.cpuMark('NPCs: Sailors');
	npcShips.shipsUpdate(npcSeconds);
	npcDinghies.dinghiesUpdate(npcSeconds);
	npcHunters.huntersUpdate(npcSeconds);
	flora.floraUpdate();		//(the walker pushing through a bush)
	profiler.cpuMark('Boats');
	boat.boatUpdate();			//the boats sail on, before the walker on one is carried along
	profiler.cpuMark('Horses and Biplanes');
	horse.horseUpdate();		//and the horses go on, before their riders
	plane.planeUpdate();		//and the biplanes fly on, before whoever is in them
	shipGuns.shipGunsUpdate();	//(and the schooner's guns and stores)
	profiler.cpuMark('Walker and Guns');
	hunting.updateHunter();		//on foot instead, in the Survival game mode
	rifle.rifleUpdate();		//and the gun in the hunter's hands: the rifle, or one of the others
	shotgun.shotgunUpdate();
	revolver.revolverUpdate();
	mauser.mauserUpdate();
	lewis.lewisUpdate();
	sharps.sharpsUpdate();		//(and the view through its scope)
	discgolf.discUpdate();		//the golf discs fly on, and the course is laid out (when it is on)
	staff.staffUpdate();		//the wizard's staff: its spells, and the beams of light going on
	weapons.weaponsUpdate();	//(and the controls of whatever is in them, on the left)
	//the Survival mode: the needs, the loot, the tools and the campfires, the map, the inventory screen
	survival.survivalUpdate();
	medical.medicalUpdate();
	loot.lootUpdate();
	survivalTools.survivalToolsUpdate();
	bedrolls.bedrollsUpdate();
	campfires.campfiresUpdate();
	survivalMap.mapUpdate();
	fireteams.fireteamsUpdate();	//(and the player's own horsemen, and their fireteams: fireteams.js)
	footmen.footmenUpdate();		//(and the footmen hired at the taverns, footmen.js)
	taverns.tavernsUpdate();		//the taverns on the roads, and their keepers
	grassThrow.grassUpdate();		//(and G: a pinch of grass thrown to see the wind, grassThrow.js)
	inventoryUI.inventoryUIUpdate();
	journal.journalUpdate();
	outfits.outfitsUpdate();
	shops.shopsUpdate();
	camp.campUpdate();
	highlights.highlightsUpdate();
	profiler.cpuMark('Network and Players');
	net.netUpdate();			//in a game with others: what this player is doing goes out, the host's world and clock come in
	players.playersUpdate();	//and the others move on
	profiler.cpuMark('Bullets');
	ballistics.bulletUpdate();	//the rounds in the air
	profiler.cpuMark('Sound');
	sound.soundUpdate();		//and what all of it sounds like, from where the camera is now
	profiler.cpuMark('Wind and Controls');
	wind.windUpdate();		//the air moves on, before anything reads it
	userInterface.refreshEntityFolder();
	
	//update skybox to position onto camera
	if(settings.activateSkybox) {
		updateSkyboxPosition(scene.entityModels[scene.entityModels.length - 1]);
	}
	
	//generate per-draw uniforms (not with dynamic uniform buffers though)
	//procedural land: regenerates if its settings changed (which can move the buildings), so before the model uniforms
	profiler.cpuMark('Terrain Update');
	terrain.terrainUpdate();
	profiler.cpuMark('Jobs');
	jobs.runJobs();				//(and a little of the work that can wait: what a tile of the world brings with it, see jobs.js)
	profiler.cpuMark('Forest Update');
	forest.forestUpdate();		//after the land: the forest is planted again whenever the land under it changes
	profiler.cpuMark('Boulders, Particles, Birds Update');
	boulders.boulderUpdate();	//and the boulders laid out again
	profiler.cpuMark('Towns, Smoke, Townsfolk');
	town.townUpdate();
	tunnels.tunnelsUpdate();	//(the tunnels' lamps, for the land there is now)
	fireTowers.fireTowersUpdate();	//(and the fire towers' stoves: the host's)
	controlTower.controlTowerUpdate();	//(the control tower's panel, shut when walked away from)			//and the seaside towns built again (their layout comes with the land), the houses that are hurt smoking
	smoke.smokeUpdate();		//(the smoke, the fire and the dust drift on)
	townFolk.townFolkUpdate();	//and their people about their day
	profiler.cpuMark('Particles, Birds, Deer, Horde');
	rates.rateFrame();				//(where everyone is: what is far from all of them is moved on less often, see rates.js)
	particles.particleUpdate();		//what the leaves, the spray and the rain all need to know this frame
	birds.birdUpdate();				//the hawks fly on
	geese.geeseUpdate();			//and the geese
	wildBirds.wildBirdsUpdate();	//and the gulls, the owls, the waterfowl and the turkeys
	deer.deerUpdate();				//and the deer
	rabbits.rabbitsUpdate();		//the rabbits, and the snares they walk into
	beasts.beastsUpdate();			//the moose, the wolves and the bears
	critters.crittersUpdate();		//the towns' cats, and the rats
	tracks.tracksUpdate();			//and the animals' tracks near the player
	flares.flaresUpdate();			//(and the flares in the air)
	ice.iceUpdate();				//the ponds frozen, in the winter
	mining.miningUpdate();			//the ore veins and the mushrooms
	stations.stationsUpdate();		//the smelters, anvils, cauldrons and mortars
	farms.farmsUpdate();			//the farm beds
	cabins.cabinsUpdate();			//the cabins
	fish.fishUpdate();				//the fish, in their schools
	whaling.whalingUpdate();		//the whales, and the harpoons
	interiors.interiorsUpdate();	//what is inside the houses near the camera
	horde.hordeUpdate();			//and the horde, in the Horde game mode
	lightning.lightningUpdate();	//a strike that is going on flickers and dies, and now and then a new one starts
	temporalAA.cameraNow(encoder);	//(a temporal anti-aliasing: this frame's camera, and the motion cleared)
	profiler.cpuMark('Cloud Map');
	profiler.section('Cloud Map', () => clouds.cloudUpdate(encoder));
	profiler.section('Sun Shadows', () => sunShadows.sunShadowPass(encoder));
	meadowPalette.meadowPaletteUpdate();	//the meadow's colors, the season's (meadowPalette.js)	//the trees and the bushes drawn from the sun's side, for everything drawn after to see if the sun reaches it (sunShadows.js)	//the weather moves on, and the picture of the clouds from above is taken: their shadows are read from it all through the frame

	profiler.cpuMark('Shadow and Height Map');
	genericUniformBufferUpdates(scene.entityModels);
	if (bindGroupsFiltering !== textureFiltering.filteringLevel()) {
		bindGroups = createGenericBindGroups(scene.entityModels.length);
		bindGroupsFiltering = textureFiltering.filteringLevel();
	}

	shadowMapping.shadowMapUniformBufferUpdates(scene.entityModels);
	
	//to go through models
	let prevModCombo = 0;
	
	//-------------SHADOW PASS------------------
	const shadowPass = encoder.beginRenderPass({
		colorAttachments: [],
		depthStencilAttachment: {
			view: shadowMapping.shadowMapView,
			depthStoreOp: 'store',
			depthLoadOp: 'clear',
			depthClearValue: 1.0,
		},
		timestampWrites: profiler.section('Shadow Map', () => profiler.timestamps('Scene Models', 'v_shadowMapDepth')),
	});
	
	shadowPass.setPipeline(shadowMapping.shadowMapPipeline);
	
	shadowPass.setVertexBuffer(0, scene.vertexBuffer);
	
	for(let i = 0; i < scene.entityModels.length; ++i)
	{
		let mod = scene.entityModelsStride[i] / (primitives.totalStride / 4);
		shadowPass.setBindGroup(0, shadowMapBindGroups[i]);
		shadowPass.draw(mod, 1, prevModCombo);
		prevModCombo += mod;
	}
	prevModCombo = 0;
	
	shadowPass.end();
	
	
	//-------------HEIGHT PASS------------------
	
	//update the heightmap
	scene.heightMapUniformBufferUpdates(scene.entityModels);
	
	//(while the Performance window is timing, the models and the land get a pass each: see renderPassParts in profiler.js)
	const heightPassParts = profiler.section('Height Map', () => profiler.renderPassParts(encoder, {
		colorAttachments: [],
		depthStencilAttachment: {
			view: scene.heightMapView,
			depthStoreOp: 'store',
			depthLoadOp: 'clear',
			depthClearValue: 1.0,
		},
	}));

	let heightPass = heightPassParts.next('Scene Models', 'v_heightMapDepth');
	heightPass.setPipeline(scene.heightMapPipeline);
	
	heightPass.setVertexBuffer(0, scene.vertexBuffer);
	
	for(let i = 0; i < scene.entityModels.length; ++i)
	{
		let mod = scene.entityModelsStride[i] / (primitives.totalStride / 4);
		heightPass.setBindGroup(0, heightMapBindGroups[i]);
		heightPass.draw(mod, 1, prevModCombo);
		prevModCombo += mod;
	}
	prevModCombo = 0;
	
	heightPass = heightPassParts.next('Terrain', 'v_terrainDepth');
	terrain.terrainHeightMapPass(heightPass);	//this is how the water gets to know where the land and the sea bed are

	heightPassParts.end();


	//-------------MAIN PASS------------------
	profiler.cpuMark('Main Pass');
	const mainPassParts = profiler.section('Main Pass', () => profiler.renderPassParts(encoder, {
		colorAttachments: [{
		view: frameTexture().createView(),
		loadOp: "clear",
		clearValue: { r: 0.6, g: 0.6, b: 0.6, a: 1.0 },
		storeOp: "store",
		}],
		depthStencilAttachment: {
			view: depthTexture.createView(),

			depthClearValue: DEPTH_CLEAR,
			depthLoadOp: 'clear',
			depthStoreOp: 'store',
		},
	}));

	let pass = mainPassParts.next('Scene Models', 'vf_p_generic3D');
	pass.setPipeline(genericPipeline);			// shaders used, layout of vertex data, other relevant state data
	
	//generic shader pass
	pass.setVertexBuffer(0, scene.vertexBuffer);
	
	
	for(let i = 0; i < scene.entityModels.length; ++i)
	{
		let mod = scene.entityModelsStride[i] / (primitives.totalStride / 4);
		pass.setBindGroup(0, bindGroups[i]);
		pass.draw(mod, 1, prevModCombo);
		prevModCombo += mod;
	}
	prevModCombo = 0;

	pass = mainPassParts.next('Terrain', 'vf_terrain');
	terrain.terrainPass(pass);
	pass = mainPassParts.next('Boulders', 'vf_boulders');
	boulders.boulderPass(pass);

	mainPassParts.end();

	//post effect section
	//(the screen space effects run further down, once the grass and the trees are in the frame as well)

	profiler.cpuMark('Grass');
	if(settings.enableGrass)
	{
		profiler.section('Grass', () => grassPass(encoder, depthTexture));
	}
	//the plants: ferns, flowers, mushrooms, bushes, the wild wheat (flora.js)
	profiler.cpuMark('Plants');
	if(settings.enableFlora)
	{
		profiler.section('Plants', () => flora.floraPass(encoder, depthTexture));
	}

	profiler.cpuMark('Forest');
	if(settings.enableForest)
	{
		profiler.section('Forest', () => forestPass(encoder, depthTexture));
	}

	//leaves blowing off the trees: solid, so they go in with the rest and get shaded with it
	profiler.cpuMark('Leaves and Birds');
	profiler.section('Leaves', () => particles.leafPass(encoder, depthTexture));

	//and the animals: the hawks, the geese and the deer
	profiler.section('Animal Life', () => {
		birds.birdPass(encoder, depthTexture);
		geese.geesePass(encoder, depthTexture);
		wildBirds.wildBirdsPass(encoder, depthTexture);
		deer.deerPass(encoder, depthTexture);
		players.playersPass(encoder, depthTexture);	//(and the other players, in a game with others)
		boat.boatPass(encoder, depthTexture);		//(and the boats)
		horse.horsePass(encoder, depthTexture);		//(and the horses)
		plane.planePass(encoder, depthTexture);		//(and the biplanes)
		town.townPass(encoder, depthTexture);		//(and the seaside towns)
		townFolk.townFolkPass(encoder, depthTexture);	//(and their people)
		discgolf.discGolfPass(encoder, depthTexture);	//(and the disc golf course, and the discs)
		props.propsPass(encoder, depthTexture);			//(and the Survival mode's crates, piles and campfires)
		outfits.outfitsPass(encoder, depthTexture);		//(and what the dummies above have on: the Survival mode's clothes)
	});

	//screen space shadows and ambient occlusion over everything solid, and the copies of the frame the water finds its reflections in.
	//		Before the water and the sky are drawn
	//the lamps of the towns (and the like) on everything round them: from the depth buffer, once everything solid is drawn (pointLights.js)
	profiler.section('Point Lights', () => pointLights.pointLightPass(encoder, frameTexture(), depthTexture));

	profiler.cpuMark('Screen Space');
	profiler.section('Screen Space', () => screenEffectsPass(encoder, frameTexture(), depthTexture));

	device.queue.submit([encoder.finish()]);

	profiler.cpuMark('Water');
	if(settings.enableWater)
	{
		profiler.section('Water', () => waterPass(depthTexture));
	}
	//the rivers' water, after the sea: it reads the frame as it was before the water too (rivers.js)
	profiler.section('Rivers', () => rivers.riverPass(depthTexture));

	//(once the water has read the height map: what stands on the land goes in, for what the sky can see)
	profiler.section('Sky Cover', () => skyCover.coverPass());

	profiler.cpuMark('Atmosphere, Clouds, Lightning');
	if(settings.enableAtmosphere)
	{
		profiler.section('Atmosphere', () => atmospherePass(depthTexture));
	}

	//the clouds go over everything, the sky included
	profiler.section('Clouds', () => clouds.cloudPass(depthTexture));

	//a bolt of lightning, if there is one at this moment
	profiler.section('Lightning', () => lightning.lightningPass(depthTexture));

	//the shafts of sun between the clouds, the flash of the lightning, and with the camera under the sea, the water it is looking through
	profiler.cpuMark('Light Shafts, Spray, Rain');
	profiler.section('Light Shafts', () => lightShafts.lightShaftPass(frameTexture(), depthTexture));

	//spray off the waves and rain: see-through, so last, over everything that is behind them
	profiler.section('Smoke', () => smoke.smokePass(depthTexture));		//(the smoke, the fire and the dust: smoke.js)
	profiler.section('Spray, Rain and Snow', () => particles.weatherParticlePass(depthTexture));

	//the wisps the bullets leave, and the rifle in front of everything (in the Hunting game mode)
	profiler.section('Hunting', () => {
		ballistics.trailPass(depthTexture);
		rifle.riflePass();
		weapons.weaponsPass();	//(the gun held, if it is not the rifle)
		plane.gunnerPass();		//(or the Lewis gun on a biplane's ring, in the gunner's seat)
		survivalMap.mapPass();	//(or the map, pulled out: the Survival mode)
		grassThrow.grassHandPass();	//(and the hand throwing grass: G)
		journal.journalPass();	//(or the journal: the inventory)
		shipGuns.gunnerPass();	//(or in a schooner's crow's nest)
	});

	profiler.cpuMark('Anti-Aliasing, Debug Views');
	const encoderDebug = device.createCommandEncoder();

	//anti-aliasing over the finished frame: whichever the setting names. The debug views go on after it, and are left as they are.
	//		A temporal one (TAA, FSR: temporalAA.js) makes what goes on the canvas from the frame, drawn into a texture of its own
	profiler.section('Anti-Aliasing', () => {
		temporalAA.resolve(encoderDebug, depthTexture);
		fxaaPass(encoderDebug, context.getCurrentTexture());
		smaaPass(encoderDebug, context.getCurrentTexture());
	});
	//and the Painterly filter over all of it, last (only the page's own controls go over it: painterly.js)
	profiler.section('Painterly', () => painterly.painterlyPass(encoderDebug, context.getCurrentTexture(), depthTexture));

	if(settings.displayHeightMap)
	{
		postEffectPassTextureDebug_DEPTH32FLOAT(encoderDebug, context.getCurrentTexture(), scene.heightMapDepthTexture, scene.heightMapSampler);
	}
	
	if(settings.displayShadowMapDepth) {
		postEffectPassTextureDebug_DEPTH32FLOAT(encoderDebug, context.getCurrentTexture(), shadowMapping.shadowMapDepthTexture, shadowMapping.shadowMapSampler);
	}
	
	if(settings.displayOceanSpectrum) {
		postEffectPassTextureDebug_RGBA32FLOAT(encoderDebug, context.getCurrentTexture(), water.oceanSpectrumTexture);
	}

	if(settings.displayWaterInitialHeight) {
		postEffectPassTextureDebug_RGBA32FLOAT(encoderDebug, context.getCurrentTexture(), water.initialSpectrumTexture);
	}

	// the wave cascades' maps (see c_waveMaps). The settings keep their old names, from before the cascades
	if(settings.displayWaveHeightRealization) {
		postEffectPassTextureDebug_RGBA16FLOAT(encoderDebug, context.getCurrentTexture(), water.waveTextures[0]);
	}

	if(settings.displayWaterPreComp) {
		postEffectPassTextureDebug_RGBA32FLOAT(encoderDebug, context.getCurrentTexture(), water.preCompTexture);
	}

	if(settings.displayWaterFFT) {
		postEffectPassTextureDebug_RGBA16FLOAT(encoderDebug, context.getCurrentTexture(), water.waveTextures[1]);
	}

	if(settings.displayWaterShifted ) {
		postEffectPassTextureDebug_RGBA16FLOAT(encoderDebug, context.getCurrentTexture(), water.waveTextures[2]);
	}

	if(settings.displayWaterDisplacementSpectrum) {
		postEffectPassTextureDebug_RGBA16FLOAT(encoderDebug, context.getCurrentTexture(), water.slopeTextures[1]);
	}

	if(settings.displayWaterDisplacement) {
		postEffectPassTextureDebug_RGBA16FLOAT(encoderDebug, context.getCurrentTexture(), water.slopeTextures[2]);
	}

	if(settings.displayShoreDistance) {
		postEffectPassTextureDebug_R32FLOAT(encoderDebug, context.getCurrentTexture(), water.shoreDistanceTexture, settings.displayShoreDistanceDebugRange);
	}
	
	if(settings.displaySkyViewLUTtexture) {
		postEffectPassTextureDebug_RGBA16FLOAT(encoderDebug, context.getCurrentTexture(), atmosphere.skyViewLUTtexture);
	}
	
	if(settings.displayTransmittanceLUTtexture) {
		postEffectPassTextureDebug_RGBA16FLOAT(encoderDebug, context.getCurrentTexture(), atmosphere.transmittanceLUTtexture);
	}

	if(settings.displayCloudCoverage) {
		postEffectPassTextureDebug_RGBA8UNORM(encoderDebug, context.getCurrentTexture(), clouds.cloudCoverageTexture);
	}

	if(settings.displayWindTexture) {
		//the gusts alone, slid as far as the wind has carried them: the texture as it lies on the ground
		postEffectPassTextureDebug_RGBA8UNORM(encoderDebug, context.getCurrentTexture(), wind.windTexture, wind.windScrollTexels(), true);
	}
	
	// update the settings from changes made in render loop unless UI settings are changed directly
	profiler.cpuMark('Controls Sync');
	if(!userInterface.guiActive) {
		userInterface.syncSettingsToParams();
	}

	device.queue.submit([encoderDebug.finish()]);

	profiler.cpuMark('Performance Window, Presets');
	profiler.endFrame();	//after the last submit: the times are copied out, and come back to the window a frame or two later
	userInterface.refreshPerformanceWindow();
	userInterface.updateGraphicsPresets();	//the frame rate check that picks the graphics preset (see graphicsPresets.js)
	profiler.cpuFrameDone();
	frameDrawn();	//the loading screen goes once the first frames are drawn (loading.js)
}