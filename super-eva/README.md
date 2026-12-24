# Super Eva – Božićna pustolovina

Mobilna igra sakupljanja slatkiša napravljena s [PixiJS-om](https://pixijs.com/)
i [Pixi3D-om](https://github.com/jnsmalm/pixi3d). Pomogni maloj Evi — plavokosoj
curici plavih očiju s jednim bočnim repićem, u zelenoj majici i crvenoj kapci
Djeda Božićnjaka s velikom pletenom košarom — uhvatiti slatkiše koji padaju kroz
snježnu božićnu noć i izbjeći ugljen i snježne grude.

## Pokretanje

Projekt koristi [pnpm](https://pnpm.io/) (vidi `pnpm-lock.yaml`).

```bash
pnpm install
pnpm dev
```

`pnpm dev` osluškuje na svim mrežnim sučeljima pa na mobitelu na istoj Wi-Fi
mreži možeš otvoriti ispisanu mrežnu adresu.

```bash
pnpm build     # provjera tipova + produkcijska gradnja u dist/
pnpm preview   # posluživanje produkcijske gradnje, također na lokalnoj mreži
```

## Deploy u web-games (GitHub Pages)

Igra je pripremljena i kao podprojekt `super-eva/` u repozitoriju `web-games`.
Build koristi relativne putanje (`base: "./"` u `vite.config.ts`), pa radi i na
podputanji:

- root igra: `https://<korisnik>.github.io/web-games/`
- Super Eva: `https://<korisnik>.github.io/web-games/super-eva/`

Podprojekt ima svoj `package-lock.json` pa ga GitHub Actions gradi s `npm ci` i
`npm run build`. Root workflow (`.github/workflows/deploy.yml`) nakon toga
kopira `super-eva/dist` u `dist/super-eva`. Dovoljan je push na `main` ili ručno
pokretanje workflowa **Deploy to GitHub Pages** u kartici Actions.

## Upravljanje

- **Mobitel s naginjanjem:** nagni mobitel lijevo ili desno da pomakneš Evu.
  Prvo očitanje senzora uzima se kao neutralni položaj, zato mobitel drži
  udobno kad runda krene.
- **Mobitel bez naginjanja (ili ako korisnik odbije dopuštenje):** drži pritisnut
  lijevu ili desnu polovicu ekrana. Dok držiš, prst možeš povući preko sredine
  ekrana i time promijeniti smjer.
- **Računalo:** tipke `←` / `→` (ili `A` / `D`). Radi i držanje lijeve ili
  desne polovice pozornice mišem.

Senzori pokreta rade samo u **sigurnom kontekstu**: HTTPS ili `localhost`. Kad se
igra otvori preko običnog HTTP-a na lokalnoj mreži, naginjanje mobitela nije
dostupno i igra automatski koristi držanje lijeve/desne strane. Natuknica ispod
HUD-a uvijek pokazuje koji je način upravljanja aktivan.

## Igranje

- Vrijednosti predmeta koji se skupljaju: božićna kuglica `10`, zamotani
  slatkiš `15`, medenjak `20`, slatkiš u obliku drške kišobrana (candy cane)
  `25`, zlatna zvijezda `50`. Ista candy cane ilustracija stoji kao ikona
  bodova u HUD-u.
- Uhvaćeni slatkiš nakratko odleti prema ikoni bodova u HUD-u, smanjuje se i
  nestaje u njoj; bodovi i poruka s vrijednošću prikazuju se odmah.
- Slatkiši i power-upovi za sobom ostavljaju nježan svjetlucavi trag u bojama
  predmeta, pa se lakše uočavaju dok padaju. Neprijatelji umjesto traga imaju
  pulsirajući crveni sjaj.
- **Ugljen i snježne grude su neprijatelji i treba ih izbjeći.** Pulsirajući
  crveni sjaj oko njih upozorava da su opasni. Pusti ih da padnu pokraj Eve;
  ako ugljen ili gruda završe u njezinoj košari, gubi srce i pojavi se poruka
  „Joj!”. Izbjegnuti neprijatelji ne donose bodove.
- **Boss borba:** svakih 500 bodova na kratko dolazi Grinch i preuzima ekran.
  Baca 5 ili 6 bombi s crvenim sjajem, redom, i cilja približno Evin položaj.
  Dok je Grinch tu, obični slatkiši, neprijatelji i power-upovi ne padaju.
  Bombe oduzimaju srce kao i ostali neprijatelji, a štit ih može blokirati.
  Nakon zadnje bombe Grinch odlazi i normalna igra se nastavlja.
- **Zlatno srce** vraća jedno izgubljeno srce (najviše do tri). Ako Eva već ima
  sva tri srca, dobiva bonus `+25` bodova.
- **Snježni štit** okruži Evu zaštitnim mjehurićem na 8 sekundi. Dok je štit
  aktivan, ugljen i snježne grude odbijaju se bez gubitka srca (poruka
  „Blokirano!”).
- Eva ima tri srca. Svaki promašeni slatkiš i svaki sudar s neprijateljem bez
  štita oduzimaju po jedno srce; kad srca padnu na nulu, runda završava i
  pojavljuje se kartica s rezultatom.
- **Niz:** svakih pet uhvaćenih slatkiša bez pogreške množitelj raste (`x2`,
  `x3`, `x4`, `x5`) i vrijedi do prve pogreške. Trenutni množitelj prikazan je
  u HUD-u između bodova i srca.
- **Blagi početak za djecu:** prvi slatkiš pada nakon nekoliko sekundi, ugljen
  se pojavljuje tek nakon 10 sekundi, a brzina padanja i učestalost spawnanja
  postupno rastu kroz 60 sekundi. Istovremeno su najviše dva neprijatelja i
  jedan power-up u zraku.
- Najbolji rezultat čuva se u `localStorage`.

## Zvuk

Glazba i zvučni efekti generirani su pomoću ElevenLabsa (Music API i Sound
Effects API) i uključeni su u build pod `src/assets/audio/`:

- `music.mp3` — vedra božićna instrumentalna podloga („Sweet Candy Snowfall”),
  petlja se kroz cijelu rundu;
- `catch.mp3`, `star.mp3`, `hurt.mp3`, `gameover.mp3`, `powerup.mp3`,
  `click.mp3` — efekti za hvatanje, zlatnu zvijezdu, sudar, kraj igre,
  power-up i pritisak gumba.

U gornjem desnom kutu (ispod HUD-a) nalaze se dva gumba:

- **zvučnik** uključuje i isključuje sav zvuk;
- **nota** isključuje samo glazbu, dok zvučni efekti ostaju čujni.

Obje postavke pamte se u `localStorage`. Zvuk se pokreće tek nakon prvog
pritiska na „Igraj” jer mobilni preglednici traže korisničku radnju za
reprodukciju.

## Raspored

- **Mobitel u portretu (do 600 px širine):** pozornica ispunjava cijeli ekran.
- **Sve ostalo (računalo, tablet, mobitel u pejzažu):** portretna pozornica
  omjera 9:16 centrirana je na stranici.

Elementi sučelja skaliraju se jedinicama kontejnerskog upita, a HUD poštuje
gornju sigurnu zonu na mobitelima s usjekom.

## Struktura

- `index.html` — okvir stranice, početni ekran, kartica kraja igre, gumb za
  zvuk i mjesto za canvas.
- `src/main.ts` — učitava fontove i teksture, pokreće igru, povezuje početni
  ekran, karticu kraja igre i gumb za zvuk.
- `src/game.ts` — PixiJS aplikacija, prazan Pixi3D svijet/kamera, petlja igre,
  stvaranje slatkiša/neprijatelja/power-upova, Grincheva boss borba, hvatanje i
  izbjegavanje, srca, bodovi, niz s množiteljem, štit, težina i responzivni
  raspored.
- `src/controls.ts` — tipkovnica, držanje lijeve/desne strane, senzor
  naginjanja s iOS dopuštenjem, kalibracija, mrtva zona i automatski fallback.
- `src/audio.ts` — Web Audio upravitelj za glazbu i efekte, prigušivanje glazbe
  tijekom kartice rezultata i pamćenje isključenog zvuka.
- `src/hud.ts` — platna s bodovima, srcima, množiteljem niza i natuknicom.
- `src/effects.ts` — snijeg, iskrice i leteće poruke s bodovima.
- `src/assets.ts` — učitava SVG grafike kao Pixi teksture.
- `src/title-screen.ts` — snijeg na početnom ekranu i prijelaz nakon pritiska
  na „Igraj”.
- `src/style.css` — portretna pozornica, mobilni prikaz preko cijelog ekrana,
  početni ekran, gumb za zvuk i kartica kraja igre.
- `src/assets/*.svg` — Eva, Grinch i bombe, slatkiši, neprijatelji, power-upovi,
  srca i zajednička zimska pozadina.
- `src/assets/audio/*.mp3` — ElevenLabs glazba i zvučni efekti.

Fontovi (Luckiest Guy i Fredoka) uključeni su lokalno kroz `@fontsource`,
uključujući proširene latinične znakove za hrvatska slova.

Dodavanjem `?debug=1` na adresu izlaže se `window.__superEvaGame.getSnapshot()`
(rezultat, srca, niz, množitelj, štit, položaj Eve i padajući predmeti) te
`window.__superEvaAudio`, što pomaže pri ručnom podešavanju igre.

## Tehnologije

- PixiJS 7 (Pixi3D 2.5 podržava PixiJS 5–7; PixiJS 8 nije kompatibilan)
- Pixi3D 2.5 kroz `pixi3d/pixi7` kao temelj 3D scene i kamere
- PixiJS 2D spriteovi za igranje, HUD i efekte
- Web Audio API za zvuk
- TypeScript, Vite
