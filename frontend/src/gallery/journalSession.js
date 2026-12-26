// SPDX-License-Identifier: Apache-2.0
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
