# NILAY Music (Web Edition)

A full-featured web music player & Web Audio DSP Lab based on [Mochy Music](https://github.com/realidkroo/Mochy-Music) by `realidkroo`.

## Features
- **Multi-Source Streaming:** Monochrome (Lossless FLAC), JioSaavn (320 kbps AAC), and YouTube Music (`Innertube`), plus persistent IndexedDB local audio files.
- **9 Player Styles:** Flagship, Turntable, Full Video, iPod (LCD Menu + Cover Flow + Click-Wheel), Poster, Timeline, Lyrics Stage, Bedside Clock, and Bedside Tiles.
- **Audio Lab DSP:** 10-Band Parametric Equalizer (graph + sliders + presets), Reverb (8 room presets), 8D Spatial Audio, Loudness Dynamics, Stereo Stage Width, Bass Boost, Playback Speed, and Crossfade.
- **Synced Lyrics & Stats:** `lrclib.net` synced lyrics with tap-to-seek, Queue management, Rewrap stats receipt, Custom Font uploader (`.ttf`/`.otf`/`.woff2`), and JSON backup/restore.

## Running & Sharing
```bash
npm install
npm run build
npm run start
```
To share over HTTPS from your PC:
```powershell
cloudflared tunnel --url http://localhost:3000
```

## License
Licensed under **GPL-3.0** (see [LICENSE](./LICENSE)). Derived from [realidkroo/Mochy-Music](https://github.com/realidkroo/Mochy-Music).
