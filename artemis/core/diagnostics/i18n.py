# Copyright 2026 Google LLC
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

"""Translation keys for readiness probe results.

The readiness engine reports every probe outcome in English, so logs and API
consumers stay readable. Frontends that speak another language render the
``summary`` / ``description`` fields through the keys recorded here instead of
pattern-matching the English text.

Static badge summaries are resolved from :data:`SUMMARY_KEYS` automatically when
a probe result is built. Summaries that interpolate a value — ``Python 3.12
Ready``, for instance — cannot be recognised from their text, so the probe that
produces them passes the key and its parameters explicitly.
"""

from typing import Final

PROBE_KEY_PREFIX: Final = "diagnostics.probe"
DESCRIPTION_KEY_PREFIX: Final = "diagnostics.description"


def probe_key(name: str) -> str:
    """Return the console translation key for a probe badge summary."""
    return f"{PROBE_KEY_PREFIX}.{name}"


def description_key(name: str) -> str:
    """Return the console translation key for a probe description."""
    return f"{DESCRIPTION_KEY_PREFIX}.{name}"


# Keys for summaries whose text embeds a value.
PYTHON_READY_KEY: Final = probe_key("pythonReady")
PYTHON_UNSUPPORTED_KEY: Final = probe_key("pythonUnsupported")
TOOLCHAIN_MISSING_KEY: Final = probe_key("toolchainMissing")
CREDENTIAL_ACTIVE_KEY: Final = probe_key("credentialActive")

# Badge summaries that carry no interpolated value, mapped from the exact text
# a probe reports to the key the console translates it with.
SUMMARY_KEYS: Final[dict[str, str]] = {
    "ADB Not Found": probe_key("adbNotFound"),
    "ADB Key Corrupted": probe_key("adbKeyCorrupted"),
    "Active & Configured": probe_key("activeAndConfigured"),
    "Connected": probe_key("connected"),
    "Config Error": probe_key("configError"),
    "Config Valid": probe_key("configValid"),
    "Device Booting": probe_key("deviceBooting"),
    "Device Locked": probe_key("deviceLocked"),
    "Device Unauthorized": probe_key("deviceUnauthorized"),
    "Host Misconfigured": probe_key("hostMisconfigured"),
    "Host Ready": probe_key("hostReady"),
    "Host Warning": probe_key("hostWarning"),
    "Key Missing": probe_key("keyMissing"),
    "Lock State Unknown": probe_key("lockStateUnknown"),
    "No Device Found": probe_key("noDeviceFound"),
    "Not Configured (Optional)": probe_key("notConfiguredOptional"),
    "Probe crashed": probe_key("crashed"),
    "Probe timed out": probe_key("timedOut"),
    "Ready (FFmpeg + scrcpy)": probe_key("toolchainReady"),
}

# Description keys. Each probe passes the key that matches the branch it took
# together with the values that branch interpolates.
DESCRIPTION_ADB_NOT_FOUND: Final = description_key("adbNotFound")
DESCRIPTION_ADB_LOCK_PROBE_TIMEOUT: Final = description_key("adbLockProbeTimeout")
DESCRIPTION_NO_AUTHORIZED_DEVICE: Final = description_key("noAuthorizedDevice")
DESCRIPTION_ADB_READY_NO_DEVICE: Final = description_key("adbReadyNoDevice")
DESCRIPTION_ADB_READY_NO_DEVICE_CORRUPTED: Final = description_key("adbReadyNoDeviceCorrupted")
DESCRIPTION_ADB_READY_NO_DEVICE_AVDS: Final = description_key("adbReadyNoDeviceAvds")
DESCRIPTION_ADB_READY_NO_DEVICE_CORRUPTED_AVDS: Final = description_key(
    "adbReadyNoDeviceCorruptedAvds"
)
DESCRIPTION_CONNECTED_READY: Final = description_key("connectedReady")
DESCRIPTION_CONNECTED_PERCEPTION: Final = description_key("connectedPerception")
DESCRIPTION_DEVICE_LOCKED: Final = description_key("deviceLocked")
DESCRIPTION_LOCK_STATE_UNKNOWN: Final = description_key("lockStateUnknown")
DESCRIPTION_CONNECTED_BUT_LOCKED: Final = description_key("connectedButLocked")
DESCRIPTION_CONNECTED_LOCK_UNVERIFIED: Final = description_key("connectedLockUnverified")
DESCRIPTION_ADB_KEY_CORRUPTED: Final = description_key("adbKeyCorrupted")
DESCRIPTION_DEVICE_UNAUTHORIZED: Final = description_key("deviceUnauthorized")
DESCRIPTION_DEVICE_BOOTING: Final = description_key("deviceBooting")
DESCRIPTION_PYTHON_READY: Final = description_key("pythonReady")
DESCRIPTION_PYTHON_UNSUPPORTED: Final = description_key("pythonUnsupported")
DESCRIPTION_CONFIG_VALID: Final = description_key("configValid")
DESCRIPTION_CONFIG_ERROR: Final = description_key("configError")
DESCRIPTION_TOOLCHAIN_READY: Final = description_key("toolchainReady")
DESCRIPTION_TOOLCHAIN_MISSING: Final = description_key("toolchainMissing")
DESCRIPTION_GEMINI_CREDENTIAL_ACTIVE: Final = description_key("geminiCredentialActive")
DESCRIPTION_LLM_CREDENTIAL_ACTIVE: Final = description_key("llmCredentialActive")
DESCRIPTION_NO_LLM_CREDENTIAL: Final = description_key("noLlmCredential")
DESCRIPTION_OCR_CREDENTIAL_ACTIVE: Final = description_key("ocrCredentialActive")
DESCRIPTION_OCR_NOT_SET: Final = description_key("ocrNotSet")
DESCRIPTION_PROBE_TIMED_OUT: Final = description_key("probeTimedOut")
DESCRIPTION_PROBE_CRASHED: Final = description_key("probeCrashed")
