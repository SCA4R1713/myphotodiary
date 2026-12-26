// SPDX-License-Identifier: Apache-2.0
import { directoryTreeApi } from '../api/navigation';
import { galleryApi } from '../api/gallery';

export function bestPhoto(images) {
	return images.reduce((best, image) => {
		if (!image.thumbnailUrl || image.mediaType === 'VIDEO') return best;
		return !best || (image.rating ?? -1) > (best.rating ?? -1) ? image : best;
	}, null);
}

// Only follow the same permission-checked paths as a manual visit. Never
// trigger indexing for a preview or keep results across signed-in sessions.
export async function folderCover(node, signal, tree = directoryTreeApi, gallery = galleryApi) {
	let remaining = 8;
	async function visit(item, depth) {
		if (signal.aborted || remaining <= 0) return null;
		if (depth === 0 && (!item.indexed || !item.imageCount)) return null;
		remaining--;
		try {
			if (item.indexed && item.imageCount > 0) {
				const directory = await tree.byPath(item.path, signal);
				const photo = bestPhoto(await gallery.listImages(directory.id, signal));
				if (photo) return photo.thumbnailUrl;
			}
			if (depth === 0) return null;
			const children = await tree.listChildren(item.path, signal);
			for (const child of children) {
				if (signal.aborted || remaining <= 0) break;
				const url = await visit(child, depth - 1);
				if (url) return url;
			}
		} catch {
			// A missing or restricted album must not block opening its siblings.
		}
		return null;
	}
	return visit(node, 2);
}

const queue = [];
let active = 0;
function drain() {
	while (queue.length && active < 3) {
		const { node, signal, show } = queue.shift();
		if (signal.aborted) continue;
		active++;
		folderCover(node, signal).then(url => {
			if (url && !signal.aborted) show(url);
		}).finally(() => {
			active--;
			drain();
		});
	}
}

export function requestCover(node, signal, show) {
	queue.push({ node, signal, show });
	drain();
}
