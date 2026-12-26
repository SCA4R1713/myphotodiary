// SPDX-License-Identifier: Apache-2.0

// Only the second component of a dated path represents a month. Keep
// numeric event names and non-calendar directories exactly as stored.
export function folderLabel(path, language) {
	const match = /^\d{4}\/(0[1-9]|1[0-2])$/.exec(path);
	if (!match) return path.split('/').pop();
	const date = new Date(2000, Number(match[1]) - 1, 1);
	return date.toLocaleDateString(language, { month: 'long' });
}
