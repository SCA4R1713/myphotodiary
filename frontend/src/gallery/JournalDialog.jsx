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

import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { JournalIcon } from './JournalNav';
import './journalForms.css';

export function JournalDialog({ title, preview, side, onClose, children, error, icon }) {
	const { t } = useTranslation();
	const ref = useRef(null);
	const startedOnBackdrop = useRef(false);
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
			onPointerDownCapture={(event) => {
				startedOnBackdrop.current = event.isPrimary && event.button === 0 && event.target === ref.current;
			}}
			onPointerCancel={() => { startedOnBackdrop.current = false; }}
			onClick={(event) => {
				// A selection ending outside the panel also targets the dialog.
				const dismissBackdrop = startedOnBackdrop.current && event.target === ref.current;
				startedOnBackdrop.current = false;
				if (dismissBackdrop) dismiss();
			}}>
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
					{preview && <img className="journal-preview" src={preview.gridUrl || preview.thumbnailUrl} alt={preview.name} />}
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
