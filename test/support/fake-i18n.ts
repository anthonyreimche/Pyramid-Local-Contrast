// A stand-in for api.i18n: it looks keys up in the messages it was given,
// fills `{name}` placeholders the way core does, and records every key the
// extension asked for, in any language.

import type { SafelightAPI } from "../../src/safelight";

type Values = Readonly<Record<string, string | number>>;

export interface FakeI18n {
  i18n: SafelightAPI["i18n"];
  asked: Set<string>;
}

const fill = (text: string, values?: Values): string =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));

export function fakeI18n(language = "en", messages: Record<string, string> = {}): FakeI18n {
  const asked = new Set<string>();
  const t = (key: string, values?: Values): string => {
    asked.add(key);
    return fill(messages[key] ?? key, values);
  };
  return {
    asked,
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
  };
}
