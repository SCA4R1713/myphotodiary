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

package org.myphotodiary.cms.gallery.dto;

/** Internal projection. Never send the sequence fallback for a GPS-tagged photo. */
public record MapPhoto(Long id, String path, Double latitude, Double longitude, Double albumLat, Double albumLng) {
	public static boolean valid(Double lat, Double lng) {
		return lat != null && lng != null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
	}
}
