// SPDX-License-Identifier: Apache-2.0
import { useTranslation } from 'react-i18next';
import { folderLabel } from './journalPath';
import { JournalIcon } from './JournalNav';
import './journal.css';

function Tags({ names }) {
	if (!names?.length) return null;
	return (
		<ul className="journal-tags">
			{names.map((name) => <li key={name}>{name}</li>)}
		</ul>
	);
}

function Rating({ image }) {
	const { t } = useTranslation();
	if (image.rating < 0 || image.rating == null) return null;
	return (
		<span className="journal-rating" role="img" aria-label={t('imageEdit.rateLevel', { level: image.rating + 1 })}>
			{'★'.repeat(image.rating + 1)}{'☆'.repeat(3 - image.rating)}
		</span>
	);
}

function DateTaken({ date }) {
	const { i18n } = useTranslation();
	if (!date) return null;
	const value = new Date(date);
	if (Number.isNaN(value.getTime())) return null;
	return <time dateTime={date}>{value.toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' })}</time>;
}

export function JournalDetails({ directory, image, onSequence, onImage }) {
	const { t } = useTranslation();
	return (
		<div className="journal-details">
			<section>
				<div className="journal-line">
					<strong>{directory.path || t('directoryTree.root')}</strong>
					<button type="button" onClick={onSequence}><JournalIcon name="edit" />{t('journal.editSequence')}</button>
				</div>
				{directory.description && <p>{directory.description}</p>}
				<Tags names={directory.attributeNames} />
			</section>
			{image && (
				<section>
					<div className="journal-line">
						<strong>{image.name}</strong>
						<Rating image={image} />
						<button type="button" onClick={onImage}><JournalIcon name="edit" />{t('journal.editDetails')}</button>
					</div>
					<div className="journal-facts">
						<DateTaken date={image.captureDate} />
						{image.latitude != null && image.longitude != null && <span>GPS {image.latitude}°, {image.longitude}°</span>}
					</div>
					{image.description && <p>{image.description}</p>}
					<Tags names={image.attributeNames} />
				</section>
			)}
		</div>
	);
}

export function JournalGrid({ images, currentId, onSelect, directory, onSequence }) {
	const { t, i18n } = useTranslation();
	// Thumbnails share the application's origin and session cookie. Native lazy
	// loading avoids starting a fetch for every item in a large sequence.
	return (
		<div className="journal-collection">
			{directory && (
				<section className="journal-intro">
					<div className="journal-line">
						<h1>{directory.path ? folderLabel(directory.path, i18n.language) : t('directoryTree.root')}</h1>
						<button type="button" onClick={onSequence}><JournalIcon name="edit" />{t('journal.editSequence')}</button>
					</div>
					{directory.description && <p>{directory.description}</p>}
					<Tags names={directory.attributeNames} />
					<h2>{t('journal.count', { count: images.length })}</h2>
				</section>
			)}
			<div className="journal-grid" role="group" aria-label={t('journal.grid')}>
				{images.map((image) => (
					<button key={image.id} type="button" aria-current={image.id === currentId} title={image.name} onClick={() => onSelect(image.id)}>
						<img src={image.thumbnailUrl} alt="" loading="lazy" decoding="async" />
						<strong>{image.mediaType === 'VIDEO' && '▶ '}{image.description || image.name}</strong>
						<span className="journal-facts"><DateTaken date={image.captureDate} /><Rating image={image} /></span>
					</button>
				))}
			</div>
		</div>
	);
}

export function JournalToolbar({ path, onNavigate, hasImages, grid, onToggle, stripVisible, onToggleStrip }) {
	const { t, i18n } = useTranslation();
	const parts = path ? path.split('/') : [];
	const paths = ['', ...parts.map((_, i) => parts.slice(0, i + 1).join('/'))];
	return (
		<div className="journal-toolbar">
			<nav aria-label={t('nav.gallery')}>
				{paths.map((value) => {
					const label = value ? folderLabel(value, i18n.language) : t('directoryTree.root');
					return value === path ? (
						<strong key={value} aria-current="page">{label}</strong>
					) : (
						<button key={value} type="button" onClick={() => onNavigate(value)}>{label}</button>
					);
				})}
			</nav>
			{hasImages && !grid && (
				<button type="button" aria-expanded={stripVisible} onClick={onToggleStrip} title={t(stripVisible ? 'journal.hideStrip' : 'journal.showStrip')}
					aria-label={t(stripVisible ? 'journal.hideStrip' : 'journal.showStrip')}>
					<JournalIcon name="strip" />
				</button>
			)}
			{hasImages && (
				<button type="button" onClick={onToggle}>
					<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
						{grid ? <path d="M1 2h14v12H1z M1 12l5-5 3 3 2-2 4 4" /> : <path d="M1 1h5v5H1z M10 1h5v5h-5z M1 10h5v5H1z M10 10h5v5h-5z" />}
					</svg>
					{t(grid ? 'journal.viewer' : 'journal.grid')}
				</button>
			)}
		</div>
	);
}
