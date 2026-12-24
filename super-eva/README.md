# Super Eva u bozicnoj avanturi

A small portrait-oriented 2D pixel-art game built with [Phaser 3](https://phaser.io/) (3.90), TypeScript and Vite.

Santa brought presents to the village of Ferezani, but the Grinch stole them and hid them around the village. Help **Super Eva** find all 6 presents before the 90-second timer runs out, using only clicks/taps.

## Run

```sh
npm install
npm run dev
```

Open the printed URL. `npm run dev` binds to your local network, so you can open it on a phone too.

```sh
npm run build     # type-check and production build into dist/
npm run preview   # serve the production build
```

## How to play

- **Title screen:** click/tap anywhere to start.
- **Story:** click/tap anywhere to enter the village.
- **Village:** click/tap anywhere on the snow and Eva walks there (clicking/tapping a new spot while she walks redirects her).
- Click/tap a searchable object — pine tree, snowman, bush, snow pile, or sled — and Eva walks up beside it and searches it.
- 10 hiding spots: 6 hold presents, 3 are empty, and one hides the Grinch (he runs away when found).
- **Timer:** you have **90 seconds** per run. Searching empty spots and the Grinch costs precious time. If the timer reaches 0, the Grinch wins.
- Find all 6 presents in time to win. Both the win and lose screens have **IGRAJ PONOVO** (new random hiding spots, timer reset) and **NASLOVNICA**.
- No virtual joystick; every action is a click/tap.


## Deploy na GitHub Pages

Projekt je pripremljen za **GitHub Pages** s relativnim putanjama (`base: './'` u [vite.config.ts](vite.config.ts)), pa radi i na korijenu domena i u podmapi.

### Varijanta A — zaseban repozitorij

1. Napravi novi GitHub repozitorij i gurni ovaj projekt na `main` granicu.
2. Na GitHubu: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Workflow [.github/workflows/deploy.yml](.github/workflows/deploy.yml) sam pokreće `npm ci` i `npm run build` te objavljuje `dist/`.
4. Igra će biti na `https://<korisnik>.github.io/<repo>/`.

### Varijanta B — u postojećem repozitoriju `web-games`

Može, kao podprojekt (npr. `super-eva/`) unutar istog repozitorija. Tada root projekt (`web-games`) i ova igra žive na istoj Pages stranici:

- root igra: `https://<korisnik>.github.io/web-games/`
- Super Eva: `https://<korisnik>.github.io/web-games/super-eva/`

Postojeći `.github/workflows/deploy.yml` u `web-games` treba nakon root builda izgraditi i podprojekt i kopirati njegov `dist` u root `dist/super-eva`:

```yaml
      - name: Build Super Eva
        working-directory: super-eva
        run: |
          npm ci
          npm run build

      - name: Merge Super Eva into the Pages site
        run: |
          mkdir -p dist/super-eva
          cp -R super-eva/dist/. dist/super-eva/
```

Nakon `npm run build` root projekta. `super-eva/dist` sadrži i `.nojekyll` i sav svoj pixel art, pa se kopira cijeli sadržaj. Ne treba mijenjati postavke Pagesa u repozitoriju — i dalje se objavljuje `dist` preko GitHub Actions.

Ručna priprema je i u skripti [tools/integrate-web-games.sh](tools/integrate-web-games.sh): `tools/integrate-web-games.sh /putanja/do/web-games` kopira igru u `super-eva/` i zakrpa root workflow.

## Layout

- 9:16 portrait play area, always centered in the viewport.
- Fixed 360×640 Phaser canvas, scaled to fit; letterboxed on taller phones, landscape screens, and desktop.
- Dark `#05060a` page around the play area.

## Project structure

- `src/main.ts` — loads the font and boots the Phaser game.
- `src/fonts.ts` — loads the bundled **Press Start 2P** all-caps pixel font (SIL Open Font License, see `src/assets/fonts/OFL.txt`).
- `src/scenes/BootScene.ts` — preloads assets and creates walk/run animations.
- `src/scenes/TitleScene.ts` — night-sky title screen with the **SUPER EVA / BOZICNA AVANTURA** logo lockup, snowfall, divider, and 2D FEREZANI sign.
- `src/scenes/StoryScene.ts` — illustrated story intro with Santa and the Grinch.
- `src/scenes/VillageScene.ts` — the village map, single-character click/tap movement, searchable spots, 90-second countdown, snow effects, HUD, Grinch event, win/lose screens, and replay/home buttons.
- `src/game/constants.ts` — canvas/world sizes, speed, searchable spot positions, gift total.
- `src/game/SnowOverlay.ts` — reusable screen-space falling snow.
- `src/game/ui.ts` — pixel-notched rectangle and prompt-pill helpers.
- `src/style.css` — centered portrait frame and crisp pixel scaling.
- `tools/generate_assets.py` — regenerates all sprites and backgrounds into `public/assets/` (requires Python + Pillow); see the file for the drawing code.
- `public/assets/` — generated pixel art (Eva, Grinch, Santa, gifts, props, title backdrop, village map).

## Notes

- Uses Phaser `3.90.0` (`phaser` package). The title/story/village share one font stack and one generated art style.
- Sprites are drawn at base resolution and displayed at 2× (4× on the end screens) with nearest-neighbor scaling for crisp pixels.
