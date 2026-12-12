var e = 2560, t = [
	1 / 16,
	4 / 16,
	6 / 16,
	4 / 16,
	1 / 16
], n = 2 ** -16, r = {
	scales: Array.from({ length: 8 }, () => 0),
	halo: 0,
	noiseFloor: 0
};
function i(e) {
	return e.scales.some((e) => e !== 0);
}
//#endregion
//#region src/params.ts
var a = "pyramid-local-contrast";
function o(e) {
	let t = 0;
	for (let n = 0; n < e.length; n++) t = (t << 5) - t + e.charCodeAt(n) | 0;
	return (t >>> 0).toString(36).slice(0, 4);
}
function s(e, t) {
	let n = e;
	for (let r = 1; t.has(o(n)) && r < 1e3; r++) n = `${e}-${r}`;
	return n;
}
var c = s(`${a}.pyramid`, /* @__PURE__ */ new Set()), l = Array.from({ length: 8 }, (e, t) => `scale${t + 1}`), u = Object.fromEntries([
	"halo",
	"noiseFloor",
	"on"
].map((e) => [e, `${c}.${e}`]));
function d(e) {
	return `${c}.${l[e]}`;
}
var f = {
	scale: {
		min: -100,
		max: 100,
		step: 1
	},
	halo: {
		min: -100,
		max: 100,
		step: 1
	},
	noiseFloor: {
		min: 0,
		max: 5,
		step: .01
	}
};
function p() {
	return [
		...l.map((e, t) => d(t)),
		u.halo,
		u.noiseFloor,
		u.on
	];
}
function m(e, t, n, r) {
	let i = e[t];
	return typeof i != "number" || !Number.isFinite(i) ? r : i < n.min ? n.min : i > n.max ? n.max : i;
}
function h(e) {
	return {
		scales: l.map((t, n) => m(e, d(n), f.scale, r.scales[n])),
		halo: m(e, u.halo, f.halo, r.halo),
		noiseFloor: m(e, u.noiseFloor, f.noiseFloor, r.noiseFloor)
	};
}
function g(e) {
	let t = {};
	return l.forEach((n, r) => {
		t[d(r)] = e.scales[r];
	}), t[u.halo] = e.halo, t[u.noiseFloor] = e.noiseFloor, t[u.on] = +!!i(e), t;
}
function _() {
	return g(r);
}
function v(e) {
	if (!l.some((t, n) => d(n) in e)) return null;
	let t = g(h(e));
	return e[u.on] === t[u.on] ? null : t;
}
//#endregion
//#region src/runtime.ts
var y = null;
function b(e) {
	y = e;
}
function x() {
	if (!y) throw Error("[pyramid-local-contrast] api() called before activate()");
	return y;
}
function S(e, t, ...n) {
	return x().react.createElement(e, t, ...n);
}
//#endregion
//#region src/Panel.ts
var C = "Each scale is twice the size of the last. Up boosts, down smooths.";
function w(e) {
	return e === 0 ? `The finest texture. ${C}` : e === 7 ? `The broadest local tone. ${C}` : C;
}
var T = Array.from({ length: 8 }, (e, t) => ({
	label: `Scale ${t + 1}`,
	shownLabel: (e) => e("Scale {n}", { n: t + 1 }),
	...f.scale,
	tip: w(t),
	read: (e) => e.scales[t],
	write: (e, n) => ({
		...e,
		scales: e.scales.map((e, r) => r === t ? n : e)
	}),
	commitLabel: `scale ${t + 1}`
})), E = [{
	label: "Halo control",
	shownLabel: (e) => e("Halo control"),
	...f.halo,
	read: (e) => e.halo,
	write: (e, t) => ({
		...e,
		halo: t
	}),
	commitLabel: "halo control"
}, {
	label: "Noise floor",
	shownLabel: (e) => e("Noise floor"),
	...f.noiseFloor,
	read: (e) => e.noiseFloor,
	write: (e, t) => ({
		...e,
		noiseFloor: t
	}),
	commitLabel: "noise floor"
}];
function D(e, t) {
	let n = (String(t).split(".")[1] ?? "").length;
	return Number((Math.round(e / t) * t).toFixed(n));
}
function O() {
	let { Slider: e } = x().components, { Stack: t } = x().ui, n = x().develop.useParamScope(), i = x().i18n.useT(), a = h(n.getParams()), o = () => h(n.getParams()), s = (e) => n.setParams(g(e)), c = (e) => n.commit(`Pyramid Local Contrast ${e}`), l = (t) => S(e, {
		key: t.label,
		label: t.shownLabel(i),
		title: t.tip === void 0 ? void 0 : i(t.tip),
		value: D(t.read(a), t.step),
		min: t.min,
		max: t.max,
		step: t.step,
		defaultValue: t.read(r),
		onChange: (e) => s(t.write(o(), e)),
		onCommit: () => c(t.commitLabel)
	});
	return S(t, {
		gap: 6,
		style: n.maskId === null ? { padding: 12 } : void 0
	}, S(t, {
		key: "scales",
		gap: 2
	}, ...T.map(l)), S(t, {
		key: "options",
		gap: 2
	}, ...E.map(l)));
}
//#endregion
//#region src/glsl.ts
function k(e) {
	let t = e.toPrecision(10);
	if (/e/i.test(t)) {
		let [e, n] = t.split(/e/i);
		return `${e.includes(".") ? e : `${e}.0`}e${Number(n)}`;
	}
	return t.includes(".") ? t : `${t}.0`;
}
var A = k, j = l.slice(0, -1).reduceRight((e, t, n) => `(k == ${n} ? ${t} : ${e})`, l[7]), M = `
float plcB3(int d) { d = d < 0 ? -d : d; return d == 0 ? ${A(t[2])} : (d == 1 ? ${A(t[1])} : ${A(t[0])}); }
float plcLog(float n) { return log2(max(n, 0.0) + noiseFloor * 0.01 + ${A(n)}); }
vec3 plcStateOf(vec3 p) { return uPrevRaw ? vec3(sqrt(dot(p, p) / 3.0), 0.0, 0.0) : p; }
vec3 plcState(vec2 uv) { return plcStateOf(readPrev(uv)); }
float plcLevel(vec3 st) { return plcLog(st.x) + st.y; }
float plcGain(int k) { return ${j}; }
`, N = `
{
  float longEdge = max(1.0 / uTexel.x, 1.0 / uTexel.y);
  float s = exp2(float(uPassIndex)) * longEdge / ${A(e)};
  float sigma = exp2(-halo / 50.0);
  vec3 st = plcStateOf(c);
  float Lc = plcLevel(st);
  float sum = 0.0;
  float wsum = 0.0;
  for (int dy = -2; dy <= 2; dy++) {
    for (int dx = -2; dx <= 2; dx++) {
      float Ls = plcLevel(plcState(vUv + vec2(float(dx), float(dy)) * s * uTexel));
      float dL = (Ls - Lc) / sigma;
      float w = plcB3(dx) * plcB3(dy) * exp(-0.5 * dL * dL);
      sum += w * Ls;
      wsum += w;
    }
  }
  float coarse = sum / wsum;
  float d = clamp(Lc - coarse, ${A(-5)}, ${A(5)});
  float acc = st.z + plcGain(uPassIndex) * 0.01 * d;
  c = uPassIndex == uPassCount - 1 ? vec3(acc, 0.0, 0.0) : vec3(st.x, coarse - plcLog(st.x), acc);
}
`, P = `
{
  if (on > 0.5) {
    lin *= exp2(clamp(stageResult.x, ${A(-8)}, ${A(8)}));
  }
}
`;
//#endregion
//#region src/stage.ts
function F() {
	return [
		...l.map((e, t) => ({
			key: e,
			glslType: "float",
			default: 0,
			range: { ...f.scale },
			label: `scale ${t + 1}`
		})),
		{
			key: "halo",
			glslType: "float",
			default: 0,
			range: { ...f.halo },
			label: "halo control"
		},
		{
			key: "noiseFloor",
			glslType: "float",
			default: 0,
			range: { ...f.noiseFloor },
			label: "noise floor"
		}
	];
}
function I() {
	return {
		glsl: N,
		helpers: M,
		iterations: 8,
		uniforms: F()
	};
}
function L() {
	return {
		id: c,
		name: "Pyramid Local Contrast",
		phase: "scene-linear",
		priority: 60,
		glsl: P,
		uniforms: [{
			key: "on",
			glslType: "float",
			default: 0,
			computed: !0
		}],
		passes: [I()],
		computeUniforms: ({ paramBag: e }) => ({ on: g(h(e))[u.on] }),
		dormantWhen: { on: 0 },
		presetScope: "global",
		mask: { maskable: !0 }
	};
}
function R() {
	return [L()];
}
//#endregion
//#region src/index.ts
var z = `${a}.panel`, B = null;
function V() {
	let e = x().stores.useDevelopStore.getState();
	e.setDynParams(_()), e.commitEdit("Pyramid Local Contrast reset", { detail: "All settings" });
}
function H(e) {
	b(e);
	for (let t of R()) e.registerProcessingStage(t);
	e.registerPanel({
		id: z,
		title: "Pyramid Local Contrast",
		component: O,
		defaultDock: {
			module: "develop",
			direction: "right",
			order: 7,
			width: 268
		},
		modules: ["develop"],
		onReset: V,
		mask: {
			component: O,
			owns: p()
		}
	}), B = e.stores.useDevelopStore.subscribe((e, t) => {
		if (e.paramBag === t.paramBag) return;
		let n = v(e.paramBag);
		n && e.setDynParams(n);
	});
}
function U() {
	B?.(), B = null;
	try {
		let e = x();
		for (let t of R()) e.unregisterProcessingStage(t.id);
	} catch {}
}
//#endregion
export { H as activate, U as deactivate };

//# sourceMappingURL=index.js.map