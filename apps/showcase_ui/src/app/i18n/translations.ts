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

import { Injectable } from '@angular/core';
import { TranslocoLoader } from '@jsverse/transloco';
import { Observable, of } from 'rxjs';

import enActions from './en/actions.json';
import enAgentStream from './en/agentStream.json';
import enChat from './en/chat.json';
import enCommon from './en/common.json';
import enDiagnostics from './en/diagnostics.json';
import enHome from './en/home.json';
import enImage from './en/image.json';
import enLegacy from './en/legacy.json';
import enNav from './en/nav.json';
import enRecording from './en/recording.json';
import enRunInfo from './en/runInfo.json';
import enStream from './en/stream.json';
import enTasks from './en/tasks.json';
import enTools from './en/tools.json';
import enTuning from './en/tuning.json';
import enVideo from './en/video.json';
import enWorkspace from './en/workspace.json';
import zhActions from './zh/actions.json';
import zhAgentStream from './zh/agentStream.json';
import zhChat from './zh/chat.json';
import zhCommon from './zh/common.json';
import zhDiagnostics from './zh/diagnostics.json';
import zhHome from './zh/home.json';
import zhImage from './zh/image.json';
import zhLegacy from './zh/legacy.json';
import zhNav from './zh/nav.json';
import zhRecording from './zh/recording.json';
import zhRunInfo from './zh/runInfo.json';
import zhStream from './zh/stream.json';
import zhTasks from './zh/tasks.json';
import zhTools from './zh/tools.json';
import zhTuning from './zh/tuning.json';
import zhVideo from './zh/video.json';
import zhWorkspace from './zh/workspace.json';

/** Languages the console ships translations for. */
export type Lang = 'zh' | 'en';

/** Chinese is the default; English backs any key missing from the Chinese table. */
export const DEFAULT_LANG: Lang = 'zh';
export const FALLBACK_LANG: Lang = 'en';
export const AVAILABLE_LANGS: Lang[] = [DEFAULT_LANG, FALLBACK_LANG];

/** localStorage key holding the user's persisted language choice. */
export const LANG_STORAGE_KEY = 'artemis.ui.lang';

/** Human-readable name of each language, shown in its own script. */
export const LANG_LABELS: Record<Lang, string> = {
  zh: '中文',
  en: 'English'
};

/**
 * Every namespace the console ships. The English table defines the contract —
 * the Chinese table is typed against it, so a missing or misspelled namespace
 * fails the build instead of silently leaving that namespace untranslated.
 */
const en = {
  actions: enActions,
  agentStream: enAgentStream,
  chat: enChat,
  common: enCommon,
  diagnostics: enDiagnostics,
  home: enHome,
  image: enImage,
  legacy: enLegacy,
  nav: enNav,
  recording: enRecording,
  runInfo: enRunInfo,
  stream: enStream,
  tasks: enTasks,
  tools: enTools,
  tuning: enTuning,
  video: enVideo,
  workspace: enWorkspace
};

const zh: Record<keyof typeof en, unknown> = {
  actions: zhActions,
  agentStream: zhAgentStream,
  chat: zhChat,
  common: zhCommon,
  diagnostics: zhDiagnostics,
  home: zhHome,
  image: zhImage,
  legacy: zhLegacy,
  nav: zhNav,
  recording: zhRecording,
  runInfo: zhRunInfo,
  stream: zhStream,
  tasks: zhTasks,
  tools: zhTools,
  tuning: zhTuning,
  video: zhVideo,
  workspace: zhWorkspace
};

/** The bundled translation tables, keyed by language. */
export const TRANSLATIONS: Record<Lang, Record<string, unknown>> = { zh, en };

/**
 * Serves the translation tables that ship inside the bundle instead of
 * fetching them over HTTP, so the console works from any mount point.
 */
@Injectable({ providedIn: 'root' })
export class StaticTranslocoLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Record<string, unknown>> {
    return of(TRANSLATIONS[lang as Lang] ?? TRANSLATIONS[FALLBACK_LANG]);
  }
}

/** Read the persisted language choice, falling back to the default. */
export function readStoredLang(): Lang {
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    return AVAILABLE_LANGS.includes(stored as Lang) ? (stored as Lang) : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

/** Persist the language choice so it survives a page reload. */
export function persistLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Private browsing modes reject writes; the choice simply is not persisted.
  }
}
