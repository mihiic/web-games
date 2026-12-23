# Saonice u produkciji — prototip

Mali top-down 3D prototip u duhu [GAME_DESIGN.md](./GAME_DESIGN.md): božićna radionica na Sjevernom polu zamišljena kao ured frontend tima. Za sada je u fokusu **kretanje i skok**, a scena je svedena na **beskrajni korporativni pod (jednobojni tepih), saonice i igrača**.

## Likovi i character style guide

> **Pravilo projekta:** svi budući likovi MORAJU slijediti pravila iz [santa-coder/README.md](santa-coder/README.md). Tijelo, kocka, loptice i proporcije su zaključani — po varijanti se mijenja samo glava, i to samo na izričit zahtjev.

- **#1 chibi proporcije:** ogromna glava (≈55 % visine, ~2,5× širina tijela) + sićušno kockasto tijelo.
- **Ruke = samo bijele loptice**, **stopala = samo tamne loptice**; sve lebdi odvojeno od tijela. Nema ruku, nogu, prstiju, čizama ni rekvizita.
- **Izrazito low poly:** 350–600 trokuta, flat shading, najviše 8 flat materijala, bez tekstura.
- **Proces:** prije finala obavezno odobrenje siluete (front, 3/4, side, back i čista silueta).

Odobrene varijante (modeli, GLB/FBX exporti, previewi i puni opis su u [santa-coder/](santa-coder/)):

| Varijanta | Glava | Tris | Datoteke |
| --- | --- | --- | --- |
| **Santa Coder — Base** | ćelav, smeđa brada, kvadratne naočale | 454 | `santa_coder.*` |
| **Santa Coder — Gray** | sijeda kosa, crni brkovi, bez naočala i brade | 400 | `santa_coder_gray.*` |
| **Santa Coder — Fade** | muška frizura (tamni top + fade strane), bez brade, brkova i naočala | 436 | `santa_coder_fade.*` |
| **Santa Coder — Light** | ista frizura kao Fade, svjetlija kosa | 436 | `santa_coder_light.*` |

![Santa Coder — Base](santa-coder/previews/final_turnaround.png)

![Santa Coder — Gray](santa-coder/previews/gray_turnaround.png)

![Santa Coder — Fade](santa-coder/previews/fade_turnaround.png)

![Santa Coder — Light](santa-coder/previews/light_turnaround.png)

## Pokretanje

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # fizika kretanja (Node test runner)
npm run build    # produkcijski build u dist/
npm run preview  # lokalni pregled builda
```

Potreban je WebGL 2 preglednik. Ako WebGL nije dostupan, prikazuje se poruka o pogrešci.

## Kontrole

| Akcija | Tipkovnica | Dodir |
|---|---|---|
| Kretanje | `W A S D` ili strelice | virtualna palica (lijevo) |
| Skok | `Space` | gumb **Skok** (desno) |
| Reset na spawn | `R` | — |

Kretanje je u odnosu na kameru. Skok ima *coyote time*, *jump buffer* i mogućnost male prilagodbe u zraku.

## Trenutno stanje

- **Svijet:** beskrajni korporativni pod — jednobojni plavo-sivi tepih bez pločica i bez zidova. Nema namještaja ni ukrasa; za sada su ostali samo igrač i saonice. Pod se nastavlja daleko izvan granica kretanja.
- **Saonice:** središnji motiv s niskopoligonskim trupom, zlatnim sanjkama i vijencem; čvrsta su prepreka (ne može se preskočiti).
- **Lik:** postojeći kockasti heroj (Santa Coder model iz `santa-coder/` svjesno nije dodan u igru).
- **Svjetlo:** jedno jedino `DirectionalLight` svjetlo sa sjenama. Nema point/hemisphere/ambient svjetala, bloom-a ni postprocesiranja; topli tonovi i "svjetleći" elementi (ako ih kasnije bude) dolaze iz boja i materijala.
- **Kamera:** fiksna, odozgo pod ~55°, automatski uklapa područje igranja u kadar za zadani omjer ekrana.
- **Atmosfera:** lagano padanje snijega (poštuje `prefers-reduced-motion`) i vinjeta; božićna paleta i tipografija iz GDD-a.

## Struktura

```
src/
  main.js    // renderer, jedino svjetlo, kamera, petlja, povezivanje modula
  world.js   // beskrajni pod, saonice, snijeg, sudari
  hero.js    // lik, fizika kretanja/skoka i sudara
  input.js   // tipkovnica + virtualna palica i gumb na dodir
  style.css  // HUD, božićna paleta, responzivnost
tests/
  movement.test.mjs  // granice, sudar sa saonicama, skok, penetracija
```

### Fizika u kratkom

- Fiksni pod-koraci (`120 Hz`) neovisni o FPS-u; `dt` je ograničen na 0,1 s.
- Horizontalno: krug (radijus 0,42) naspram AABB-ova, s klizanjem uz prepreku.
- Vertikalno: podržana su slijetanja na vrhove kocki (trenutno ih nema), rubovi su blago tolerantni.
- Visina skoka ≈ 1,7 jedinica, dovoljna za platforme do ~1,6.

## Sljedeći koraci (iz GDD-a)

- Vratiti sadržaj sobe prema GDD-u: Backlog konvejer, zid/stanicu s monitorima, Review kutak, drvce, poklone, lik Santa Codera.
- Mehanike: nošenje 3 slota, auto-pickup/deposit, bacanje mišem, kombo, timer 2:00 i deployment report.
- Zvuk, čestice i dodatna svjetla tek kasnije — trenutno je pravilo **jedno usmjereno svjetlo**.
