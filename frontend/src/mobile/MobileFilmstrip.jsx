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
import { Thumbnail } from '../gallery/Journal';

// Keep the full scroll range without mounting one button per search result.
const step = 62;
const buffer = 6;

export function MobileFilmstrip({ images, currentIndex, onSelect }) {
	const { t } = useTranslation();
	const rail = useRef(null);
	const [range, setRange] = useState({ start: Math.max(0, currentIndex - buffer), end: currentIndex + buffer + 1 });

	function updateRange(node) {
		const start = Math.max(0, Math.floor(node.scrollLeft / step) - buffer);
		const end = Math.ceil((node.scrollLeft + node.clientWidth) / step) + buffer;
		setRange(prev => prev.start === start && prev.end === end ? prev : { start, end });
	}

	useLayoutEffect(() => {
		const node = rail.current;
		function center() {
			node.scrollLeft = (currentIndex + 0.5) * step - node.clientWidth / 2;
			updateRange(node);
		}
		center();
		// The initial observer notification must not undo an immediate swipe.
		let width = node.clientWidth;
		const resize = new ResizeObserver(() => {
			if (width === node.clientWidth) return;
			width = node.clientWidth;
			center();
		});
		resize.observe(node);
		return () => resize.disconnect();
	}, [currentIndex, images.length]);

	return (
		<div className="phone-filmstrip" id="phone-filmstrip" ref={rail}
			role="group" aria-label={t('mobile.filmstrip')} onScroll={event => updateRange(event.currentTarget)}>
			<div style={{ width: images.length * step }}>
				{images.slice(range.start, range.end).map((image, offset) => {
					const index = range.start + offset;
					const video = image.mediaType === 'VIDEO';
					return (
						<button key={image.id} type="button" style={{ left: index * step + 3 }}
							aria-current={index === currentIndex}
							aria-label={`${index + 1} · ${video ? t('search.mediaTypeVideo') + ' · ' : ''}${image.description || image.name}`}
							onClick={() => onSelect(image.id)}>
							<Thumbnail src={image.thumbnailUrl || image.gridUrl} fallback={image.gridUrl} />
							{video && <span className="filmstrip-video-badge" aria-hidden="true" />}
						</button>
					);
				})}
			</div>
		</div>
	);
}
