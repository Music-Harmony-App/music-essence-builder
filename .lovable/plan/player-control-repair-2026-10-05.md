# Player control repair

## Changes
- Start each newly selected track in Song/audio mode whenever a licensed audio URL is available; keep YouTube-only tracks in the visible official player.
- Replace the video overlay's duplicate exit controls with one clear close control that returns to Song mode without expanding the browser fullscreen API.
- Remove the fullscreen control and make Escape use the same reliable exit path.
- Rework volume into one compact, aligned mute button and slider, preserving the previous volume when unmuting.
- Verify the phone layout, audio default, video exit, mute, and volume slider behavior.

## Technical notes
- Keep YouTube playback inside the visible official IFrame for copyright and platform compliance.
- Preserve the current playback timestamp when moving between Song and Video.
