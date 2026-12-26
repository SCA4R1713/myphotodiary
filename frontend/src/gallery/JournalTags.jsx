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

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

function normalize(text) {
	return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function matchingTags(attributes, query) {
	const needle = normalize(query.trim());
	return attributes.filter(({ name }) => normalize(name).includes(needle));
}

// The filter only changes visibility. Always submit the complete selection.
// The existing PATCH endpoints add ancestors; search must never add them.
export function JournalTags({ title, attributes, selected, onChange, filter, onFilter }) {
	const { t } = useTranslation();
	const [localFilter, setLocalFilter] = useState('');
	const [pending, setPending] = useState(false);
	const query = filter ?? localFilter;
	const visible = matchingTags(attributes, query);
	const checked = new Set(selected);

	async function toggle(name) {
		const next = checked.has(name) ? selected.filter((item) => item !== name) : [...selected, name];
		// Avoid overwriting a previous change while the server is adding parents.
		setPending(true);
		try {
			await onChange(next);
		} finally {
			setPending(false);
		}
	}

	return (
		<fieldset className="journal-tag-picker">
			<legend>{title} {selected.length > 0 && <span>({selected.length})</span>}</legend>
			<input type="search" value={query} aria-label={t('journal.filterTags')} placeholder={t('journal.filterTags')}
				onChange={(event) => (onFilter ?? setLocalFilter)(event.target.value)} />
			<div className="journal-tag-options" aria-busy={pending}>
				{visible.map(({ name, id }) => (
					<label key={id}>
						<input type="checkbox" checked={checked.has(name)} disabled={pending} onChange={() => toggle(name)} />
						{name}
					</label>
				))}
				{!visible.length && <span role="status">{t('journal.noTags')}</span>}
			</div>
		</fieldset>
	);
}
