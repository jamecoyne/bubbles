# bubbles

Click and drag to inflate iridescent soap bubbles that drift up through a sky and pop. Built with Three.js + TypeScript + Vite.

## Run locally

```
npm install
npm run dev
```

Open http://localhost:5173/.

## Build

```
npm run build
```

Production output goes to `dist/`. The Vite `base` is set to `/bubbles/` so the build is ready to drop into the GitHub Pages path of this repo.

## Deploy

A GitHub Actions workflow at [.github/workflows/deploy.yml](.github/workflows/deploy.yml) builds and deploys to Pages on every push to `main`. To activate Pages: repo Settings → Pages → Source: **GitHub Actions**.

## Credits

### Sky HDRI
[Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) by Greg Zaal. Licensed under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) via [Poly Haven](https://polyhaven.com/).

### Background music
[J.S. Bach — Flute Sonata in B minor, BWV 1030, 1. Andante](https://commons.wikimedia.org/wiki/File:Bach_Flute_Sonata_Bmin_1._Andante.ogg). Performed by Felix Skowronek (wooden flute) and Martha Goldstein (lautenwerk). Recorded at the University of Washington, 27 October 1978. Licensed under [CC-BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) via Wikimedia Commons. The composition itself is public domain.

### Sound effects
Balloon-inflate and pop sound effects from [Pixabay](https://pixabay.com/sound-effects/) (royalty-free):
- `alex_jauk` — balloon inflates
- `floraphonic` — balloon inflate 1–4
- `freesound_community` — balloon inflation
- `creatorshome` — sharp pop

## License

Source code in this repo: MIT.

Audio and visual assets retain their original licenses (see Credits). Because the background music is licensed CC-BY-SA 2.0, any redistribution that includes `public/music.mp3` must preserve attribution and license that audio under CC-BY-SA 2.0.
