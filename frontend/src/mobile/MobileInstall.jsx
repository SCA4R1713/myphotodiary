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

let pending;
if (typeof window !== 'undefined') {
	window.addEventListener('beforeinstallprompt', event => {
		if (document.querySelector('.mobile-v3')) event.preventDefault();
		pending = event;
	});
	window.addEventListener('appinstalled', () => { pending = null; });
}

export function MobileInstall({ onClose }) {
	const { t } = useTranslation();
	const dialog = useRef(null);
	const [prompt, setPrompt] = useState(pending);
	useLayoutEffect(() => {
		const node = dialog.current;
		node.showModal();
		const available = event => setPrompt(event);
		window.addEventListener('beforeinstallprompt', available);
		return () => { window.removeEventListener('beforeinstallprompt', available); node.close(); };
	}, []);
	async function install() {
		pending = null;
		setPrompt(null);
		try {
			const choice = await prompt.prompt();
			if (choice?.outcome === 'accepted') onClose();
		} catch {
			// A browser may have consumed this prompt already. Keep the manual steps.
		}
	}
	const installed = navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
	return (
		<dialog ref={dialog} className="phone-transfer phone-install" aria-label={t('mobile.install')} onCancel={onClose}>
			<header><strong>{t('mobile.install')}</strong>
				<button type="button" aria-label={t('common.close')} onClick={onClose}>×</button>
			</header>
			{installed ? <p>{t('mobile.installed')}</p> : <>
				{!window.isSecureContext && <p className="phone-notice">{t('mobile.https')}</p>}
				<strong>iPhone · Safari</strong><p>{t('mobile.appleHelp')}</p>
				<strong>Android · Chrome</strong><p>{t('mobile.androidHelp')}</p>
				{prompt && <button type="button" onClick={install}><JournalIcon name="upload" />{t('mobile.install')}</button>}
			</>}
		</dialog>
	);
}
