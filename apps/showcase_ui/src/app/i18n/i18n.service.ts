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

import { Injectable, inject, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

import { TranslateParams } from './translate';
import { DEFAULT_LANG, Lang, persistLang, readStoredLang } from './translations';

/**
 * Application-wide language state. Owns the single place where the active
 * language changes, so templates, components and plain helper functions all
 * observe the same value.
 */
@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly transloco = inject(TranslocoService);

  /** The language currently shown in the console. */
  readonly lang = signal<Lang>(DEFAULT_LANG);

  constructor() {
    this.lang.set(readStoredLang());
  }

  /** Translate a key from TypeScript code. */
  t(key: string, params?: TranslateParams): string {
    return this.transloco.translate(key, params ?? {});
  }

  /**
   * Load the requested language and make it active. The bundled loader emits
   * synchronously, so the console never renders untranslated keys.
   */
  activate(lang: Lang = this.lang()): void {
    this.transloco.load(lang).subscribe(() => {
      this.transloco.setActiveLang(lang);
      this.lang.set(lang);
      // Keep the document language in step so assistive technology and the
      // browser's CJK font fallback follow the console's active language.
      document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    });
  }

  /** Switch the console to another language and remember the choice. */
  setLang(lang: Lang): void {
    this.activate(lang);
    persistLang(lang);
  }
}
