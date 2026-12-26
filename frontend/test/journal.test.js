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

// From frontend/: node --test test/journal.test.js
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
after(() => vite.close());
const { default: i18n } = await vite.ssrLoadModule('/src/i18n.js');
await i18n.changeLanguage('en');
const { JournalGrid, JournalDetails } = await vite.ssrLoadModule('/src/gallery/Journal.jsx');
const directory = { path: '2026/07/Sea', description: 'Our weekend', attributeNames: ['Trip'] };
const image = {
	id: 42, name: 'wave.jpg', description: 'Waves', rating: 3, attributeNames: ['Surf'],
	latitude: 0, longitude: 1, captureDate: '2026-07-14T16:30:00',
	thumbnailUrl: '/thumb', originalUrl: '/original',
};

test('sequence metadata stays separate from the current picture', () => {
	const details = renderToStaticMarkup(createElement(JournalDetails, { directory, image }));
	assert.match(details, /Our weekend.*Trip.*<\/section>.*wave.jpg.*★★★★.*GPS 0°, 1°.*Waves.*Surf/);
	const alone = renderToStaticMarkup(createElement(JournalDetails, { directory }));
	assert.match(alone, /Our weekend/);
	assert.doesNotMatch(alone, /wave.jpg|Surf|GPS/);
});

test('missing metadata and unstarred photos are valid', () => {
	const html = renderToStaticMarkup(createElement(JournalDetails, {
		directory: { path: '' }, image: { name: 'empty.jpg', rating: -1 },
	}));
	assert.match(html, /empty.jpg/);
	assert.doesNotMatch(html, /★|GPS|Invalid Date|<time/);
});

test('grid requests thumbnails only and distinguishes videos', () => {
	const html = renderToStaticMarkup(createElement(JournalGrid, {
		images: [image, { ...image, id: 43, mediaType: 'VIDEO', description: '', name: 'clip.mp4' }],
		currentId: 42,
	}));
	assert.match(html, /aria-current="true".*\/thumb.*Waves/);
	assert.match(html, /▶ clip.mp4/);
	assert.doesNotMatch(html, /original/);
});

test('preview labels are available in all supported languages', () => {
	for (const language of ['fr', 'es', 'de']) {
		const labels = (lng) => Object.keys(i18n.getResourceBundle(lng, 'translation').journal).sort();
		assert.deepEqual(labels(language), labels('en'));
	}
});

test('only calendar month segments are localized', async () => {
	const { folderLabel } = await import('../src/gallery/journalPath.js');
	assert.equal(folderLabel('2026/07', 'fr'), 'juillet');
	assert.equal(folderLabel('2026/07', 'de'), 'Juli');
	assert.equal(folderLabel('2026/07/01', 'en'), '01');
	assert.equal(folderLabel('Family/11', 'en'), '11');
	assert.equal(folderLabel('2026/13', 'en'), '13');
});

test('the breadcrumb offers only ancestors as navigation targets', async () => {
	const { JournalToolbar } = await vite.ssrLoadModule('/src/gallery/Journal.jsx');
	const html = renderToStaticMarkup(createElement(JournalToolbar, { path: '2026/07/Sea' }));
	assert.match(html, /Root<\/button>.*2026<\/button>.*July<\/button>.*aria-current="page">Sea/);
});

test('the preview is opt-in and can be cleared on logout', async (t) => {
	const { readDisplay, rememberDisplay, readPreview, rememberPreview } = await import('../src/gallery/journalSession.js');
	const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
	t.after(() => {
		if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
		else delete globalThis.sessionStorage;
	});
	const values = new Map();
	Object.defineProperty(globalThis, 'sessionStorage', {
		configurable: true,
		value: {
			getItem: (key) => values.get(key),
			setItem: (key, value) => values.set(key, value),
			removeItem: (key) => values.delete(key),
		},
	});
	assert.equal(readPreview(), false);
	assert.deepEqual(readDisplay(), { dark: false, stripVisible: true });
	rememberDisplay(true, false);
	assert.deepEqual(readDisplay(), { dark: true, stripVisible: false });
	rememberDisplay(false, true);
	rememberPreview(true);
	assert.equal(readPreview(), true);
	rememberPreview(false);
	assert.equal(values.size, 0);
	Object.defineProperty(globalThis, 'sessionStorage', { get() { throw new Error('Storage disabled'); } });
	assert.doesNotThrow(() => rememberPreview(true));
	assert.doesNotThrow(() => rememberDisplay(true, false));
	assert.deepEqual(readDisplay(), { dark: false, stripVisible: true });
	assert.equal(readPreview(), false);
});

test('the preview sidebar exposes administration and location only when available', async () => {
	const { JournalNav } = await vite.ssrLoadModule('/src/gallery/JournalNav.jsx');
	const basic = renderToStaticMarkup(createElement(JournalNav));
	const full = renderToStaticMarkup(createElement(JournalNav, { onAdmin() {}, onLocate() {} }));
	for (const key of ['nav.admin', 'gallery.sequenceGeolocation']) {
		assert.ok(!basic.includes(i18n.t(key)));
		assert.ok(full.includes(i18n.t(key)));
	}
	assert.ok(basic.includes(i18n.t('nav.search')));
});

test('the filmstrip toggle belongs to the viewer and reflects its open state', async () => {
	const { JournalToolbar } = await vite.ssrLoadModule('/src/gallery/Journal.jsx');
	const toolbar = (grid, stripVisible) => renderToStaticMarkup(createElement(JournalToolbar, {
		path: '2026/07/Sea', grid, stripVisible, hasImages: true,
	}));
	assert.doesNotMatch(toolbar(true, true), /aria-expanded/);
	assert.match(toolbar(false, true), /aria-expanded="true"/);
	assert.match(toolbar(false, false), /aria-expanded="false"/);
});

test('the grid keeps the sequence description and tags separate from picture captions', () => {
	const html = renderToStaticMarkup(createElement(JournalGrid, { directory, images: [image] }));
	assert.match(html, /<h1>Sea<\/h1>.*Our weekend.*Trip.*1 item.*<\/section>.*Waves/);
	assert.ok(html.includes(i18n.t('journal.editSequence')));
});

test('folder tiles preserve event names and omit zero counts for intermediate folders', async () => {
	const { JournalFolders } = await vite.ssrLoadModule('/src/gallery/Journal.jsx');
	const nodes = [
		{ path: '2026/07', imageCount: 0 },
		{ path: '2026/08', imageCount: 12 },
	];
	const html = renderToStaticMarkup(createElement(JournalFolders, { path: '2026', list: { nodes } }));
	assert.match(html, /July.*August.*12 items/);
	assert.doesNotMatch(html, /0 items/);
	const month = renderToStaticMarkup(createElement(JournalFolders, {
		path: '2026/07', list: { nodes: [{ path: '2026/07/01', imageCount: 1 }] },
	}));
	assert.match(month, /<strong>01<\/strong>.*1 item/);
});

test('the folder browser distinguishes loading, empty and failed lists', async () => {
	const { JournalFolders } = await vite.ssrLoadModule('/src/gallery/Journal.jsx');
	const render = (list) => renderToStaticMarkup(createElement(JournalFolders, { path: '2026', list }));
	assert.ok(render(null).includes(i18n.t('common.loading')));
	assert.ok(render({ nodes: [] }).includes(i18n.t('directoryTree.noDirectories')));
	assert.ok(render({ error: true }).includes(i18n.t('journal.loadError')));
});

test('tag filtering matches accents without changing the saved names or hidden selections', async () => {
	const { matchingTags, JournalTags } = await vite.ssrLoadModule('/src/gallery/JournalTags.jsx');
	const attributes = [{ id: 1, name: 'Été' }, { id: 2, name: 'Plage' }];
	assert.deepEqual(matchingTags(attributes, ' ETE '), [attributes[0]]);
	const html = renderToStaticMarkup(createElement(JournalTags, {
		title: 'Tags', attributes, selected: ['Été', 'Plage'], filter: 'ete',
	}));
	assert.match(html, /\(2\).*type="checkbox" checked="".*Été/);
	assert.doesNotMatch(html, /Plage/);
});

test('both import destinations stay visible and the manual mode hides the name field', async () => {
	const { ImportDestination } = await vite.ssrLoadModule('/src/gallery/JournalDialog.jsx');
	const render = (automatic) => renderToStaticMarkup(createElement(ImportDestination, {
		automatic, name: 'Trip', path: '2026/07/Sea',
	}));
	assert.match(render(true), /type="radio".*checked="".*sequence-name-input.*Trip.*2026\/07\/Sea/);
	assert.match(render(false), /type="radio".*type="radio".*checked="".*2026\/07\/Sea/);
	assert.doesNotMatch(render(false), /sequence-name-input/);
});

test('only preview dialogs get a photo preview and the new close button', async () => {
	const { Popup } = await vite.ssrLoadModule('/src/gallery/Popup.jsx');
	const render = (journalTitle) => renderToStaticMarkup(createElement(Popup, {
		open: true, journalTitle, preview: image, side: true,
	}, 'Form content'));
	assert.match(render('Edit'), /<dialog.*journal-side.*<button.*journal-preview.*Form content/);
	assert.match(render(null), /gallery-popup-backdrop.*legacy\/close-icon.png.*Form content/);
	assert.doesNotMatch(render(null), /<dialog/);
});

test('search grid can display pagination without an event heading', () => {
	const html = renderToStaticMarkup(createElement(JournalGrid, { images: [image] },
		createElement('button', null, 'More results')));
	assert.match(html, /Waves.*More results/);
	assert.doesNotMatch(html, /journal-intro/);
});

test('mixed months show events and both direct pictures in the same grid view', () => {
	const html = renderToStaticMarkup(createElement(JournalGrid, {
		directory: { ...directory, path: '2023/03' },
		folders: [{ path: '2023/03/Venise', imageCount: 9 }],
		images: [image, { ...image, id: 58, description: 'Lagoon' }],
	}));
	assert.match(html, /March.*Venise.*9 items.*2 items.*Waves.*Lagoon/);
});

test('the preview keeps a home button and stable navigation in every section', async () => {
	const { JournalHeader, JournalNav } = await vite.ssrLoadModule('/src/gallery/JournalNav.jsx');
	assert.match(renderToStaticMarkup(createElement(JournalHeader)), /<button[^>]*class="journal-brand"/);
	const screens = ['gallery', 'search', 'admin'];
	for (const active of screens) {
		const html = renderToStaticMarkup(createElement(JournalNav, { active, onAdmin() {} }));
		const buttons = html.match(/<button.*?<\/button>/g);
		assert.deepEqual(buttons.map(b => b.includes('aria-current="page"')), screens.map(id => id === active));
	}
});

test('covers use the highest rated photo, preserving album order for ties', async () => {
	const { bestPhoto } = await vite.ssrLoadModule('/src/gallery/folderCover.js');
	const photos = [
		{ rating: 3, mediaType: 'VIDEO', thumbnailUrl: '/video' },
		{ rating: 3, thumbnailUrl: null },
		{ rating: -1, thumbnailUrl: '/first' },
		{ rating: 2, thumbnailUrl: '/winner' },
		{ rating: 2, thumbnailUrl: '/second' },
	];
	assert.equal(bestPhoto(photos).thumbnailUrl, '/winner');
	assert.equal(bestPhoto(photos.slice(0, 3)).thumbnailUrl, '/first');
	assert.equal(bestPhoto(photos.slice(0, 2)), null);
});

test('year covers skip restricted albums, never index and stop at the first usable album', async () => {
	const { folderCover } = await vite.ssrLoadModule('/src/gallery/folderCover.js');
	const controller = new AbortController();
	const paths = [];
	const tree = {
		listChildren: async path => path === '2023' ? [{ path: '2023/03' }] :
			['A', 'B', 'C'].map(name => ({ path: '2023/03/' + name, indexed: true, imageCount: 2 })),
		byPath: async path => {
			paths.push(path);
			if (path.endsWith('/A')) throw new Error('Forbidden');
			return { id: 8 };
		},
	};
	const gallery = { listImages: async id => id === 8 ? [image] : [] };
	const load = () => folderCover({ path: '2023' }, controller.signal, tree, gallery);
	assert.equal(await load(), '/thumb');
	controller.abort();
	assert.equal(await load(), null);
	assert.deepEqual(paths, ['2023/03/A', '2023/03/B']);
});

test('empty cover searches have a fixed upper bound on directory scans', async () => {
	const { folderCover } = await vite.ssrLoadModule('/src/gallery/folderCover.js');
	let scans = 0;
	const tree = { listChildren: async () => {
		scans++;
		return Array.from({ length: 20 }, (_, i) => ({ path: String(i) }));
	} };
	assert.equal(await folderCover({ path: '2023' }, new AbortController().signal, tree), null);
	assert.ok(scans <= 8);
});
