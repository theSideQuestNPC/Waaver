# Waaver sounds

Seven packs: Ripple, Glass, Bubble, Pulse, Bell, Kalimba and Spark. They are rendered from the synth in
`Waaver-sounds.html` by `node scripts/render-sounds.js` (22 kHz mono WAV, about 1 MB in all). Do not edit the WAV files by
hand: change the pack in the script and render again.

| Event | File | When it plays |
| --- | --- | --- |
| `finished` | `finished.wav` | A download finishes |
| `start` | `start.wav` | A download or torrent is added |
| `resume` | `start.wav` | A transfer is resumed (the start sound) |
| `pause` | `pause.wav` | A transfer is paused |
| `removed` | `removed.wav` | Something is deleted or dismissed (one sound for both) |
| `error` | `error.wav` | An action fails or is refused |
| `touch` | `touch.wav` | A tap or a selection |
| `toggle` | `toggle.wav` | A switch turns on or off |
| `tear` | `tear.wav` (one file, every pack) | The ticket on Waves is torn off |

`utils/sounds/packFiles.ts` lists the files (Metro needs static `require`s); `registry.ts` lists the packs.
