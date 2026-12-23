# Saonice u produkciji — prototip

Mali top-down 3D prototip u duhu [GAME_DESIGN.md](./GAME_DESIGN.md): božićna radionica na Sjevernom polu zamišljena kao ured frontend tima. Za sada je u fokusu **kretanje i skok**, a scena je svedena na **beskrajni korporativni pod (jednobojni tepih), saonice i igrača**.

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
