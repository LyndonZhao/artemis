/**
 * Copyright 2026 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { FALLBACK_LANG, TRANSLATIONS } from './translations';

export type TranslateParams = Record<string, unknown>;

type TranslateFn = (key: string, params?: TranslateParams) => string;

let translateFn: TranslateFn | null = null;

/** Flatten the fallback table once so lookups outside Angular stay cheap. */
const FALLBACK_TABLE = flatten(TRANSLATIONS[FALLBACK_LANG]);

/**
 * Bind the runtime translator so plain helper functions can translate strings
 * without an injection context. Called once during application start-up.
 */
export function bindTranslate(fn: TranslateFn): void {
  translateFn = fn;
}

/**
 * Translate a key outside of an injection context (formatters, aggregators).
 * Before the translator is bound — unit tests, for instance — the English
 * table answers, so the helpers keep producing readable text.
 */
export function t(key: string, params?: TranslateParams): string {
  if (translateFn) {
    return translateFn(key, params);
  }
  const fallback = FALLBACK_TABLE[key];
  return fallback === undefined ? key : interpolate(fallback, params);
}

/** Replace `{{name}}` placeholders with the supplied parameters. */
function interpolate(template: string, params?: TranslateParams): string {
  if (!params) {
    return template;
  }
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

/** Turn nested translation objects into dotted keys. */
function flatten(table: Record<string, unknown>, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [name, value] of Object.entries(table)) {
    const key = prefix ? `${prefix}.${name}` : name;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flatten(value as Record<string, unknown>, key));
    } else {
      result[key] = String(value);
    }
  }
  return result;
}
