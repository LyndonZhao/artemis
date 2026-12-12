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

/**
 * Renders the readiness probe badges and explanations in the console's active
 * language.
 *
 * The backend reports every probe outcome in English and ships a translation
 * key next to it, so the console translates the key instead of matching the
 * English text. A probe without a key — an older backend, or one that has not
 * been given a key yet — falls back to the English text it carries.
 */

import { ProbeResult } from '../core/models/system.model';
import { t } from '../i18n/translate';

/** Translation keys the console branches on, instead of on English text. */
export const PROBE_KEY = {
  deviceBooting: 'diagnostics.probe.deviceBooting',
  deviceLocked: 'diagnostics.probe.deviceLocked',
  deviceUnauthorized: 'diagnostics.probe.deviceUnauthorized',
  lockStateUnknown: 'diagnostics.probe.lockStateUnknown'
} as const;

/** The badge text of a probe, in the console's active language. */
export function probeSummary(probe: ProbeResult | null | undefined): string {
  if (!probe) {
    return '';
  }
  if (probe.summary_key) {
    return t(probe.summary_key, probe.summary_params);
  }
  return probe.summary ?? '';
}

/** The explanation of a probe, in the console's active language. */
export function probeDescription(probe: ProbeResult | null | undefined): string {
  if (!probe) {
    return '';
  }
  if (probe.description_key) {
    return t(probe.description_key, probe.description_params);
  }
  return probe.description ?? '';
}
