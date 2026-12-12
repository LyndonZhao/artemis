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
 * Launcher options for `/api/run` (`verification_level`, `explorer_mode`).
 * Keep ids in sync with `VERIFICATION_LEVEL_PRESETS` in `artemis/config/agent.py`
 * and `EXPLORER_TIERS` in `artemis/agents/explorer/tiers.py`.
 */

import { t } from '../../i18n/translate';

export type VerificationLevelId = 'off' | 'final' | 'checkpoints' | 'strict';
export type ExplorerModeId = 'flash' | 'pro' | 'ultra';

/** One notch on a tuning slider. */
export interface TuningLevel<TId extends string = string> {
  /** Wire value sent to the backend. */
  id: TId;
  /** Short name shown next to the slider title and as the hover card heading. */
  label: string;
  /** One-sentence summary shown in the hover card. */
  tagline: string;
  /** Plain-language time cost, e.g. "no extra time". */
  latency: string;
  /** Checks or searches performed at this level. */
  runs: string[];
  /** Checks or searches omitted at this level. */
  skips?: string[];
  /** When to pick this level. */
  bestFor: string;
}

export const VERIFICATION_LEVELS: readonly TuningLevel<VerificationLevelId>[] = [
  {
    id: 'off',
    get label() { return t('tuning.verifyOffLabel'); },
    get tagline() { return t('tuning.verifyOffTagline'); },
    get latency() { return t('tuning.verifyOffLatency'); },
    get runs() {
      return [
        t('tuning.verifyOffRun1'),
        t('tuning.verifyOffRun2')
      ];
    },
    get skips() { return [t('tuning.verifyOffSkip1')]; },
    get bestFor() { return t('tuning.verifyOffBestFor'); }
  },
  {
    id: 'final',
    get label() { return t('tuning.verifyFinalLabel'); },
    get tagline() { return t('tuning.verifyFinalTagline'); },
    get latency() { return t('tuning.verifyFinalLatency'); },
    get runs() {
      return [
        t('tuning.verifyFinalRun1'),
        t('tuning.verifyFinalRun2')
      ];
    },
    get skips() { return [t('tuning.verifyFinalSkip1')]; },
    get bestFor() { return t('tuning.verifyFinalBestFor'); }
  },
  {
    id: 'checkpoints',
    get label() { return t('tuning.verifyCheckpointsLabel'); },
    get tagline() { return t('tuning.verifyCheckpointsTagline'); },
    get latency() { return t('tuning.verifyCheckpointsLatency'); },
    get runs() {
      return [
        t('tuning.verifyCheckpointsRun1'),
        t('tuning.verifyCheckpointsRun2'),
        t('tuning.verifyCheckpointsRun3'),
        t('tuning.verifyCheckpointsRun4')
      ];
    },
    get bestFor() { return t('tuning.verifyCheckpointsBestFor'); }
  },
  {
    id: 'strict',
    get label() { return t('tuning.verifyStrictLabel'); },
    get tagline() { return t('tuning.verifyStrictTagline'); },
    get latency() { return t('tuning.verifyStrictLatency'); },
    get runs() {
      return [
        t('tuning.verifyStrictRun1'),
        t('tuning.verifyStrictRun2')
      ];
    },
    get bestFor() { return t('tuning.verifyStrictBestFor'); }
  }
];

export const EXPLORER_MODES: readonly TuningLevel<ExplorerModeId>[] = [
  {
    id: 'flash',
    get label() { return t('tuning.explorerFlashLabel'); },
    get tagline() { return t('tuning.explorerFlashTagline'); },
    get latency() { return t('tuning.explorerFlashLatency'); },
    get runs() {
      return [
        t('tuning.explorerFlashRun1'),
        t('tuning.explorerFlashRun2')
      ];
    },
    get skips() { return [t('tuning.explorerFlashSkip1')]; },
    get bestFor() { return t('tuning.explorerFlashBestFor'); }
  },
  {
    id: 'pro',
    get label() { return t('tuning.explorerProLabel'); },
    get tagline() { return t('tuning.explorerProTagline'); },
    get latency() { return t('tuning.explorerProLatency'); },
    get runs() {
      return [
        t('tuning.explorerProRun1'),
        t('tuning.explorerProRun2')
      ];
    },
    get skips() { return [t('tuning.explorerProSkip1')]; },
    get bestFor() { return t('tuning.explorerProBestFor'); }
  },
  {
    id: 'ultra',
    get label() { return t('tuning.explorerUltraLabel'); },
    get tagline() { return t('tuning.explorerUltraTagline'); },
    get latency() { return t('tuning.explorerUltraLatency'); },
    get runs() {
      return [
        t('tuning.explorerUltraRun1'),
        t('tuning.explorerUltraRun2')
      ];
    },
    get bestFor() { return t('tuning.explorerUltraBestFor'); }
  }
];

/** Per-run tuning sent with `/api/run` for the Pro profile. */
export interface ProTuningOptions {
  verificationLevel?: VerificationLevelId | string;
  explorerMode?: ExplorerModeId | string;
}

/** Effective defaults reported by `GET /api/run/defaults`. */
export interface ProTuningDefaults {
  verification_level?: string | null;
  explorer_mode?: string | null;
}

export const DEFAULT_VERIFICATION_LEVEL: VerificationLevelId = 'final';
export const DEFAULT_EXPLORER_MODE: ExplorerModeId = 'flash';

/** Index of a level id within its ladder; falls back to the default when unknown. */
export function levelIndex<TId extends string>(
  ladder: readonly TuningLevel<TId>[],
  id: string | null | undefined,
  fallback: TId
): number {
  const wanted = String(id ?? '').trim().toLowerCase();
  const idx = ladder.findIndex((l) => l.id === wanted);
  if (idx >= 0) return idx;
  return Math.max(0, ladder.findIndex((l) => l.id === fallback));
}

/** Slider fill percentage for a notch index on a ladder of `count` notches. */
export function notchPercent(index: number, count: number): number {
  if (count <= 1) return 0;
  const clamped = Math.min(Math.max(index, 0), count - 1);
  return (clamped / (count - 1)) * 100;
}
