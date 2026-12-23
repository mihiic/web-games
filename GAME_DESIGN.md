# Saonice u produkciji

**Game Design Document** · radni naslov *Saonice u produkciji* (en. *Deploy Sleigh*) · v0.1 (draft)

| | |
|---|---|
| **Žanr** | arkadna *pick-and-deliver* igra s vremenskim ograničenjem |
| **Platforma** | web (desktop, tipkovnica + miš) |
| **Trajanje runde** | 2 minute (120 s) |
| **Igrači** | 1 (stretch: 2 u co-opu) |
| **Kamera** | fiksna, odozgo (2.5D) |
| **Kontrole** | tipkovnica + miš, 3 akcije |

## 1. Sažetak (elevator pitch)

Ti si dežurni Djed Mraz frontend tima. Taskovi s Teams kanala padaju na pod radionice kao zamotani pokloni, a saonice su deployment vozilo. Imaš točno **2 minute** da pokupiš što više poklona-taskova i ubaciš ih u košaru saonica prije nego što saonice polete. Sve što je u košari u trenutku polijetanja odlazi u produkciju; sve što ostane na podu čeka bolje sutra.

**Ključna rečenica:** *"Pokupi poklon, donesi ga do košare, ponovi — prije nego što sat otkuca 2:00."*

## 2. Tema i priča

- **Mjesto:** radionica Djeda Mraza na Sjevernom polu, ali uređena kao ured frontend tima — božićno drvce s ukrasima u obliku merge commitova, zid monitora sa zelenim CI pipelineima, konvejer "Backlog" s kojeg dolaze taskovi i saonice parkirane na sredini kao glavna atrakcija.
- **Junak:** Santa Coder, low-poly programer u Djedovom odijelu (Rayman-style: lebdeće ruke i čizme, laptop u ruci).
- **Microsoft Teams kao motiv:** taskovi "stižu" kao Teams notifikacije; u kutu zaslona povremeno iskaču bezopasni toastovi s komentarima kolega (npr. *"Ana: @channel treba li ovo u deploy?"*), a "Sastanak" je prepreka u igri.
- **Saonice = deployment:** košara saonica je deploy košara. Kad istekne 2:00, saonice uz zvuk zvona polijeću — to je trenutak deploya. Poruka pobjede nije "pobijedio si", nego "stiglo je X taskova u produkciju".
- **Ton:** topao, blagdanski i šaljiv, s dozom dev humora. Bez cinizma prema kolegama — šale su na račun procesa (sastanci, merge konflikti, hotfixevi u petak).

## 3. Ciljevi igre

| Cilj | Opis |
|---|---|
| **Primarni** | Ubaciti **čim više taskova** u košaru saonica u 2 minute. |
| **Sekundarni** | Ostvariti što veći rezultat (bodovi): tipovi taskova, kombo, power-upovi. |
| **Nema poraza** | Runda uvijek završava polijetanjem saonica; igrač se natječe sam sa sobom, svojim rekordom i timom na leaderboardu (stretch). |

## 4. Publika i kontekst

- **Kome:** članovi tima (frontend i ostatak ekipe), casual igrači, sudionici game jama i božićnih evenata tvrtke.
- **Kada:** kratke pauze (2 min), blagdanski team building, natjecanje u kanalu.
- **Sesija:** 1 runda = 2 minute; očekivana sesija 3–5 rundi ("još jednu").
- **Temeljna dizajn filozofija:** lako za naučiti u prvih 10 sekundi, teško savršeno odigrati.

## 5. Core gameplay loop

```
        ┌─────────────┐  auto-pickup   ┌──────────────┐  ulazak u zonu   ┌────────────────┐
        │  BACKLOG    │ ─────────────▶ │  NOSEŠ (0–3  │ ───────────────▶ │  KOŠARA        │
        │  pokloni-   │   ako ima      │  slota)      │   auto-deposit   │  SAONICA       │
        │  taskovi    │   mjesta       └──────────────┘                  └───────┬────────┘
        └─────────────┘                                                         │
              ▲                                     bodovi × kombo ◀────────────┘
              │  novi poklon (spawn) — dok traje prozor od 2:00
              └───────────────────────────────────────────────────────────────┘
```

> Poklon se može isporučiti i bacanjem: drži lijevu tipku miša, naciljaj i otpusti — snaga bacanja = koliko dugo držiš tipku. Pogodak u košaru vrijedi isto kao auto-deposit (detalji u 7.6).

**Koraci:**

1. **Pročitaj scenu** — koji poklon je gdje, gdje je hotfix koji uskoro istječe, gdje su prepreke, gdje je power-up.
2. **Pokupi** — trkom preko poklona; poklon automatski ulazi u ruke ako ima dovoljno slobodnih slotova.
3. **Dostavi** — uđi u zonu košare saonica (svi nošeni pokloni automatski upadaju u košaru) ili **baci** poklon iz daljine: drži lijevu tipku miša, naciljaj i otpusti.
4. **Ponovi** — biraj isplative rute (npr. usput pokupi još jedan Task dok nosiš Feature) i održavaj kombo.
5. **2:00 — polijetanje** — saonice odlaze, prikazuje se *Deployment report*.

## 6. Kontrole

| Akcija | Unos |
|---|---|
| Kretanje | W A S D / strelice |
| Dash (kratki juriš) | Space / Shift |
| Ciljanje bacanja | pokazivač miša (smjer od lika prema kursoru) |
| Baci poklon | **drži lijevu tipku miša pa otpusti** — snaga bacanja = trajanje držanja |
| Uzmi poklon | automatski (dodir s poklonom) |
| Ubaci u košaru | automatski (ulazak u zonu košare) ili bacanjem |
| Pauza | Esc / P |
| Potvrdi / dalje | Enter / Space |

**Dizajn napomena:** tri akcije (kretanje, dash, bacanje) — i dalje dovoljno malo da igra bude odmah shvatljiva. Nema tipke "uzmi" jer bi stvarala mikro-frustraciju. Bacanje je opcionalno: košara se i dalje puni pukim ulaskom u zonu.

## 7. Mehanike

### 7.1 Nošenje i kapacitet

- Igrač ima **3 slota** za nošenje.
- **Task** i **Hotfix** zauzimaju 1 slot; **Feature** i **Tehnički dug** zauzimaju 2 slota.
- Svaki zauzeti slot **usporava kretanje za 7 %** (3 slota = −21 %). Pun teret je isplativ, ali te kasnije hvata vrijeme i prepreke.
- Auto-pickup uzima poklon samo ako ima mjesta za **cijeli** poklon (npr. s 1 slobodnim slotom nećeš pokupiti Feature).
- Ulazak u zonu košare trenutno isporučuje sve nošeno (auto-deposit).

### 7.2 Saonice i košara

- Košara je okrugla zona na saonicama, vizualno jasno označena (svjetleća linija, topli sjaj, zvonce).
- Košara **nema ograničen kapacitet** — svaki ubaci task se gomila kao stack poklona i ostaje do polijetanja.
- Taskovi u košari su "sigurni": što je jednom unutra, računa se.
- U trenutku 2:00 saonice polijeću; nošeni pokloni u rukama se **ne** računaju (ostaju u backlogu).

### 7.3 Vrste taskova (pokloni)

| Tip | Izgled | Bodovi | Slota | Posebno | Udio u spawnu (Tier 1 → 5) |
|---|---|---|---|---|---|
| **Task** | mali plavi poklon sa srebrnom vrpcom | 10 | 1 | osnovni teret | 80 % → 55 % |
| **Feature** | veliki zlatni poklon s crvenom mašnom | 25 | 2 | isplativ kad se usput pokupi još jedan Task | 20 % → 25 % |
| **Hotfix** | crveni poklon s trepćućom lampicom | 40 | 1 | **istječe 12 s** nakon pojave (nestane uz "PR closed" oblak) | 0 % → 12 % |
| **Tehnički dug** | veliki sivi poklon s crnom vrpcom i paučinom | 30 | 2 | dok ga nosiš, kretanje je dodatno **20 % sporije** | 0 % → 8 % |

**Namjera balansa:** Task je "kruh i maslac"; Feature traži planiranje rute; Hotfix stvara trenutne prioritete; Tehnički dug je rizik-nagrada odluka — vrijedi više bodova, ali te uspori i zauzme 2 slota.

### 7.4 Kombo i bodovanje

- Osnovni bodovi taska dolaze iz tablice 7.3.
- **Kombo multiplikator:** ×1.0 na početku; svaki isporučeni task unutar **6 s** od prethodne isporuke diže multiplikator za **+0.1**, do maksimalno **×2.5**. Ako prođe više od 6 s bez isporuke ili igrač udari u prepreku, multiplikator pada na ×1.0.
- **Zeleni pipeline** (power-up): sljedeća 3 isporučena taska vrijede dvostruko (množi se s kombo multiplikatorom).
- **Formula po tasku:**

```
bodovi = osnovni_bodovi × (1 + 0.1 × min(chain, 15)) × (2 ako je aktivan Zeleni pipeline)
```

- **Bonus na kraju:** *Čist deploy* (+50) ako igrač nije udario ni u jednu prepreku i nije propustio nijedan hotfix.
- **Prikaz:** brojač ukupnih taskova u košari je velik i središnji na HUD-u; bodovi su sekundarni. Leaderboard primarno rangira po **broju taskova**, a bodovi odlučuju u slučaju istog broja.

### 7.5 Hotfix rok (detalj)

- Hotfix se pojavljuje s 12 s na satu koji mu lebdi iznad.
- Zadnje 4 s lampica ubrzano trepće i čuje se tiho kucanje.
- Kad istekne, poklon se raspline u oblak s natpisom "PR closed" i nestaje — bez kazne, ali propuštena prilika.
- Hotfix koji je u rukama ne istječe (siguran je čim ga pokupiš).

### 7.6 Bacanje poklona (miš)

- **Punjenje:** dok je lijevu tipku miša pritisnuta, snaga raste linearno od 0 do 100 % u **0.8 s**; otpuštanje baca poklon. Kratki klik = najkraće moguće bacanje, puno držanje = najjače.
- **Smjer:** od lika prema pokazivaču miša u trenutku otpuštanja (lik se okreće prema kursoru).
- **Domet:** 80 px (min) do 420 px (max), parabolična putanja. Feature i Tehnički dug (2 slota) lete **25 % kraće**.
- **Što se baca:** uvijek jedan poklon — gornji (zadnji pokupljen). Bacanjem se oslobađa njegov slot.
- **Pregled:** tijekom punjenja vidi se isprekidani luk putanje i oznaka sletišta; oznaka postane **zlatna kad sletište pada unutar zone košare** (siguran pogodak), inače je siva.
- **Pogodak:** ako poklon sleti u zonu košare, računa se kao isporuka — isti bodovi, kombo i Zeleni pipeline kao kod auto-deposita.
- **Promašaj:** poklon ostaje na podu gdje je pao i može se ponovno pokupiti; Hotfixu se timer nastavlja teći. Prepreke ne utječu na let.
- **Cijena punjenja:** dok držiš tipku, kretanje je **30 % sporije** i dash je onemogućen. Let traje ~0.5 s i ne može se prekinuti.
- **Zašto je zanimljivo:** bacanje štedi vrijeme (ne moraš do košare), omogućuje isporuku u zadnjim sekundama i održava kombo na daljinu — ali promašaj te košta poklona i vremena, a sporo punjenje ostavlja te ranjivim.

## 8. Power-upovi

| Power-up | Izgled | Efekt | Trajanje |
|---|---|---|---|
| **Kava** | šalica kave s parom | +35 % brzine kretanja | 6 s |
| **Zeleni pipeline** | zelena kvačica / svjetleći CI badge | sljedeća 3 isporučena taska ×2 bodova | do 3 isporuke |
| **Snježna kugla** | svjetlucava gruda snijega | zamrzne sve prepreke (ne miču se i ne djeluju) | 4 s |

- Na podu je istovremeno **najviše 1 power-up**; novi se spawna svakih ~25–35 s (nasumično), najviše 3 po rundi.
- Power-up se skuplja automatski kad ga lik dotakne i troši odmah; ako je već aktivan isti efekt, trajanje se osvježi (ne stacka se).

## 9. Prepreke

| Prepreka | Izgled | Ponašanje | Kazna na sudar |
|---|---|---|---|
| **Sastanak** | poluprozirni Teams call balon s kamerom koja ne radi | polako patrolira područjem | 1.5 s usporavanje na 40 % brzine + reset comboa |
| **Merge konflikt** | ljepljiva crveno-žuta mrlja na podu | statična, stoji na ruti | dok si unutra 50 % sporije; ulazak resetira kombo |

- Prepreke se uvode postupno po tierovima (vidi 10).
- Sudar ne oduzima taskove iz ruku i ne briše taskove iz košare — kazna je gubitak vremena i comboa.
- Nakon sudara igrač ima 0.6 s neranjivosti (blinkanje) da ga prepreka ne bi "lockala" u petlji.

## 10. Struktura runde i napredovanje

### 10.1 Vremenska crta runde

*(vrijeme od početka runde; timer na HUD-u odbrojava od 2:00 prema 0:00)*

| Vrijeme | Događaj |
|---|---|
| 0:00 | Saonice slijeću, baner **"Deployment window otvoren"**, kreće timer. |
| 0:00 – 1:40 | Standardni spawn prema tieru. |
| 1:00 | **"Teams notifikacija"** — kratki val: 2–3 nova poklona odjednom (jedan je uvijek Hotfix). |
| 1:40 – 1:50 | **Finiš:** spawn interval ×0.75; zajamčen je jedan Feature. |
| 1:50 | **"Zadnji poziv!"** — nema novih spawnova; timer dobiva tiho kucanje. |
| 2:00 | Truba, saonice polijeću → *Deployment report*. |

### 10.2 Tierovi (težina)

| Tier | Naziv | Spawn interval | Max poklona na podu | Prepreke | Mix |
|---|---|---|---|---|---|
| 1 | **Backlog** | 1.6 s | 4 | — | Task, Feature |
| 2 | **Sprint** | 1.3 s | 5 | 1 Merge konflikt | + Hotfix |
| 3 | **Release** | 1.1 s | 6 | 2 Merge konflikta, 1 Sastanak | + Tehnički dug |
| 4 | **Black Friday** | 0.9 s | 7 | 3 Merge konflikta, 2 Sastanka | sve |
| 5 | **Badnjak** | 0.75 s | 8 | 4 Merge konflikta, 3 Sastanka | sve, brže prepreke |

- **Arcade mode (MVP):** počinješ na Tieru 1; nakon svake runde ideš tier više, do 5, pa se vrti na 5 uz praćenje najboljeg ukupnog rezultata.
- **Campaign (stretch):** 5 imenovanih rundi s pričom i zaključkom.
- **Dnevni deploy (stretch):** jedan tier dnevno sa fiksnim seedom — svi u timu igraju isti izazov.

## 11. Završna ocjena (Deployment report)

| Broj taskova u košari | Ocjena | Poruka na ekranu |
|---|---|---|
| 0 – 9 | **Rollback** | "Saonice su poletjele prazne. Barem je pipeline zelen." |
| 10 – 19 | **Hotfix** | "Stiglo je nešto — uz malo sreće u produkciji." |
| 20 – 29 | **Clean deploy** | "Čist deploy, bez incidenata." |
| 30 – 44 | **Ship it!** | "Ovo je bilo glatko. Tim je ponosan." |
| 45+ | **Production legend** | "Djed bi bio ponosan. I CTO, vjerojatno." |

*(Pragovi su početni i podešavaju se nakon playtesta; vidi 18.)*

**Report ekran prikazuje:** broj taskova, ukupne bodove, najbolji kombo, broj Hotfixeva, broj Featurea, ocjenu i gumbe **Ponovi**, **Sljedeći tier**, **Podijeli u Teams** (kopira poruku, npr. `🎅 Stiglo je 32 taska u produkciju prije nego što su saonice poletjele! #SaoniceUProdukciji`).

## 12. HUD i UI

**Tijekom runde (minimalno, ne prekriva igru):**

- **Gore sredina:** timer `2:00` — velik; ispod njega tanka traka koja se prazni; zadnjih 20 s podebljan i pulsira crveno.
- **Gore lijevo:** **Taskovi u deploymentu: 17** (velik broj + ikona poklona).
- **Gore desno:** bodovi i trenutni kombo (`×1.7`), uz malu traku do isteka kombo roka.
- **Iznad lika:** 3 slota (prazan / zauzet poklonom).
- **Na saonicama:** vizualna gomila poklona u košari + brojka.
- **Power-up:** aktivni efekti s preostalim trajanjem (ikona + tanka traka).
- **Punjenje bacanja:** traka snage od 0 do 100 % uz lik, isprekidani luk putanje i oznaka sletišta (zlatna kad je unutar košare, siva inače).
- **Teams toastovi:** rijetko, u kutu, bez blokiranja pogleda (samo atmosfera).

**Ostali ekrani:**

1. **Naslovni ekran** — logo, naslov, "Play", odabir tiera (za probu), najbolji rezultat, kratke kontrole.
2. **Tutorial** — neblokirajući overlay prvih ~8 s prve runde: "Trči preko poklona da ga pokupiš", "Ubaci ga u košaru saonica", "Ne daj da hotfix istekne", "Drži miš i otpusti da baciš poklon u košaru iz daljine".
3. **Pauza** — nastavi / odustani; timer staje.
4. **Deployment report** — vidi 11.
5. **Postavke** — glasnoća, smanjeno kretanje, treptanje/trzaji.

## 13. Vizualni identitet

- **Stil:** low-poly, čitki oblici, jarke plohe, blago pretjerane animacije ("squash & stretch" na pokupljanju). Lik je low-poly model **Santa Coder** (lebdeće ruke i čizme); okolina može biti 2D ili 3D — bitno je da je silueta svega čitljiva odozgo.
- **Kamera:** fiksna, odozgo pod kutom (~55°), cijelo igralište vidljivo bez skrolanja. Saonice su na sredini, Backlog konvejer na jednoj strani, "Review" kutak (dekor) na drugoj.
- **Paleta:**

| Uloga | Boja |
|---|---|
| Noć / pozadina | `#0B1B3A` |
| Snijeg / svjetlo | `#F4F7FB` |
| Djedova crvena (akcent, Hotfix) | `#C8102E` |
| Zlatna (Feature, košara, bodovi) | `#F2B705` |
| Bor zelena (CI, pozitivno) | `#1E7A46` |
| Teams ljubičasta (notifikacije, Sastanak) | `#5B5FC7` |
| Led plava (Task pokloni) | `#4FA3E0` |

- **Čitljivost:** tip poklona se razlikuje po **obliku i veličini**, ne samo po boji (mali poklon = Task, velika kutija sa sjajem = Feature, trepćuća lampica = Hotfix, paučina = Tehnički dug) — igra mora biti čitljiva i osobama s daltonizmom.
- **Ambijent:** padanje snijega (može se isključiti), topli prozori radionice, vijenac na saonicama, drvce s ukrasima, para iz šalice kave. Svjetlo: toplo žuto u radionici, hladno plavo izvana — kontrast koji drži fokus na sredini.
- **Animacije:** trčanje s nagibom, dash s tragom, gomilanje poklona u rukama i košari, treperenje hotfixa, polijetanje saonica s eksplozijom svjetlucanja i "HO HO HO" efektom.

## 14. Audio

- **Glazba:** vedra blagdanska tema s _chiptune_ bojama i klasičnim instrumentima (zvona, kontrabas, zvižduk); loop raste u intenzitetu (dodaju se udaraljke i tempo) kako se bliži 2:00; na 2:00 fanfara i "HO HO HO".
- **SFX:** pickup "pop" (viši ton za vredniji poklon), deposit "ding" (kao Teams notifikacija + novčić), kombo lanac s rastućim pitchom, dash "whoosh", hotfix timer "tick-tick", sudar s preprekom (prigušeni "thud" + kratki "error" bleep), polijetanje (zvona + vjetar), ocjena na reportu (kratka fanfara ovisno o rangu).
- **Pravilo:** svi važni signali (timer, hotfix istek, sudar) moraju biti vidljivi i bez zvuka; zvuk je pojačalo, ne uvjet.

## 15. Pristupačnost

- Informacija nikad nije prenesena samo bojom — tipovi poklona razlikuju se oblikom, veličinom i oznakom.
- Timer je i brojčani i vizualni (traka), ne samo zvučni.
- Opcija _reduced motion_: manje čestica snijega, bez treskanja ekrana, sporije pulsiranje.
- Pauza zaustavlja timer; igra se ne nastavlja sama nakon prekida fokusa.
- Tipke se ne moraju držati istovremeno za osnovnu igru (kretanje je dovoljno, dash i bacanje su opcionalni).
- Igra je potpuna i bez bacanja (auto-deposit postoji), pa miš nije uvjet za osnovno igranje.
- Kontrast teksta na HUD-u ≥ 4.5:1.

## 16. Tehničke smjernice

- **Web aplikacija** (desktop, tipkovnica), ciljani **60 fps** na uobičajenom računalu.
- Fiksni vremenski korak za simulaciju (npr. 1/60 s), odvojen od rendera; timer runde teče u simulacijskom vremenu (pauza ga zaustavlja).
- Render: 2D Canvas ili Three.js — ovisi o boilerplateu; igra ne smije ovisiti o specifičnom engineu (logika u odvojenom modulu).
- **Sav balans u jednoj konfiguraciji** (tablica taskova, tierova, power-upova, spawn intervala) kako bi se brojke mijenjale bez diranja koda.
- Responzivno platno 16:9 s crnim trakama; skaliranje HUD-a prema veličini prozora.
- Unos kroz apstrakciju (key mapping + pokazivač miša → isti skup akcija; koordinate miša se prevode u svijet igre).
- Pohrana: lokalno najbolji rezultat po tieru + ukupni rekord; (stretch) slanje rezultata na timski leaderboard.
- Deterministički RNG po seedu (za dnevni izazov i ponovljivost bugova).
- Objektni pool za poklone, čestice i leteće brojke; bez alokacija u petlji igre.

## 17. Opseg i plan

### MVP (mora biti u prvoj igrivoj verziji)

- [ ] Jedna runda od 2:00, timer, trenutak polijetanja saonica.
- [ ] Santa Coder s kretanjem, dashom i nošenjem (3 slota).
- [ ] 4 tipa poklona (Task, Feature, Hotfix, Tehnički dug) s auto-pickupom i auto-depositom.
- [ ] Bacanje poklona mišem: drži/otpusti, snaga = trajanje držanja, luk putanje i oznaka sletišta.
- [ ] Košara saonica s vizualnom gomilom poklona.
- [ ] Kombo i bodovanje, ocjena na kraju.
- [ ] 1–2 prepreke (Merge konflikt, Sastanak) i 2 power-upa (Kava, Zeleni pipeline).
- [ ] Tier 1–3; Deployment report s Ponovi / Sljedeći tier.
- [ ] Tipkovnica (WASD/strelice, Space/Shift, Esc) + miš (bacanje).

### Stretch

- [ ] Tier 4–5, sve prepreke i Snježna kugla.
- [ ] Teams share kartica + leaderboard kanala.
- [ ] Dnevni deploy (seed) i campaign s pričom.
- [ ] Co-op za 2 igrača (zajednička košara, više ruku).
- [ ] Kozmetika: šeširi i rukavice za Santa Codera, ukrasi drvca.
- [ ] Sezonski eventi (npr. "Badnja noć" dvostruki bodovi).

## 18. Metrike uspjeha i plan playtesta

**Što mjeriti (lokalno / telemetrija ako je dopušteno):**

- Prosječan broj taskova po rundi i distribucija ocjena (cilj: većina prvih rundi u "Hotfix"/"Clean deploy", iskusni u "Ship it!").
- Razumijevanje u prvih 10 s (playtest promatranjem: igrač odmah krene na poklon i zna gdje je košara).
- "Još jedna runda" stopa (cilj: ≥ 60 % sesija ima više od 1 runde).
- Prosječna dužina sesije (cilj: 3–5 rundi).

**Pitanja za playtest:**

1. Je li jasno da Feature zauzima 2 slota i zašto ne može stati u ruke?
2. Je li kazna na sudar s preprekom poštena ili frustrirajuća?
3. Osjeća li se Hotfix kao zanimljiv prioritet ili kao nepotrebna distrakcija?
4. Jesu li 2 minute predugo, prekratko ili točno?
5. Jesu li pragovi ocjena (10/20/30/45) realni za novog i iskusnog igrača?
6. Je li bacanje iz daljine previše isplativo u odnosu na trčanje do košare i koliko je teško pogoditi košaru?

## 19. Otvorena pitanja

- **Naslov:** finalni naziv tek treba odabrati („Saonice u produkciji", „Deploy Sleigh", „Teams Sleigh"…) — utječe li na brend i share poruku?
- **Auto-pickup vs. ručno uzimanje:** auto je jednostavniji za igranje, ali ručno daje više kontrole (i omogućuje "ne želim Tehnički dug"). Odluka nakon playtesta.
- **Kazna za Tehnički dug:** je li +20 % sporije dovoljno da igrač poželi preskočiti poklon, ili treba i dodatni efekt (npr. "spam notifikacije" koji smanjuje vidljivost)?
- **Leaderboard:** rangirati po broju taskova ili po bodovima? (Predloženo: taskovi primarno, bodovi tiebreaker.)
- **Bacanje:** treba li pogodak iz daljine nositi dodatni bonus bodova ili je dovoljna nagrada u vremenu i kombo lancu?
- **Integracija s Teamsom:** je li cilj samo tema ili i pravi Teams tab / bot koji šalje dnevni izazov?
