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

export function MobileComments({ image, directory, error, onClose, onSaveImage, onSaveSequence }) {
	const { t } = useTranslation();
	const dialog = useRef(null);
	const drag = useRef(null);
	const backdrop = useRef(false);
	const [photo, setPhoto] = useState(!!image);
	const target = photo ? image : directory;
	const [description, setDescription] = useState(target?.description ?? '');
	const [rating, setRating] = useState(image?.rating ?? -1);
	const [busy, setBusy] = useState(false);
	const dirty = description !== (target?.description ?? '') || (photo && rating !== (image?.rating ?? -1));

	useLayoutEffect(() => {
		const node = dialog.current;
		node.showModal();
		return () => node.close();
	}, []);

	function leave(next) {
		if (busy || next === photo || (dirty && !window.confirm(t('mobile.discardChanges')))) return;
		if (next === undefined) return onClose();
		setPhoto(next);
		setDescription((next ? image : directory)?.description ?? '');
		setRating(image?.rating ?? -1);
	}

	async function save() {
		if (busy || !dirty || !target) return;
		setBusy(true);
		try {
			if (photo) await onSaveImage({ description, rating });
			else await onSaveSequence({ description });
		} finally {
			setBusy(false);
		}
	}

	function finishDrag(event) {
		if (drag.current == null) return;
		const distance = event.clientY - drag.current;
		drag.current = null;
		dialog.current.style.transform = '';
		if (event.type === 'pointerup' && distance > 75) leave();
	}

	return (
		<dialog ref={dialog} className="phone-comments" aria-label={t('mobile.edit')}
			onCancel={event => { event.preventDefault(); leave(); }}
			onPointerDown={event => { backdrop.current = event.target === dialog.current; }}
			onClick={event => { if (backdrop.current && event.target === dialog.current) leave(); }}>
			<section>
				<div className="phone-grip" aria-hidden="true"
					onPointerDown={event => {
						event.currentTarget.setPointerCapture(event.pointerId);
						drag.current = event.clientY;
					}}
					onPointerMove={event => {
						if (drag.current != null) dialog.current.style.transform = `translateY(${Math.max(0, event.clientY - drag.current)}px)`;
					}}
					onPointerUp={finishDrag} onPointerCancel={finishDrag} />
				<header>
					<strong>{photo ? image.name : directory.path || t('journal.home')}</strong>
					<button type="button" disabled={busy} aria-label={t('common.close')} onClick={() => leave()}>✕</button>
				</header>
				<div className="phone-comment-target">
					<button type="button" aria-pressed={photo} disabled={!image || busy} onClick={() => leave(true)}>{t('mobile.photo')}</button>
					<button type="button" aria-pressed={!photo} disabled={!directory || busy} onClick={() => leave(false)}>{t('mobile.sequence')}</button>
				</div>
				<label>
					{t(photo ? 'mobile.pictureComment' : 'mobile.sequenceComment')}
					<textarea rows={3} disabled={busy} value={description} onChange={event => setDescription(event.target.value)}
						placeholder={t(photo ? 'postit.describePicture' : 'postit.describeSequence')} />
				</label>
				{photo && <div className="phone-stars" role="group" aria-label={t('mobile.rating')}>
					{[0, 1, 2, 3].map(level => (
						<button key={level} type="button" aria-pressed={level === rating} disabled={busy}
							aria-label={t('imageEdit.rateLevel', { level: level + 1 })} onClick={() => setRating(level)}>
							{rating >= level ? '★' : '☆'}
						</button>
					))}
					<button type="button" disabled={busy || rating < 0} onClick={() => setRating(-1)}>{t('mobile.noStar')}</button>
				</div>}
				{error && <p className="form-error" role="alert">{error}</p>}
				<button type="button" className="phone-save" onClick={save} disabled={!dirty || busy}>{t('mobile.save')}</button>
			</section>
		</dialog>
	);
}
