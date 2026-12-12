// The Develop panel: the eight scale sliders, then halo control and the
// noise floor — core sliders only. Sliders write the bag live and commit on
// release with their own label.
//
// It edits whatever useParamScope hands it: the photo's bag in the dock, a
// mask's in the Masking panel's Adjust tab. Nothing here measures the photo,
// so a mask's panel has every slider.

import { DEFAULT_PARAMS, SCALES, type Params } from "./model";
import { RANGE, deriveAll, readParams } from "./params";
import { api, h } from "./runtime";

type Translate = (key: string, values?: Readonly<Record<string, string | number>>) => string;

export interface SliderSpec {
  /** The English label: the slider's key, and the message its shown label comes from. */
  label: string;
  shownLabel(t: Translate): string;
  min: number;
  max: number;
  step: number;
  tip?: string;
  read(p: Params): number;
  write(p: Params, value: number): Params;
  commitLabel: string;
}

const LADDER = "Each scale is twice the size of the last. Up boosts, down smooths.";

function scaleTip(k: number): string {
  if (k === 0) return `The finest texture. ${LADDER}`;
  if (k === SCALES - 1) return `The broadest local tone. ${LADDER}`;
  return LADDER;
}

export const SCALE_SLIDERS: readonly SliderSpec[] = Array.from({ length: SCALES }, (_, k) => ({
  label: `Scale ${k + 1}`,
  shownLabel: (t) => t("Scale {n}", { n: k + 1 }),
  ...RANGE.scale,
  tip: scaleTip(k),
  read: (p) => p.scales[k],
  write: (p, value) => ({ ...p, scales: p.scales.map((g, i) => (i === k ? value : g)) }),
  commitLabel: `scale ${k + 1}`,
}));

export const OPTION_SLIDERS: readonly SliderSpec[] = [
  {
    label: "Halo control",
    shownLabel: (t) => t("Halo control"),
    ...RANGE.halo,
    read: (p) => p.halo,
    write: (p, halo) => ({ ...p, halo }),
    commitLabel: "halo control",
  },
  {
    label: "Noise floor",
    shownLabel: (t) => t("Noise floor"),
    ...RANGE.noiseFloor,
    read: (p) => p.noiseFloor,
    write: (p, noiseFloor) => ({ ...p, noiseFloor }),
    commitLabel: "noise floor",
  },
];

// Core prints a Slider's value raw, so a bag value off the step (a preset,
// another release, a mask copy) is shown snapped. Only the display: live()
// and deriveAll keep the bag's own values.
function snap(v: number, step: number): number {
  const decimals = (String(step).split(".")[1] ?? "").length;
  return Number((Math.round(v / step) * step).toFixed(decimals));
}

export function PyramidPanel() {
  const { Slider } = api().components;
  const { Stack } = api().ui;
  const scope = api().develop.useParamScope();
  const t = api().i18n.useT();
  const p = readParams(scope.getParams());

  const live = (): Params => readParams(scope.getParams());
  const apply = (next: Params) => scope.setParams(deriveAll(next));
  const commit = (what: string) => scope.commit(`Pyramid Local Contrast ${what}`);

  const slider = (spec: SliderSpec) =>
    h(Slider, {
      key: spec.label,
      label: spec.shownLabel(t),
      title: spec.tip === undefined ? undefined : t(spec.tip),
      value: snap(spec.read(p), spec.step),
      min: spec.min,
      max: spec.max,
      step: spec.step,
      defaultValue: spec.read(DEFAULT_PARAMS),
      onChange: (v: number) => apply(spec.write(live(), v)),
      // Undo's step names are stored with the edit, so they stay English.
      onCommit: () => commit(spec.commitLabel),
    });

  return h(
    Stack,
    { gap: 6, style: scope.maskId === null ? { padding: 12 } : undefined },
    h(Stack, { key: "scales", gap: 2 }, ...SCALE_SLIDERS.map(slider)),
    h(Stack, { key: "options", gap: 2 }, ...OPTION_SLIDERS.map(slider)),
  );
}
