/// <reference types="vite/client" />

// Pyramid Local Contrast in the interface's language (Safelight 3.2.11,
// #326). Its text is keyed by the English: the panel reads it through
// api.i18n, and what it registers (the panel's title) Safelight translates
// under the same key. Every locale file translates every key the extension
// shows; Undo's step names stay English, because they are saved with the edit.

import { afterEach, describe, expect, it } from "vitest";
import manifest from "../safelight.json";
import { activate, deactivate } from "../src/index";
import { PyramidPanel } from "../src/Panel";
import { initRuntime } from "../src/runtime";
import type { PanelContribution, ParamScope, SafelightAPI, SliderProps } from "../src/safelight";
import { fakeI18n } from "./support/fake-i18n";
import { type DevelopSlice, fakeStore } from "./support/fake-store";

const FILES = import.meta.glob<Record<string, string>>("../locales/*.json", { eager: true, import: "default" });
const LOCALES = new Map(Object.entries(FILES).map(([path, table]) => [path.replace(/^.*\/|\.json$/g, ""), table]));
const locale = (code: string): Record<string, string> => LOCALES.get(code) ?? {};
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

interface Element {
  type: unknown;
  props: Record<string, unknown>;
  children: unknown[];
}

const Slider = () => null;
const Stack = () => null;

function sliderProps(node: unknown): SliderProps[] {
  if (!node || typeof node !== "object") return [];
  const el = node as Element;
  const own = el.type === Slider ? [el.props as unknown as SliderProps] : [];
  return [...own, ...el.children.flatMap(sliderProps)];
}

/** The API activate and the panel see, in `language`, with the photo's bag in
 *  the dock or a mask's when `inMask`. */
function rig(language = "en", messages: Record<string, string> = {}, inMask = false) {
  const { i18n, asked } = fakeI18n(language, messages);
  const panels: PanelContribution[] = [];
  const commits: string[] = [];
  const photo = fakeStore<DevelopSlice>({
    photoId: "p1",
    paramBag: {},
    setDynParams: (patch) => photo.setState((s) => ({ paramBag: { ...s.paramBag, ...patch } })),
    commitEdit: async (label) => void commits.push(label),
  });
  const scope: ParamScope = {
    maskId: inMask ? "mask-1" : null,
    getParam: (key) => photo.getState().paramBag[key],
    getParams: () => photo.getState().paramBag,
    setParams: (patch) => photo.getState().setDynParams(patch),
    commit: (label) => void photo.getState().commitEdit(label),
  };
  const createElement = (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): Element => ({
    type,
    props: props ?? {},
    children,
  });
  const api = {
    version: 1,
    extensionId: "pyramid-local-contrast",
    react: { createElement },
    registerProcessingStage: () => {},
    unregisterProcessingStage: () => {},
    registerPanel: (c: PanelContribution) => void panels.push(c),
    components: { Slider },
    ui: { Stack },
    stores: { useDevelopStore: photo },
    develop: { useParamScope: () => scope },
    i18n,
  } as unknown as SafelightAPI;
  initRuntime(api);
  return { api, asked, panels, commits, sliders: () => sliderProps(PyramidPanel()) };
}

/** Every key the extension shows: what it registers, and what its panel asks
 *  for in the dock and in a mask. */
function shownKeys(): Set<string> {
  const keys = new Set<string>([manifest.name]);
  const docked = rig();
  activate(docked.api);
  for (const p of docked.panels) keys.add(p.title);
  docked.sliders();
  const masked = rig("en", {}, true);
  masked.sliders();
  for (const k of [...docked.asked, ...masked.asked]) keys.add(k);
  return keys;
}

describe("Pyramid Local Contrast in other languages", () => {
  afterEach(() => deactivate());

  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    expect([...manifest.languages.available].sort()).toEqual([...LOCALES.keys()].sort());
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", () => {
    const keys = [...shownKeys()].sort();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels its sliders and their tooltips in the language in use, and keeps Undo's step names in English", () => {
    const fr = locale("fr");
    const { sliders, commits } = rig("fr", fr);
    const shown = sliders();
    expect(shown.map((s) => s.label)).toEqual([
      ...Array.from({ length: 8 }, (_, k) => fr["Scale {n}"].replace("{n}", String(k + 1))),
      fr["Halo control"],
      fr["Noise floor"],
    ]);
    expect(shown[1].title).toBe(fr["Each scale is twice the size of the last. Up boosts, down smooths."]);
    shown[2].onCommit?.();
    expect(commits).toEqual(["Pyramid Local Contrast scale 3"]);
  });
});
