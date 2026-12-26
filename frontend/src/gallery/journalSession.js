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
