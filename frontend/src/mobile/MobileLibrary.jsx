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

import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { JournalIcon } from '../gallery/JournalNav';
import { FolderTiles, Thumbnail } from '../gallery/Journal';
import { folderLabel } from '../gallery/journalPath';
import { MobileIcon } from './MobileIcon';

export function MobileTabs({ active, onSelect }) {
	const { t } = useTranslation();
	return (
		<nav className="phone-tabs" aria-label={t('common.appName')}>
			{['gallery', 'search', 'world', 'upload'].map(tab => (
				<button type="button" key={tab} onClick={() => onSelect(tab)} aria-current={active === tab ? 'page' : undefined}>
					<JournalIcon name={tab} />
					{t(tab === 'upload' ? 'mobile.publish' : tab === 'search' ? 'mobile.searchTab' : 'nav.' + tab)}
				</button>
			))}
		</nav>
	);
}

// Limit the initial DOM even for a search spanning the entire collection.
// Keep the rendered range with the scroll position while the viewer is open.
const batchSize = 120;

export function MobileLibrary({ path, nodes, directory, images, currentId, search, loading, scroll,
	onBack, onFolder, onOpen, onRate, onShare, onMosaic, onEdit }) {
	const { t, i18n } = useTranslation();
	const main = useRef(null);
	const [limit, setLimit] = useState(() => scroll.current.limit || batchSize);
	function trackScroll({ currentTarget }) {
		const { scrollTop, scrollHeight, clientHeight } = currentTarget;
		const next = limit < images.length && scrollHeight - scrollTop < clientHeight * 2 ? limit + batchSize : limit;
		scroll.current = { top: scrollTop, limit: next };
		if (next !== limit) setLimit(next);
	}
	useLayoutEffect(() => {
		if (!loading && main.current) main.current.scrollTop = scroll.current.top;
	}, [loading, scroll]);
	const label = (value) => folderLabel(value, i18n.language);
	const title = search ? t('nav.search') : path ? label(path) : t('nav.gallery');
	const parent = path.split('/').slice(0, -1).join('/');
	if (loading) return <p className="phone-empty" role="status">{t('common.loading')}</p>;
	return (
		<main ref={main} className="phone-collection" onScroll={trackScroll}>
			{path && !search && <button type="button" className="phone-parent" onClick={onBack}>
				<JournalIcon name="back" />{parent ? label(parent) : t('journal.home')}
			</button>}
			<div className="phone-title">
				<h1>{title}</h1>
				{!search && directory && <button type="button" aria-label={t('journal.editSequence')} onClick={onEdit}><JournalIcon name="edit" /></button>}
				{(images.length > 0 || (!search && directory)) && <button type="button" aria-label={t('mobile.share')} onClick={onShare}><MobileIcon name="share" /></button>}
			</div>
			{!search && directory?.description && <p>{directory.description}</p>}
			{!search && nodes.length > 0 && <FolderTiles parent={path} nodes={nodes} onSelect={onFolder} />}
			{images.length > 0 ? (
				<>
					<div className="phone-photo-title">
						<h2>{t('journal.count', { count: images.length })}</h2>
						<button type="button" onClick={onMosaic}><JournalIcon name="strip" />{t('journal.grid')}</button>
					</div>
					<div className="phone-photos">
						{images.slice(0, limit).map(image => (
							<div key={image.id} className="phone-picture">
								<button type="button" className="phone-open" onClick={() => onOpen(image.id)}
									aria-label={image.description || image.name} aria-current={image.id === currentId}>
									<Thumbnail src={image.gridUrl || image.thumbnailUrl} fallback={image.thumbnailUrl} />
									{image.mediaType === 'VIDEO' && <span className="filmstrip-video-badge" />}
								</button>
								<button type="button" className="phone-rate" onClick={() => onRate(image.id)}
									aria-label={t('mobile.rateImage') + ' · ' + image.name}>
									<span>{image.rating >= 0 ? '★ ' + (image.rating + 1) : '☆'}</span>
								</button>
							</div>
						))}
					</div>
				</>
			) : (search || !nodes.length) && <p className="phone-empty">{t(search ? 'imageViewer.noMatches' : 'mobile.noPicturesYet')}</p>}
		</main>
	);
}
