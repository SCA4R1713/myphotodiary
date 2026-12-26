// SPDX-License-Identifier: Apache-2.0
import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { JournalIcon } from './JournalNav';
import './journalForms.css';

export function JournalDialog({ title, preview, side, onClose, children, error, icon }) {
	const { t } = useTranslation();
	const ref = useRef(null);
	useLayoutEffect(() => {
		const dialog = ref.current;
		dialog.showModal();
		return () => dialog.close();
	}, []);

	function dismiss() {
		// Comments save on blur, including when Escape closes the panel.
		if (ref.current.contains(document.activeElement)) document.activeElement.blur();
		onClose();
	}

	return (
		<dialog ref={ref} aria-label={title} className={side ? 'journal-dialog journal-side' : 'journal-dialog'}
			onCancel={(event) => { event.preventDefault(); dismiss(); }}
			onClick={(event) => { if (event.target === ref.current) dismiss(); }}>
			<div className="journal-dialog-content">
				<header>
					<JournalIcon name={icon || (side ? 'edit' : 'upload')} />
					<h2>{title}</h2>
					<button type="button" className="gallery-popup-close" aria-label={t('common.close')} onClick={dismiss}>
						<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
							<path d="M5 5l10 10M15 5 5 15" />
						</svg>
					</button>
				</header>
				<div className="gallery-popup-body">
					{preview && <img className="journal-preview" src={preview.thumbnailUrl} alt={preview.name} />}
					{error && <p className="form-error" role="alert">{error}</p>}
					{children}
				</div>
			</div>
		</dialog>
	);
}

export function ImportDestination({ automatic, onAutomatic, path, name, onName }) {
	const { t } = useTranslation();
	return (
		<fieldset className="journal-destination">
			<legend>{t('journal.destination')}</legend>
			<label>
				<input type="radio" name="destination" checked={automatic} onChange={() => onAutomatic(true)} />
				<span>{t('upload.sortAndCreateSequence')}</span>
			</label>
			{automatic && (
				<input type="text" className="sequence-name-input" aria-label={t('directoryDetail.sequenceName')}
					placeholder={t('upload.sequenceNamePlaceholder')} value={name} onChange={(e) => onName(e.target.value)} />
			)}
			<label>
				<input type="radio" name="destination" checked={!automatic} onChange={() => onAutomatic(false)} />
				<span>{t('journal.currentFolder')}<small>{path || t('directoryTree.root')}</small></span>
			</label>
		</fieldset>
	);
}
