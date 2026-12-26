// SPDX-License-Identifier: Apache-2.0
import { useTranslation } from 'react-i18next';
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
					<button type="button" onClick={onSequence}>{t('journal.editSequence')}</button>
				</div>
				{directory.description && <p>{directory.description}</p>}
				<Tags names={directory.attributeNames} />
			</section>
			{image && (
				<section>
					<div className="journal-line">
						<strong>{image.name}</strong>
						<Rating image={image} />
						<button type="button" onClick={onImage}>{t('journal.editDetails')}</button>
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

export function JournalGrid({ images, currentId, onSelect }) {
	const { t } = useTranslation();
	// Thumbnails share the application's origin and session cookie. Native lazy
	// loading avoids starting a fetch for every item in a large sequence.
	return (
		<div className="journal-grid" role="group" aria-label={t('journal.grid')}>
			{images.map((image) => (
				<button key={image.id} type="button" aria-current={image.id === currentId} onClick={() => onSelect(image.id)}>
					<img src={image.thumbnailUrl} alt="" loading="lazy" decoding="async" />
					<strong>{image.mediaType === 'VIDEO' && '▶ '}{image.description || image.name}</strong>
					<span className="journal-facts"><DateTaken date={image.captureDate} /><Rating image={image} /></span>
				</button>
			))}
		</div>
	);
}
