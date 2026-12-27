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

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { apiFetch } from '../api/client';
import { JournalNav } from './JournalNav';
import { folderLabel } from './journalPath';
import { groupPoints, mapPoints, photoCount } from './mapClusters';
import './worldMap.css';

function fit(map, points, maxZoom = 13) {
	if (!points.length) return;
	map.fitBounds(points.map(p => [p.lat, p.lng]), { padding: [64, 55], maxZoom, animate: false });
}

function photoPin(group, title) {
	const { point, offset, count } = group;
	const card = document.createElement('span');
	const img = document.createElement('img');
	img.alt = '';
	img.src = '/api/images/' + point.ids[0] + '/thumbnail';
	img.onerror = () => { img.hidden = true; };
	const badge = document.createElement('b');
	badge.textContent = String(count);
	card.append(img, badge);
	const icon = L.divIcon({
		className: 'world-pin' + (point.approximate ? ' estimated' : ''),
		iconSize: [52, 52], iconAnchor: [26 - offset, 26], html: card,
	});
	return L.marker([point.lat, point.lng], { icon, title, riseOnHover: true });
}

function PhotoPanel({ group, onClose, onZoom, onOpen }) {
	const { t, i18n } = useTranslation();
	const [limit, setLimit] = useState(24);
	const entries = useMemo(() => group.points.flatMap(point =>
		point.ids.map(id => ({ id, path: point.path }))), [group]);
	return (
		<aside className="world-panel" aria-label={t('world.selection')}>
			<header>
				<div><strong>{t('world.photos', { count: group.count })}</strong>
					<small>{t(group.point.approximate ? 'world.approx' : 'world.gps')}</small></div>
				<button type="button" aria-label={t('common.close')} onClick={onClose}>×</button>
			</header>
			<button className="world-zoom" type="button" onClick={onZoom}>{t('world.zoom')}</button>
			<div className="world-pictures">
				{entries.slice(0, limit).map(({ id, path }) => (
					<button key={id} type="button" title={path || t('directoryTree.root')}
						onClick={() => onOpen({ directoryPath: path, imageId: id })}>
						<img src={`/api/images/${id}/grid`} alt={t('geolocation.open')} loading="lazy"
							onError={e => {
								const img = e.currentTarget;
								if (img.src.endsWith('/grid')) img.src = `/api/images/${id}/thumbnail`;
							}} />
						<span>{path ? folderLabel(path, i18n.language) : t('directoryTree.root')}</span>
					</button>
				))}
			</div>
			{limit < entries.length && <button type="button" onClick={() => setLimit(limit + 24)}>{t('journal.more')}</button>}
		</aside>
	);
}

export function WorldMap({ navigation, settings, onOpen, mobile = false }) {
	const { t, i18n } = useTranslation();
	const container = useRef(null);
	const map = useRef(null);
	const [filtersOpen, setFiltersOpen] = useState(false);
	const [points, setPoints] = useState(null);
	const [failed, setFailed] = useState(false);
	const [retry, setRetry] = useState(0);
	const [tileError, setTileError] = useState(false);
	const [year, setYear] = useState('');
	const [month, setMonth] = useState('');
	const [event, setEvent] = useState('');
	const [gps, setGps] = useState(true);
	const [approx, setApprox] = useState(true);
	const [selected, setSelected] = useState(null);
	useEffect(() => {
		if (!selected) return;
		function close(event) {
			if (event.key === 'Escape') setSelected(null);
		}
		window.addEventListener('keydown', close);
		return () => window.removeEventListener('keydown', close);
	}, [selected]);

	useEffect(() => {
		const controller = new AbortController();
		setFailed(false);
		apiFetch('/api/photo-map', { signal: controller.signal }).then(data => {
			if (!controller.signal.aborted) setPoints(mapPoints(data));
		}).catch(() => { if (!controller.signal.aborted) setFailed(true); });
		return () => controller.abort();
	}, [retry]);

	const { years, months, events, visible } = useMemo(() => {
		const all = points || [];
		const inYear = all.filter(p => !year || p.year === year);
		const inMonth = inYear.filter(p => !month || p.month === month);
		const options = (rows, key) => [...new Set(rows.map(p => p[key]).filter(Boolean))].sort();
		return {
			years: options(all, 'year').reverse(),
			months: options(inYear, 'month'),
			events: options(inMonth.filter(p => !p.year || p.path.split('/').length > (p.month ? 2 : 1)), 'path'),
			visible: inMonth.filter(p => (!event || p.path === event) && (p.approximate ? approx : gps)),
		};
	}, [points, year, month, event, gps, approx]);

	useEffect(() => {
		const view = L.map(container.current, { minZoom: 1, maxZoom: 19, worldCopyJump: true }).setView([25, 0], 2);
		map.current = view;
		const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
			attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
		}).addTo(view);
		tiles.on('tileerror', () => setTileError(true));
		const observer = new ResizeObserver(() => view.invalidateSize());
		observer.observe(container.current);
		return () => {
			observer.disconnect();
			view.remove();
			map.current = null;
		};
	}, []);

	useEffect(() => {
		setSelected(null);
		fit(map.current, visible);
	}, [visible]);

	useEffect(() => {
		const view = map.current;
		const markers = L.layerGroup().addTo(view);
		function redraw() {
			markers.clearLayers();
			const size = view.getSize();
			const groups = groupPoints(visible, p => view.latLngToContainerPoint([p.lat, p.lng]), size.x, size.y);
			for (const group of groups) {
				const label = t('world.photos', { count: group.count }) + ' · ' + t(group.point.approximate ? 'world.approx' : 'world.gps');
				const pin = photoPin(group, label).addTo(markers);
				pin.getElement().setAttribute('aria-label', label);
				pin.on('click', () => {
					setSelected(group);
				});
			}
		}
		redraw();
		view.on('moveend', redraw);
		return () => { view.off('moveend', redraw); markers.remove(); };
	}, [visible, t]);

	function zoom() {
		const view = map.current;
		const first = selected.point;
		const before = view.getZoom();
		fit(view, selected.points, 18);
		if (view.getZoom() <= before) view.setView([first.lat, first.lng], Math.min(before + 2, 19));
	}

	return (
		<div className="journal-gallery gallery-screen world-screen">
			<div className="gallery-layout">
				<aside className="gallery-sidebar" hidden={mobile && !filtersOpen}>
					{mobile ? <button type="button" onClick={() => setFiltersOpen(false)}>{t('common.close')} ×</button>
						: <JournalNav {...navigation} />}
					<div className="world-filters">
						<label>{t('world.year')}
							<select value={year} onChange={e => { setYear(e.target.value); setMonth(''); setEvent(''); }}>
								<option value="">{t('world.years')}</option>
								{years.map(y => <option key={y}>{y}</option>)}
							</select>
						</label>
						<label>{t('world.month')}
							<select value={month} onChange={e => { setMonth(e.target.value); setEvent(''); }}>
								<option value="">{t('world.months')}</option>
								{months.map(m => <option key={m} value={m}>{folderLabel('2000/' + m, i18n.language)}</option>)}
							</select>
						</label>
						<label>{t('world.event')}
							<select value={event} onChange={e => setEvent(e.target.value)}>
								<option value="">{t('world.events')}</option>
								{events.map(path => <option key={path} value={path}>{year && month ? path.split('/').slice(2).join('/') : path}</option>)}
							</select>
						</label>
						<label className="world-kind">
							<input type="checkbox" checked={gps} onChange={() => setGps(!gps)} />{t('world.gps')}
						</label>
						<label className="world-kind estimated">
							<input type="checkbox" checked={approx} onChange={() => setApprox(!approx)} />{t('world.approx')}
						</label>
						<button type="button" onClick={() => { setYear(''); setMonth(''); setEvent(''); setGps(true); setApprox(true); }}>{t('journal.clear')}</button>
					</div>
					{settings}
				</aside>
				<main className="world-main">
					<header>
						<h1>{t(mobile ? 'nav.world' : 'world.title')}</h1>
						{mobile && <button type="button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(true)}>{t('journal.filters')}</button>}
						{points && <span aria-live="polite">{t('world.photos', { count: photoCount(visible) })}</span>}
						<button type="button" disabled={!visible.length} onClick={() => fit(map.current, visible)}>{t('geolocation.fit')}</button>
					</header>
					<div className="world-body">
						<div className="world-canvas" ref={container} aria-label={t('world.title')} />
						{(failed || !visible.length || tileError) && <div className="world-status" role="status">
							{failed ? <>{t('geolocation.loadError')} <button type="button" onClick={() => setRetry(retry + 1)}>{t('world.retry')}</button></>
								: !points ? t('common.loading') : !visible.length ? t('world.empty') : t('geolocation.tiles')}
						</div>}
						{selected && <PhotoPanel key={selected.point.ids[0]} group={selected} onClose={() => setSelected(null)} onZoom={zoom} onOpen={onOpen} />}
					</div>
				</main>
			</div>
		</div>
	);
}
