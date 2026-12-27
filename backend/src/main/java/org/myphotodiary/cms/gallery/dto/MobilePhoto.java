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

import java.time.LocalDateTime;

import org.myphotodiary.cms.gallery.Image;

/** The mobile viewer derives media URLs from the id and loads sequence details on demand. */
public record MobilePhoto(Long id, String name, String description, int rating, LocalDateTime captureDate,
		String mediaType, Long directoryId, String videoPlayback) {

	public static MobilePhoto from(Image image) {
		return new MobilePhoto(image.getId(), image.getName(), image.getDescription(), image.getRating(),
				image.getCaptureDate(), image.getMediaType().name(), image.getDirectory().getId(), ImageResponse.videoPlaybackOf(image));
	}
}
