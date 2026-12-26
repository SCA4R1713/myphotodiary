/*******************************************************************************
 * Copyright 2014-2026 Marc Lamberton
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ******************************************************************************/

const key = 'mpd-gallery-preview';

export function readPreview() {
	try {
		return sessionStorage.getItem(key) === 'on';
	} catch {
		return false;
	}
}

export function rememberPreview(enabled) {
	try {
		if (enabled) sessionStorage.setItem(key, 'on');
		else sessionStorage.removeItem(key);
	} catch {
		// In restricted browsers React state still works during this visit.
	}
}

const darkKey = 'mpd-gallery-dark';
const hiddenStripKey = 'mpd-gallery-strip-hidden';

export function readDisplay() {
	try {
		return {
			dark: sessionStorage.getItem(darkKey) === 'on',
			stripVisible: sessionStorage.getItem(hiddenStripKey) !== 'on',
		};
	} catch {
		return { dark: false, stripVisible: true };
	}
}

export function rememberDisplay(dark, stripVisible) {
	try {
		if (dark) sessionStorage.setItem(darkKey, 'on');
		else sessionStorage.removeItem(darkKey);
		if (!stripVisible) sessionStorage.setItem(hiddenStripKey, 'on');
		else sessionStorage.removeItem(hiddenStripKey);
	} catch {
		// The controls still work in memory if storage is disabled.
	}
}
