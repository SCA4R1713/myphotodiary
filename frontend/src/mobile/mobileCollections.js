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

import { apiFetch } from '../api/client';

export function localDate(date = new Date()) {
	return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

export function readFavorites(user) {
	if (!user) return new Set();
	try {
		const ids = JSON.parse(localStorage.getItem('mpd-hearts:' + user) || '[]');
		return new Set(ids.filter(id => Number.isSafeInteger(id) && id > 0));
	} catch {
		return new Set();
	}
}

export function saveFavorites(user, ids) {
	if (!user) return false;
	try {
		localStorage.setItem('mpd-hearts:' + user, JSON.stringify([...ids]));
		return true;
	} catch {
		return false;
	}
}

export function mobilePhoto(item) {
	const base = '/api/images/' + item.id;
	return { ...item, thumbnailUrl: base + '/thumbnail', gridUrl: base + (item.mediaType === 'VIDEO' ? '/thumbnail' : '/grid'), webUrl: base + '/web' };
}

export async function collectionPhotos(type, favorites, date) {
	if (type === 'memories') {
		return (await apiFetch('/api/mobile/memories?date=' + date)).map(mobilePhoto);
	}
	const ids = [...favorites].reverse();
	const photos = [];
	for (let i = 0; i < ids.length; i += 200) {
		const batch = await apiFetch('/api/mobile/selection?ids=' + ids.slice(i, i + 200).join(','));
		photos.push(...batch.map(mobilePhoto));
	}
	return photos;
}
