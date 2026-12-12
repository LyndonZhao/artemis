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

import { ApplicationConfig, inject, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { TranslocoService, provideTransloco } from '@jsverse/transloco';

import { routes } from './app.routes';
import { I18nService } from './i18n/i18n.service';
import { bindTranslate } from './i18n/translate';
import {
  AVAILABLE_LANGS,
  DEFAULT_LANG,
  FALLBACK_LANG,
  StaticTranslocoLoader
} from './i18n/translations';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withXhr()),
    provideTransloco({
      config: {
        availableLangs: AVAILABLE_LANGS,
        defaultLang: DEFAULT_LANG,
        fallbackLang: FALLBACK_LANG,
        reRenderOnLangChange: true,
        missingHandler: {
          logMissingKey: true,
          useFallbackTranslation: true
        }
      },
      loader: StaticTranslocoLoader
    }),
    provideAppInitializer(() => {
      const i18n = inject(I18nService);
      const transloco = inject(TranslocoService);
      bindTranslate((key, params) => transloco.translate(key, params ?? {}));
      i18n.activate();
    })
  ]
};
