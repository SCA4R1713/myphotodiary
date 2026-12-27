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

// Use the same calendar hierarchy as the gallery. An event called "03"
// below a month is a name, not a second month filter.
export function mapPoints(albums) {
	return Object.entries(albums).flatMap(([path, locations]) => {
		const [year, month] = path.split('/');
		const dated = /^\d{4}$/.test(year);
		return locations.map(location => ({
			...location, path,
			year: dated ? year : '',
			month: dated && /^(0[1-9]|1[0-2])$/.test(month) ? month : '',
		}));
	});
}

export function photoCount(points) {
	return points.reduce((total, point) => total + point.ids.length, 0);
}

// A spatial hash keeps grouping linear in the points in view. Use distinct
// groups for sequence positions even if a real GPS point coincides with one.
export function groupPoints(points, project, width, height) {
	const bins = new Map();
	const groups = [];
	const size = 94;
	for (const point of points) {
		const { x, y } = project(point);
		if (x < -32 || x > width + 32 || y < -32 || y > height + 32) continue;
		const col = Math.floor(x / size);
		const row = Math.floor(y / size);
		let group;
		for (let i = col - 1; i <= col + 1 && !group; i++) {
			for (let j = row - 1; j <= row + 1 && !group; j++) {
				group = bins.get([i, j, point.approximate].join())?.find(g =>
					Math.abs(g.x - x) < size && Math.abs(g.y - y) < size);
			}
		}
		if (!group) {
			group = { x, y, point, points: [], count: 0, offset: 0 };
			const key = [col, row, point.approximate].join();
			bins.set(key, [group]);
			groups.push(group);
		}
		group.points.push(point);
		group.count += point.ids.length;
	}
	// Keep both hit targets reachable at an identical location.
	for (const group of groups) {
		if (!group.point.approximate) continue;
		const neighbor = groups.find(g => !g.point.approximate &&
			Math.abs(g.x - group.x) < 60 && Math.abs(g.y - group.y) < 60);
		if (neighbor) {
			const side = group.x >= neighbor.x ? 1 : -1;
			group.offset = side * 32;
			neighbor.offset = -side * 32;
		}
	}
	return groups;
}
