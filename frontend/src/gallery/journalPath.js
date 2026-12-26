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


// Only the second component of a dated path represents a month. Keep
// numeric event names and non-calendar directories exactly as stored.
export function folderLabel(path, language) {
	const match = /^\d{4}\/(0[1-9]|1[0-2])$/.exec(path);
	if (!match) return path.split('/').pop();
	const date = new Date(2000, Number(match[1]) - 1, 1);
	return date.toLocaleDateString(language, { month: 'long' });
}
