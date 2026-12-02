/*
	THE TOPOLOGY VIEW (Debug > View Mode: Topology): every mesh's triangles drawn as their edges, each mesh in a colour of its own, and a
	table of how many triangles each draws a frame, to find what has too many, or triangles that are broken (spikes and slivers).
	Nothing of any mesh's own code is changed: this wraps WebGPU itself (installed before anything is made: rotatingCube.js imports it
	first), so every mesh drawn now or added later is in it.

	HOW. Each render pipeline that draws triangles into a frame with a depth buffer (the meshes; not the full-screen passes) gets a
	twin the first time it is drawn in this view: the same vertex stage, bind groups and vertex buffers, but drawing lines, with a
	fragment stage of its own that writes its colour. Each draw of it is drawn again with the twin, through an index buffer of lines,
	two indices for each of a triangle's three edges:
		an indexed draw:	its index buffer's twin, made from it on the GPU (LINES_OF_INDICES) before each frame's first render pass
							that comes after it changes (written by the CPU), or before every one (written by the GPU)
		a draw:				a fixed run of lines over 0, 1, 2... (LIST: a triangle list's, STRIP: a triangle strip's), its first vertex
							the base vertex, so vertex_index is what it was
		a drawIndirect:		its arguments' twin (LINES_OF_ARGUMENTS: as a drawIndexedIndirect's over LIST), made on the GPU before
							every render pass, as the arguments are worked out on the GPU each frame
	The twin's bind groups are the original's own: an 'auto' layout's are asked of it (getBindGroupLayout, as many as it has: the
	error scope says where they stop), so what the frame binds for the mesh is bound for the lines too.
	Wireframe: the meshes are not drawn, only their lines (hidden by the lines in front). Wireframe over shaded: both, the lines tested
	against the meshes' depth (as near or nearer).
*/

const MODES = { off: 0, wire: 1, over: 2 };
const state = { mode: 0 };
export function setTopologyMode(mode) {
	state.mode = MODES[mode] ?? 0;
	panel(state.mode != 0);
}

const LIST_CAP = 1 << 22;		// lines' indices in LIST (a draw or drawIndirect of up to 700k triangles an instance)

const INDEX = GPUBufferUsage.INDEX, INDIRECT = GPUBufferUsage.INDIRECT, STORAGE = GPUBufferUsage.STORAGE;
const pipelines = new WeakMap();		// pipeline: { device, desc, eligible, strip, label, colour, twins: [mode]: pipeline | null | promise }
const buffers = new WeakMap();			// index or indirect buffer: { gpuWritten, dirty, format, twin, params }
const indexBuffers = new Set(), indirectBuffers = new Set();
const passes = new WeakMap();			// render pass: { pipeline, index: [buffer, format, offset, size] }
let gpu = null;							// { device, lineIndices, lineArgs, list, strip } once something is drawn in the view
let pipelineCount = 0;

const raw = {
	createRenderPipeline: GPUDevice.prototype.createRenderPipeline,
	createBuffer: GPUDevice.prototype.createBuffer,
	destroy: GPUBuffer.prototype.destroy,
	writeBuffer: GPUQueue.prototype.writeBuffer,
	submit: GPUQueue.prototype.submit,
	beginRenderPass: GPUCommandEncoder.prototype.beginRenderPass,
	setPipeline: GPURenderPassEncoder.prototype.setPipeline,
	setIndexBuffer: GPURenderPassEncoder.prototype.setIndexBuffer,
	draw: GPURenderPassEncoder.prototype.draw,
	drawIndexed: GPURenderPassEncoder.prototype.drawIndexed,
	drawIndirect: GPURenderPassEncoder.prototype.drawIndirect,
	drawIndexedIndirect: GPURenderPassEncoder.prototype.drawIndexedIndirect,
	setBindGroup: GPURenderPassEncoder.prototype.setBindGroup,
	createBindGroup: GPUDevice.prototype.createBindGroup,
	getBindGroupLayout: GPURenderPipeline.prototype.getBindGroupLayout,
	getCurrentTexture: GPUCanvasContext.prototype.getCurrentTexture,
};

// (a colour each, from a palette of ones easily told apart, in the order the meshes are first drawn in the view)
const PALETTE = ['#e6194b', '#3cb44b', '#ffe119', '#4363d8', '#f58231', '#911eb4', '#46f0f0', '#f032e6', '#bcf60c', '#fabebe', '#008080',
	'#e6beff', '#9a6324', '#fffac8', '#800000', '#aaffc3', '#808000', '#ffd8b1', '#000075', '#ffffff'].map((h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255));
let coloured = 0;
const colourOf = (info) => info.colour ??= PALETTE[coloured++ % PALETTE.length];

GPUDevice.prototype.createRenderPipeline = function (desc) {
	const pipeline = raw.createRenderPipeline.call(this, desc);
	try {
		const topology = desc.primitive?.topology ?? 'triangle-list';
		const eligible = !!desc.depthStencil && (desc.fragment?.targets?.length ?? 0) > 0 && (topology == 'triangle-list' || topology == 'triangle-strip');
		pipelineCount++;
		const label = desc.label || `pipeline ${pipelineCount}`;
		const kept = { layout: desc.layout, vertex: desc.vertex, fragment: desc.fragment && { ...desc.fragment, targets: [...desc.fragment.targets] }, primitive: { ...desc.primitive },
			depthStencil: desc.depthStencil && { ...desc.depthStencil }, multisample: desc.multisample && { ...desc.multisample } };
		pipelines.set(pipeline, { device: this, desc: kept, eligible, strip: topology == 'triangle-strip', label, colour: null, twins: [] });
	} catch (e) { /* (never in the way of the game) */ }
	return pipeline;
};
// index and indirect buffers can be read by the GPU's conversions (and an indirect one copied, for the table)
GPUDevice.prototype.createBuffer = function (desc) {
	let usage = desc.usage;
	const mapped = usage & (GPUBufferUsage.MAP_READ | GPUBufferUsage.MAP_WRITE);
	if (!mapped && (usage & (INDEX | INDIRECT))) usage |= STORAGE;
	const buffer = raw.createBuffer.call(this, usage == desc.usage ? desc : { ...desc, usage });
	if (!mapped && (usage & (INDEX | INDIRECT))) buffers.set(buffer, { gpuWritten: !!(desc.usage & STORAGE), dirty: true, format: 'uint32', twin: null, params: null, offsets: new Set() });
	return buffer;
};
GPUBuffer.prototype.destroy = function () {
	const b = buffers.get(this);
	if (b) { b.twin?.destroy(); indexBuffers.delete(this); indirectBuffers.delete(this); buffers.delete(this); }
	return raw.destroy.call(this);
};
GPUQueue.prototype.writeBuffer = function (buffer) {
	const b = buffers.get(buffer);
	if (b) b.dirty = true;
	return raw.writeBuffer.apply(this, arguments);
};

/*
	THE CONVERSIONS, on the GPU. Of an index buffer (uint16 or uint32): triangle t's indices a, b, c to lines a b, b c, c a at 6t.
	Of drawIndirect arguments (vertexCount, instanceCount, firstVertex, firstInstance) at every 4 bytes k: drawIndexedIndirect
	arguments at 5k (as many of LIST's indices as the triangles need, the instances, LIST from its start, firstVertex as the
	base vertex, firstInstance)
*/
const CONVERT = /* wgsl */`
	struct Params { count: u32, wide: u32, cap: u32, pad: u32 }
	@group(0) @binding(0) var<storage, read> source: array<u32>;
	@group(0) @binding(1) var<storage, read_write> lines: array<u32>;
	@group(0) @binding(2) var<uniform> P: Params;
	fn indexAt(j: u32) -> u32 {
		if (P.wide == 1u) { return source[min(j, arrayLength(&source) - 1u)]; }
		let w = source[min(j >> 1u, arrayLength(&source) - 1u)];
		return select(w & 0xffffu, w >> 16u, (j & 1u) == 1u);
	}
	@compute @workgroup_size(64)
	fn lineIndices(@builtin(global_invocation_id) id: vec3u) {
		let t = id.x + id.y * 65535u * 64u;
		if (t >= P.count) { return; }
		let a = indexAt(3u * t);
		let b = indexAt(3u * t + 1u);
		let c = indexAt(3u * t + 2u);
		let o = 6u * t;
		lines[o] = a; lines[o + 1u] = b; lines[o + 2u] = b; lines[o + 3u] = c; lines[o + 4u] = c; lines[o + 5u] = a;
	}
	@compute @workgroup_size(64)
	fn lineArgs(@builtin(global_invocation_id) id: vec3u) {
		let k = id.x + id.y * 65535u * 64u;
		if (k >= P.count) { return; }
		let vertices = source[k];
		let o = 5u * k;
		lines[o] = min(vertices / 3u * 6u, P.cap);
		lines[o + 1u] = source[k + 1u];
		lines[o + 2u] = 0u;
		lines[o + 3u] = source[k + 2u];
		lines[o + 4u] = source[k + 3u];
	}
`;
function setUp(device) {
	if (gpu) return gpu;
	const module = device.createShaderModule({ label: 'topology view conversions', code: CONVERT });
	const make = (entryPoint) => device.createComputePipeline({ label: 'topology view ' + entryPoint, layout: 'auto', compute: { module, entryPoint } });
	// the fixed runs of lines: a triangle list's 0 1 1 2 2 0, 3 4 4 5 5 3...; a strip's triangle t: t t+1, t+1 t+2, t+2 t
	const fixed = (label, of) => {
		const data = new Uint32Array(LIST_CAP);
		for (let t = 0; t * 6 < LIST_CAP; t++) of(t).forEach((v, k) => { if (t * 6 + k < LIST_CAP) data[t * 6 + k] = v; });
		const buffer = raw.createBuffer.call(device, { label, size: data.byteLength, usage: INDEX | GPUBufferUsage.COPY_DST });
		raw.writeBuffer.call(device.queue, buffer, 0, data);
		return buffer;
	};
	gpu = {
		device, lineIndices: make('lineIndices'), lineArgs: make('lineArgs'),
		list: fixed('topology view: lines of a triangle list', (t) => [3 * t, 3 * t + 1, 3 * t + 1, 3 * t + 2, 3 * t + 2, 3 * t]),
		strip: fixed('topology view: lines of a triangle strip', (t) => [t, t + 1, t + 1, t + 2, t + 2, t]),
	};
	return gpu;
}
// a buffer's twin, and what its conversion is told (made again if its index format changes)
function twinOf(buffer, b, kind, format) {
	const { device } = gpu;
	if (b.twin && b.format == format) return b.twin;
	b.twin?.destroy();
	b.format = format;
	const words = Math.floor(buffer.size / 4);
	const count = kind == 'index' ? Math.floor(buffer.size / (format == 'uint16' ? 2 : 4) / 3) : Math.max(words - 3, 0);
	const size = Math.max(16, kind == 'index' ? Math.ceil(buffer.size / (format == 'uint16' ? 2 : 4)) * 8 + 16 : words * 20 + 16);
	b.twin = raw.createBuffer.call(device, { label: `topology view: ${buffer.label || 'buffer'}'s lines`, size, usage: STORAGE | INDEX | INDIRECT | GPUBufferUsage.COPY_SRC });
	b.params = raw.createBuffer.call(device, { label: 'topology view params', size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
	raw.writeBuffer.call(device.queue, b.params, 0, new Uint32Array([count, format == 'uint16' ? 0 : 1, LIST_CAP, 0]));
	b.count = count;
	b.dirty = true;
	(kind == 'index' ? indexBuffers : indirectBuffers).add(buffer);
	return b.twin;
}
function convert(encoder, buffer, b, pipeline) {
	if (!b.twin || b.count == 0 || buffer.size < 4) return;
	const { device } = gpu;
	const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [
		{ binding: 0, resource: { buffer, size: Math.floor(buffer.size / 4) * 4 } }, { binding: 1, resource: { buffer: b.twin } }, { binding: 2, resource: { buffer: b.params } }] });
	const pass = encoder.beginComputePass({ label: 'topology view conversion' });
	pass.setPipeline(pipeline);
	pass.setBindGroup(0, group);
	const groups = Math.ceil(b.count / 64);
	pass.dispatchWorkgroups(Math.min(groups, 65535), Math.ceil(groups / 65535));
	pass.end();
}
GPUCommandEncoder.prototype.beginRenderPass = function (desc) {
	if (state.mode && gpu) {
		for (const buffer of indexBuffers) {
			const b = buffers.get(buffer);
			if (b && (b.dirty || b.gpuWritten)) { convert(this, buffer, b, gpu.lineIndices); b.dirty = false; }
		}
		for (const buffer of indirectBuffers) { const b = buffers.get(buffer); if (b) convert(this, buffer, b, gpu.lineArgs); }
	}
	return raw.beginRenderPass.call(this, desc);
};

// THE TWIN PIPELINES: lines, the mesh's colour into the first target (the rest left as they are), made in the background; null if
//		WebGPU will not have it (that mesh is then drawn as it is)
function twinPipeline(info, mode) {
	const had = info.twins[mode];
	if (had !== undefined) return had instanceof Promise ? null : had;
	info.twins[mode] = (async () => {
		const { device, desc } = info;
		// (an 'auto' layout's bind groups go with that pipeline alone: its twin has an 'auto' layout of its own, from the same
		//		shaders, the mesh's fragment stage too, so its lines are in the mesh's own colours; and a copy of each bind group,
		//		made for it from what the frame's was made from: AUTO GROUPS, below)
		const auto = desc.layout == 'auto';
		const [r, g, b] = colourOf(info);
		const targets = desc.fragment.targets;
		const typeOf = (format) => /sint/.test(format) ? 'vec4i' : /uint/.test(format) ? 'vec4u' : 'vec4f';
		const fields = targets.map((t, k) => `@location(${k}) o${k}: ${typeOf(t?.format)}`).join(', ');
		const values = targets.map((t, k) => k == 0 ? `vec4f(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)}, 1.0)` : `${typeOf(t?.format)}()`).join(', ');
		const module = device.createShaderModule({ label: 'topology view: ' + info.label, code: `struct Out { ${fields} }\n@fragment fn main() -> Out { return Out(${values}); }` });
		const compare = desc.depthStencil.depthCompare ?? 'less';
		const depthCompare = mode == MODES.wire ? compare : compare == 'less' ? 'less-equal' : compare == 'greater' ? 'greater-equal' : compare;
		device.pushErrorScope('validation');
		const twin = raw.createRenderPipeline.call(device, {
			label: 'topology view: ' + info.label, layout: desc.layout,
			vertex: desc.vertex,
			fragment: auto ? desc.fragment : { module, entryPoint: 'main', targets: targets.map((t, k) => t && { format: t.format, writeMask: k == 0 ? GPUColorWrite.ALL : 0 }) },
			primitive: { topology: 'line-list', frontFace: desc.primitive?.frontFace, unclippedDepth: desc.primitive?.unclippedDepth },
			depthStencil: { format: desc.depthStencil.format, depthWriteEnabled: mode == MODES.wire ? !!desc.depthStencil.depthWriteEnabled : false, depthCompare },
			multisample: desc.multisample ? { count: desc.multisample.count } : undefined,
		});
		const error = await device.popErrorScope();
		if (error) console.warn('topology view: no lines for', info.label, error.message);
		info.auto = auto;
		info.twins[mode] = error ? null : twin;
	})();
	return null;
}

/*
	AUTO GROUPS: a bind group made with a layout an 'auto' pipeline gave (getBindGroupLayout) is kept with what it was made from, so
	the twin can have one of its own just like it (made the first time, and kept)
*/
const layoutOf = new WeakMap();		// layout: [pipeline, group index]
const madeFrom = new WeakMap();		// bind group: { desc, pipeline, index, copies: WeakMap twin: bind group }
GPURenderPipeline.prototype.getBindGroupLayout = function (index) {
	const layout = raw.getBindGroupLayout.call(this, index);
	if (pipelines.get(this)?.eligible) layoutOf.set(layout, [this, index]);
	return layout;
};
GPUDevice.prototype.createBindGroup = function (desc) {
	const group = raw.createBindGroup.call(this, desc);
	const from = layoutOf.get(desc.layout);
	if (from) madeFrom.set(group, { desc, device: this, pipeline: from[0], index: from[1], copies: new WeakMap() });
	return group;
};
GPURenderPassEncoder.prototype.setBindGroup = function (index, group) {
	if (state.mode) (passOf(this).groups ??= [])[index] = [...arguments];
	return raw.setBindGroup.apply(this, arguments);
};
// (the twin's copies of the bound groups, or null: one not made from this pipeline's layouts)
function copiesFor(at) {
	const out = [];
	for (const [index, bound] of (at.p.groups ?? []).entries()) {
		if (!bound || !bound[1]) continue;
		const made = madeFrom.get(bound[1]);
		if (!made || made.pipeline !== at.info.pipeline) return null;
		let copy = made.copies.get(at.twin);
		if (!copy) made.copies.set(at.twin, copy = raw.createBindGroup.call(made.device, { ...made.desc, layout: raw.getBindGroupLayout.call(at.twin, made.index) }));
		out.push([index, copy, bound]);
	}
	return out;
}

// THE DRAWS: as they are, and their lines
const passOf = (pass) => { let p = passes.get(pass); if (!p) passes.set(pass, p = { pipeline: null, index: null }); return p; };
GPURenderPassEncoder.prototype.setPipeline = function (pipeline) {
	if (state.mode) passOf(this).pipeline = pipeline;
	return raw.setPipeline.call(this, pipeline);
};
GPURenderPassEncoder.prototype.setIndexBuffer = function (buffer, format, offset, size) {
	if (state.mode) passOf(this).index = [buffer, format, offset ?? 0, size];
	return raw.setIndexBuffer.apply(this, arguments);
};
// what is drawn (as it is) and with what its lines are, if it is a mesh: { info, twin } or null
function inView(pass) {
	const p = passes.get(pass), info = p?.pipeline && pipelines.get(p.pipeline);
	if (!info?.eligible) return null;
	info.pipeline = p.pipeline;
	colourOf(info);
	setUp(info.device);
	return { p, info, twin: twinPipeline(info, state.mode) };
}
function lines(pass, at, draw) {
	if (!at.twin) return;
	const copies = at.info.auto ? copiesFor(at) : [];
	if (!copies) return;
	raw.setPipeline.call(pass, at.twin);
	for (const [index, copy, bound] of copies) raw.setBindGroup.call(pass, index, copy, ...bound.slice(2));
	draw();
	raw.setPipeline.call(pass, at.p.pipeline);
	for (const [, , bound] of copies) raw.setBindGroup.apply(pass, bound);
	if (at.p.index) raw.setIndexBuffer.apply(pass, at.p.index);
}
GPURenderPassEncoder.prototype.draw = function (vertexCount, instanceCount = 1, firstVertex = 0, firstInstance = 0) {
	const at = state.mode && inView(this);
	if (!at) return raw.draw.apply(this, arguments);
	const triangles = at.info.strip ? Math.max(vertexCount - 2, 0) : Math.floor(vertexCount / 3);
	count(at.info, triangles * instanceCount);
	if (state.mode == MODES.over) raw.draw.apply(this, arguments);
	lines(this, at, () => {
		raw.setIndexBuffer.call(this, at.info.strip ? gpu.strip : gpu.list, 'uint32');
		raw.drawIndexed.call(this, Math.min(triangles * 6, LIST_CAP), instanceCount, 0, firstVertex, firstInstance);
	});
};
GPURenderPassEncoder.prototype.drawIndexed = function (indexCount, instanceCount = 1, firstIndex = 0, baseVertex = 0, firstInstance = 0) {
	const at = state.mode && inView(this);
	const index = at && at.p.index, b = index && buffers.get(index[0]);
	if (!at || !b || at.info.strip) return raw.drawIndexed.apply(this, arguments);
	const triangles = Math.floor(indexCount / 3);
	count(at.info, triangles * instanceCount);
	if (state.mode == MODES.over) raw.drawIndexed.apply(this, arguments);
	const twin = twinOf(index[0], b, 'index', index[1]);
	const first = index[2] / (index[1] == 'uint16' ? 2 : 4) + firstIndex;
	lines(this, at, () => {
		raw.setIndexBuffer.call(this, twin, 'uint32');
		raw.drawIndexed.call(this, triangles * 6, instanceCount, first * 2, baseVertex, firstInstance);
	});
};
GPURenderPassEncoder.prototype.drawIndirect = function (indirectBuffer, indirectOffset) {
	const at = state.mode && inView(this);
	const b = at && buffers.get(indirectBuffer);
	if (!at || !b || at.info.strip) return raw.drawIndirect.apply(this, arguments);
	if (state.mode == MODES.over) raw.drawIndirect.apply(this, arguments);
	const twin = twinOf(indirectBuffer, b, 'indirect', 'uint32');
	countIndirect(at.info, twin, indirectOffset * 5);
	lines(this, at, () => {
		raw.setIndexBuffer.call(this, gpu.list, 'uint32');
		raw.drawIndexedIndirect.call(this, twin, indirectOffset * 5);
	});
};

/*
	THE TABLE: triangles a frame (and draws) for each mesh, over the last second, the most first. A drawIndirect's are read back from
	its arguments' twin (each LIST index pair a line, six a triangle)
*/
let tally = new Map(), indirect = [], lastIndirect = [], frames = 0, since = performance.now(), reading = false, el = null;
function row(info) { let r = tally.get(info.label); if (!r) tally.set(info.label, r = { info, triangles: 0, draws: 0, indirect: false }); return r; }
function count(info, triangles) { const r = row(info); r.triangles += triangles; r.draws++; }
function countIndirect(info, twin, offset) { const r = row(info); r.draws++; r.indirect = true; if (indirect.length < 1024) indirect.push([r, twin, offset]); }
GPUQueue.prototype.submit = function (buffers) {
	const out = raw.submit.call(this, buffers);
	if (state.mode && gpu && !reading && performance.now() - since > 1000 && frames > 0) report(this);
	return out;
};
async function report(queue) {
	reading = true;
	const rows = tally, seen = lastIndirect, n = frames;
	tally = new Map(); lastIndirect = []; frames = 0; since = performance.now();
	try {
		if (seen.length) {
			const read = raw.createBuffer.call(gpu.device, { label: 'topology view read back', size: seen.length * 8, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
			const encoder = gpu.device.createCommandEncoder();
			seen.forEach(([, twin, offset], k) => encoder.copyBufferToBuffer(twin, offset, read, k * 8, 8));
			raw.submit.call(queue, [encoder.finish()]);
			await read.mapAsync(GPUMapMode.READ);
			const words = new Uint32Array(read.getMappedRange());
			seen.forEach(([r], k) => { const into = rows.get(r.info.label); if (into) into.triangles += Math.floor(words[k * 2] / 6) * words[k * 2 + 1] * n; });
			read.unmap(); raw.destroy.call(read);
		}
		show([...rows.values()].map((r) => ({ ...r, triangles: r.triangles / n, draws: r.draws / n })).sort((a, b) => b.triangles - a.triangles));
	} catch (e) { /* (the next second) */ }
	reading = false;
}
// A FRAME: each new texture of the canvas (the game's frames, whatever the browser's timer does); a frame's indirect draws, the last
//		whole frame's, are read back
let lastTexture = null;
GPUCanvasContext.prototype.getCurrentTexture = function () {
	const texture = raw.getCurrentTexture.call(this);
	if (state.mode && texture !== lastTexture) { lastTexture = texture; frames++; lastIndirect = indirect; indirect = []; }
	return texture;
};

const fmt = (n) => n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : Math.round(n) + '';
function panel(on) {
	if (on && !el) {
		el = document.createElement('div');
		el.style.cssText = 'position:fixed; left:16px; bottom:16px; z-index:50; max-height:45vh; overflow:auto; background:rgba(10,12,16,0.82); color:#e8e8e8; font:12px/1.35 ui-monospace,Consolas,monospace; padding:8px 10px; border-radius:6px; pointer-events:auto; min-width:300px;';
		document.body.appendChild(el);
	}
	if (el) el.style.display = on ? '' : 'none';
	if (on) { el.textContent = 'Topology: counting...'; frames = 0; tally = new Map(); indirect = []; since = performance.now(); }
}
function show(rows) {
	if (!el || !state.mode) return;
	const total = rows.reduce((s, r) => s + r.triangles, 0);
	const swatch = (c) => `<span style="display:inline-block;width:9px;height:9px;margin-right:6px;background:rgb(${c.map((v) => Math.round(v * 255)).join(',')})"></span>`;
	el.innerHTML = `<div style="margin-bottom:4px"><b>Triangles a frame: ${fmt(total)}</b> <span style="opacity:.6">(${rows.length} meshes)</span></div>`
		+ `<table style="border-collapse:collapse">${rows.slice(0, 40).map((r) => `<tr><td style="padding-right:10px">${swatch(r.info.colour)}${r.info.label.replace(/[<&]/g, '')}${r.indirect ? ' <span style="opacity:.55">(GPU-drawn)</span>' : ''}</td>`
		+ `<td style="text-align:right;padding-right:10px">${fmt(r.triangles)}</td><td style="text-align:right;opacity:.6">${fmt(r.draws)} draws</td></tr>`).join('')}</table>`;
}
