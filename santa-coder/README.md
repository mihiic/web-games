# Santa Coder — likovi i obvezni style guide

> **PRAVILO PROJEKTA:** svi budući likovi u `web-games` projektu **MORAJU** izgledati po pravilima iz ovog README-a. Ovo nije inspiracija nego standard. Ako lik odstupa, nije gotov. Odstupanje je dopušteno samo ako ga korisnik izričito zatraži — tada se pravilo ovdje ažurira.
>
> **PRAVILO VARIJANTI (odobreno):** tijelo, loptice ruku/stopala, kocka, proporcije i format su **zaključani**. Po liku se mijenja **samo glava** (kosa, brada, brkovi, naočale, obrve) i to samo na izričit zahtjev korisnika.

![Santa Coder — base turnaround](previews/final_turnaround.png)

![Santa Coder Gray — varijanta sa sijedom kosom, crnim brkovima, bez naočala i bez brade](previews/gray_turnaround.png)

![Santa Coder Fade — varijanta s muškom frizurom, bez brade i brkova](previews/fade_turnaround.png)

![Santa Coder Light — ista frizura sa svijetlijom kosom](previews/light_turnaround.png)

**Santa Coder** je Rayman-style chibi programer u božićnom odijelu: ogromna glava, sićušno crveno kockasto tijelo, leteće loptice umjesto ruku i stopala. **Base** lik je ćelav, sa smeđom bradom i kvadratnim naočalama. **Gray** varijanta ima sijedu kosu, crne brkove, bez naočala i bez brade. **Fade** varijanta ima normalnu mušku frizuru (tamni duži top + kratke fade strane), bez brade, brkova i naočala. **Light** varijanta je ista ta frizura, ali sa **svijetlijom kosom**. Tijelo je svima identično.

---

## 1. Obavezna pravila za SVE buduće likove

### Silueta i proporcije — „#1” chibi
- **Glava je ogromna:** dominira likom, približno 55 % ukupne visine, široka oko 2,5× od tijela. Oblik: facetirana kugla (iko sfera). Oblik i veličina glave su isti za sve varijante.
- **Tijelo je sićušna kocka:** ravan box, bez zaobljenja i bez lathe profila. Rubovi odjeće, remen, kopča i ovratnik su ravni „flush” slojevi na kocki.
- **Ruke su samo loptice:** po jedna facetirana kuglica sa svake strane tijela. Nema ruku, ramena, zglobova, prstiju, rukavica ni manšeta.
- **Stopala su samo loptice:** po jedna tamna facetirana kuglica ispod tijela. Nema nogu, gležnjeva, čizama, potplata ni krznenih manžeta.
- **Loptice lete:** ruke i stopala su odvojeni otoci s vidljivim razmakom od tijela. Tijelo i glava miruju (Rayman princip).
- **Glava je jedini promjenjivi dio:** na izričit zahtjev korisnika varijanta može imati kosu (npr. sijedu), brkove (npr. crne), drugačiju bradu ili je bez brade, naočale ili bez njih, drugačiju boju obrva. Tijelo, loptice, kocka i proporcije se pritom **ne diraju**.
- **Zadani (base) Santa Coder:** ćelav, gusta smeđa brada, **bez brkova**, kvadratne naočale, bez kape.
- **Bočni šiljci / „rogovi” na bradi** su zabranjeni svim varijantama.
- **Zabranjeno svim varijantama bez izričitog odobrenja:** kapa, ruke, noge, prsti, čizme, plašt, rep, krila, oružje i rekviziti (laptop, šalica, torba, mobitel…). Kapa za sada nije odobrena ni za jednu varijantu.
- **Ravno sjenčanje (flat shading):** svaki facet mora biti vidljiv. Nema smooth shadinga, subdivision surfacea ni zaobljenih bevela.
- **Bez tekstura:** samo flat boje kroz Principled BSDF. Maksimalno **8 materijala** po liku.

### Budžet poligona
| Dio | Tris |
| --- | --- |
| **Ukupno po liku** | **350–600** (Base Santa Coder: **454**, Gray varijanta: **400**, Fade varijanta: **436**, Light varijanta: **436**) |
| Fiksni dio: glava (iko sfera, subdiv 2) | 80 |
| Fiksni dio: nos (iko sfera, subdiv 1) | 20 |
| Fiksni dio: oči (2 oktaedra) + obrve (2 kutije) | 16 + 24 |
| Fiksni dio: tijelo (kocka + 5 ravnih slojeva) | 72 |
| Fiksni dio: ruke + stopala (4 loptice, subdiv 1) | 80 |
| Base: brada | 62 |
| Base: naočale (2 okvira + most + 2 kraka) | 100 |
| Gray: sijeda kosa (kapa 60 + skrivena zatvarajuća lepeza 12) | 72 |
| Gray: quiff | 12 |
| Gray: brkovi (2 klina) | 24 |
| Fade: tamni top (60 + 12 skrivene zatvarajuće lepeze) | 72 |
| Fade: fade kapa (24 vidljivih + 24 skrivenih) | 48 |
| Fade: quiff + drugi tuft (2 klina) | 24 |
| Light: ista geometrija kao Fade, samo svijetlije boje kose | 436 ukupno |

### Paleta i sjenčanje
Topli, sunčani, prigušeni tonovi u duhu priložene low-poly canyon style slike (topli kamen, drvo, prigušena božićna crvena). Bez neona i bez plastičnog sjaja.

| Materijal | Hex | Roughness | Metallic | Upotreba |
| --- | --- | --- | --- | --- |
| `M_CoatRed` | `#A9272C` | 0.82 | 0.00 | kocka kaputa |
| `M_FurCream` | `#EDE4D5` | 0.92 | 0.00 | rub kaputa, ovratnik, ruke-loptice |
| `M_BeardBrown` | `#6D4325` | 0.86 | 0.00 | brada (Base) i obrve (Base, Gray) |
| `M_SkinWarm` | `#D49B75` | 0.76 | 0.00 | glava |
| `M_NoseRose` | `#C36C56` | 0.76 | 0.00 | nos |
| `M_Charcoal` | `#241F1C` | 0.62 | 0.00 | remen, stopala-loptice, oči (Gray, Fade), brkovi (Gray), naočale (Base) |
| `M_Brass` | `#D2A045` | 0.36 | 0.55 | kopča remena |
| `M_EyeBlack` | `#14110F` | 0.30 | 0.00 | oči (samo Base) |
| `M_HairGray` | `#9A9691` | 0.86 | 0.00 | sijeda kosa (samo Gray; zamjenjuje `M_EyeBlack`) |
| `M_HairDark` | `#3D2B22` | 0.82 | 0.00 | tamni top kose i obrve (samo Fade) |
| `M_HairFade` | `#8E7767` | 0.90 | 0.00 | kratke fade strane i zatiljak (samo Fade) |
| `M_HairLight` | `#9C7752` | 0.82 | 0.00 | svijetlosmeđi top kose i obrve (samo Light) |
| `M_HairFadeLight` | `#C6AE95` | 0.90 | 0.00 | svijetle fade strane i zatiljak (samo Light) |

Svaka varijanta koristi **točno 8 materijala**:

- **Base:** `M_CoatRed`, `M_FurCream`, `M_BeardBrown`, `M_SkinWarm`, `M_NoseRose`, `M_Charcoal`, `M_Brass`, `M_EyeBlack`
- **Gray:** isto bez `M_EyeBlack`, uz `M_HairGray` (oči i brkovi su u `M_Charcoal`)
- **Fade:** `M_CoatRed`, `M_FurCream`, `M_SkinWarm`, `M_NoseRose`, `M_Charcoal`, `M_Brass`, `M_HairDark`, `M_HairFade`
- **Light:** `M_CoatRed`, `M_FurCream`, `M_SkinWarm`, `M_NoseRose`, `M_Charcoal`, `M_Brass`, `M_HairLight`, `M_HairFadeLight`

---

## 2. Santa Coder — base identitet i odobrene odluke

- **Glava:** ćelava, bez kape i bez kose. Naočale su kvadratni crni okviri (`#241F1C`) sa smeđim obrvama iznad; oči su crni dijamanti; nos je krupna facetirana kuglica.
- **Brada:** smeđa (`#6D4325`), šiljasta prema dolje, bez brkova i bez bočnih „rogova”. Skraćena je tako da ne prekriva remen i kopču na sićušnom tijelu.
- **Tijelo:** crvena kocka 0.36 × 0.27 × 0.36 m s bijelim donjim rubom, crnim remenom, mesinganom kopčom i malim bijelim ovratnikom.
- **Ruke:** bijele facetirane loptice, radijus 0.068 m, slobodno lebde lijevo i desno od kocke.
- **Stopala:** tamne facetirane loptice, radijus **0.096 m**, donji rub im je točno na z = 0.
- **Rekviziti:** nema ih — laptop i šalica su uklonjeni.
- **Dimenzije:** visina 1.592 m, širina 0.899 m, dubina 1.011 m. Origin je na tlu između stopala; u Blenderu lik gleda prema **−Y**.
- **Mesh:** 454 trokuta, 267 vrhova, 8 materijala. **Rig:** 7 kostiju, rigidne težine 1.0.

---

## 3. Santa Coder Gray — odobrena head-only varijanta

Odobreno pravilo: **mijenja se samo glava**. Tijelo, ruke-loptice, stopala-loptice, kocka, proporcije i rig su identični Base liku.

![Gray varijanta — 3/4](previews/gray_threequarter.png)

- **Sijeda kosa:** facetirana kapa preko tjemena, čela, sljepoočnica i zatiljka + široki „quiff” koji se njiše na likovu lijevu stranu. Materijal `M_HairGray` (`#9A9691`), 72 + 12 = 84 tris. Kapa je zatvorena skrivenom lepezom unutar glave tako da je mesh vodonepropustan (0 non-manifold rubova).
- **Crni brkovi:** dva klinasta „handlebar” brka ispod nosa, `M_Charcoal` (`#241F1C`), 24 tris.
- **Bez naočala:** okviri, most i krakovi su uklonjeni (−100 tris). Oči su i dalje crni dijamanti, sada u `M_Charcoal`.
- **Bez brade:** smeđa brada je uklonjena (−62 tris); donje lice je gola koža, a bijeli ovratnik sjedi ispod velike brade.
- **Obrve:** ostaju smeđe (`M_BeardBrown`), nos `M_NoseRose`.
- **Tijelo:** nepromijenjeno — crvena kocka, bijeli donji rub, crni remen, mesingana kopča, bijeli ovratnik, bijele loptice ruku (r = 0.068) i tamne loptice stopala (r = 0.096).
- **Dimenzije:** visina 1.741 m, širina 1.004 m, dubina 1.071 m (quiff je najviša točka). Origin na tlu između stopala; u Blenderu gleda prema −Y.
- **Mesh:** 1 objekt `SantaCoder` / `SantaCoder_Mesh`, **400 trokuta**, **240 vrhova**, 400 lica, 0 n-gona, 0 non-manifold rubova, 0 loose vrhova. 8 materijala: `M_CoatRed`, `M_FurCream`, `M_Charcoal`, `M_Brass`, `M_SkinWarm`, `M_NoseRose`, `M_HairGray`, `M_BeardBrown`.
- **Rig:** `SantaCoder_Rig`, iste 7 kosti i ista hijerarhija; rigidne težine: `Body` 48, `Head` 144, `Hand.L/R` 12 svaki, `Foot.L/R` 12 svaki.
- **Export:** `santa_coder_gray.glb` i `santa_coder_gray.fbx` (samo mesh + rig, Y-up). Round-trip validacija: 1 mesh, 1 armatura, 400 tris, 8 materijala, `UVMap`, 7 kostiju, dimenzije 1.004 × 1.071 × 1.741 m. GLB pri importu ima 1068 vrhova zbog flat-normal razdvajanja; FBX ima 240 vrhova.

---

## 4. Santa Coder Fade — odobrena head-only varijanta

Odobreno pravilo: **mijenja se samo glava**. Tijelo, ruke-loptice, stopala-loptice, kocka, proporcije i rig identični su Base liku. Referenca: normalna muška frizura — duži tamni top s volumenom, kratke „fade” strane i zatiljak, čisto obrijano lice.

![Fade varijanta — 3/4](previews/fade_threequarter.png)

- **Fade kapa (kratke strane i zatiljak):** kratka kosa koja se spušta od linije ispod topa preko sljepoočnica do iznad uha i niz zatiljak, `M_HairFade` (`#8E7767`), 48 tris (24 vidljivih + skrivena zatvaranja radi vodonepropusnosti).
- **Tamni top:** duža kosa na vrhu s visokom linijom na sljepoočnicama i stražnjoj strani glave, `M_HairDark` (`#3D2B22`), 72 tris (60 vidljivih + 12 skrivenih).
- **Tekstura topa:** brushed-up quiff + manji tuft iza njega, `M_HairDark`, 12 + 12 tris.
- **Bez brade, bez brkova, bez naočala:** donje lice je gola koža; oči su crni dijamanti u `M_Charcoal`; obrve su tamne, u `M_HairDark`; nos je `M_NoseRose`.
- **Tijelo:** nepromijenjeno — crvena kocka, bijeli donji rub, crni remen, mesingana kopča, bijeli ovratnik, bijele loptice ruku (r = 0.068) i tamne loptice stopala (r = 0.096).
- **Dimenzije:** visina 1.772 m, širina 1.006 m, dubina 1.052 m (quiff je najviša točka). Origin na tlu između stopala; u Blenderu gleda prema −Y.
- **Mesh:** 1 objekt `SantaCoder` / `SantaCoder_Mesh`, **436 trokuta**, **257 vrhova**, 436 lica, 0 n-gona, 0 non-manifold rubova, 0 loose vrhova. 8 materijala: `M_CoatRed`, `M_FurCream`, `M_Charcoal`, `M_Brass`, `M_SkinWarm`, `M_NoseRose`, `M_HairFade`, `M_HairDark`.
- **Rig:** `SantaCoder_Rig`, iste 7 kosti i ista hijerarhija; rigidne težine: `Body` 48, `Head` 161, `Hand.L/R` 12 svaki, `Foot.L/R` 12 svaki.
- **Export:** `santa_coder_fade.glb` i `santa_coder_fade.fbx` (samo mesh + rig, Y-up). Round-trip validacija: 1 mesh, 1 armatura, 436 tris, 8 materijala, `UVMap`, 7 kostiju, dimenzije 1.006 × 1.052 × 1.772 m. GLB pri importu ima 1188 vrhova zbog flat-normal razdvajanja; FBX ima 257 vrhova.

---

## 5. Santa Coder Light — odobrena head-only varijanta

Ista geometrija i isti lik kao Fade, samo sa **svijetlijom kosom**. Mijenja se samo glava (boje kose i obrva); tijelo, loptice, kocka, proporcije i rig identični su Base liku.

![Light varijanta — 3/4](previews/light_threequarter.png)

- **Top kose (sada svijetlosmeđi):** `M_HairLight` (`#9C7752`), 72 tris; obrve su također u `M_HairLight`.
- **Fade kapa (sada svijetlija):** `M_HairFadeLight` (`#C6AE95`), 48 tris.
- **Quiff + drugi tuft:** `M_HairLight`, 12 + 12 tris.
- **Lice:** bez brade, bez brkova, bez naočala; oči su crni dijamanti u `M_Charcoal`; nos `M_NoseRose`.
- **Tijelo:** nepromijenjeno — crvena kocka, bijeli rub/ovratnik, crni remen, mesingana kopča, bijele loptice ruku (r = 0.068) i tamne loptice stopala (r = 0.096).
- **Dimenzije:** visina 1.772 m, širina 1.006 m, dubina 1.052 m. Origin na tlu između stopala; u Blenderu gleda prema −Y.
- **Mesh:** 1 objekt `SantaCoder` / `SantaCoder_Mesh`, **436 trokuta**, **257 vrhova**, 436 lica, 0 n-gona, 0 non-manifold rubova, 0 loose vrhova. 8 materijala: `M_CoatRed`, `M_FurCream`, `M_Charcoal`, `M_Brass`, `M_SkinWarm`, `M_NoseRose`, `M_HairFadeLight`, `M_HairLight`.
- **Rig:** `SantaCoder_Rig`, iste 7 kosti; rigidne težine: `Body` 48, `Head` 161, `Hand.L/R` 12 svaki, `Foot.L/R` 12 svaki.
- **Export:** `santa_coder_light.glb` i `santa_coder_light.fbx` (samo mesh + rig, Y-up). Round-trip validacija: 1 mesh, 1 armatura, 436 tris, 8 materijala, `UVMap`, 7 kostiju, dimenzije 1.006 × 1.052 × 1.772 m. GLB pri importu ima 1188 vrhova (flat-normal split); FBX ima 257 vrhova.

---

## 6. Tehnikalije i game-ready podaci (Base)

- **Mesh:** jedan objekt `SantaCoder` / mesh `SantaCoder_Mesh`, **454 trokuta**, **267 vrhova**, 454 lica, 0 n-gona, 0 non-manifold rubova, 0 loose vrhova.
- **Materijali:** 8 flat materijala (tablica gore), svi bez tekstura; `UVMap` postoji (Smart UV Project) za buduće teksture.
- **Rig:** `SantaCoder_Rig`, 7 kostiju:

```text
Root
└── Body
    ├── Head
    ├── Hand.L
    ├── Hand.R
    ├── Foot.L
    └── Foot.R
```

- **Skinning:** svaki otok (glava + lice, tijelo, svaka loptica) ima **rigidnu težinu 1.0 na točno jednoj kosti**. Nema podijeljenih vrhova između dijelova, pa nema rastezanja, kolapsa ni štipanja. `Body` pomiče cijelu lutku, a pojedine kosti pomiču svoj otok.
- **Testovi:** programski rigidni deform test i tri renderirane poze — vidi [previews/final_rig_poses.png](previews/final_rig_poses.png) (Base), [previews/gray_rig_poses.png](previews/gray_rig_poses.png) (Gray), [previews/fade_rig_poses.png](previews/fade_rig_poses.png) (Fade) i [previews/light_rig_poses.png](previews/light_rig_poses.png) (Light).
- **Export (Base):** `santa_coder.glb` (glTF 2.0, Y-up, skin + 8 materijala, 454 tris) i `santa_coder.fbx` (Y-up, armature + mesh, 454 tris). U export ide samo lik — bez svjetala, kamera i pozadine.
- **Validacija (Base):** GLB i FBX su ponovno uvezeni u čisti Blender; oba imaju 1 mesh, 1 armaturu, 454 tris, 8 materijala, `UVMap`, 7 kostiju i dimenzije 0.899 × 1.011 × 1.592 m. Rezultati su u [export_validation.json](export_validation.json).

![Base rig test — tri poze](previews/final_rig_poses.png)

![Gray rig test — tri poze](previews/gray_rig_poses.png)

![Fade rig test — tri poze](previews/fade_rig_poses.png)

![Light rig test — tri poze](previews/light_rig_poses.png)

---

## 7. Datoteke

### Base — Santa Coder
| Datoteka | Opis |
| --- | --- |
| [santa_coder_final.blend](santa_coder_final.blend) | finalni Blender file: mesh + rig |
| [santa_coder.glb](santa_coder.glb) | glTF 2.0 binarni export za game engine |
| [santa_coder.fbx](santa_coder.fbx) | FBX export s armaturom |
| [export_validation.json](export_validation.json) | rezultati round-trip validacije GLB/FBX |
| [santa_coder_silhouette.blend](santa_coder_silhouette.blend) | međukorak: odobrena silueta prije finala |
| [previews/final_turnaround.png](previews/final_turnaround.png) | front, 3/4, side, back + čiste siluete |
| [previews/final_rig_poses.png](previews/final_rig_poses.png) | dokaz rigidnog riga |

### Gray varijanta
| Datoteka | Opis |
| --- | --- |
| [santa_coder_gray_final.blend](santa_coder_gray_final.blend) | finalni Gray Blender file: mesh + rig |
| [santa_coder_gray.glb](santa_coder_gray.glb) | glTF 2.0 export Gray varijante |
| [santa_coder_gray.fbx](santa_coder_gray.fbx) | FBX export Gray varijante |
| [export_validation_gray.json](export_validation_gray.json) | round-trip validacija Gray exporta |
| [santa_coder_gray_silhouette.blend](santa_coder_gray_silhouette.blend) | međukorak: Gray silueta prije finala |
| [previews/gray_turnaround.png](previews/gray_turnaround.png) | Gray turnaround + čiste siluete |
| [previews/gray_rig_poses.png](previews/gray_rig_poses.png) | Gray rig test |

### Fade varijanta
| Datoteka | Opis |
| --- | --- |
| [santa_coder_fade_final.blend](santa_coder_fade_final.blend) | finalni Fade Blender file: mesh + rig |
| [santa_coder_fade.glb](santa_coder_fade.glb) | glTF 2.0 export Fade varijante |
| [santa_coder_fade.fbx](santa_coder_fade.fbx) | FBX export Fade varijante |
| [export_validation_fade.json](export_validation_fade.json) | round-trip validacija Fade exporta |
| [santa_coder_fade_silhouette.blend](santa_coder_fade_silhouette.blend) | međukorak: Fade silueta prije finala |
| [previews/fade_turnaround.png](previews/fade_turnaround.png) | Fade turnaround + čiste siluete |
| [previews/fade_rig_poses.png](previews/fade_rig_poses.png) | Fade rig test |

### Light varijanta
| Datoteka | Opis |
| --- | --- |
| [santa_coder_light_final.blend](santa_coder_light_final.blend) | finalni Light Blender file: mesh + rig |
| [santa_coder_light.glb](santa_coder_light.glb) | glTF 2.0 export Light varijante |
| [santa_coder_light.fbx](santa_coder_light.fbx) | FBX export Light varijante |
| [export_validation_light.json](export_validation_light.json) | round-trip validacija Light exporta |
| [santa_coder_light_silhouette.blend](santa_coder_light_silhouette.blend) | međukorak: Light silueta prije finala |
| [previews/light_turnaround.png](previews/light_turnaround.png) | Light turnaround + čiste siluete |
| [previews/light_rig_poses.png](previews/light_rig_poses.png) | Light rig test |
| [scripts/](scripts/) | generator, finalizacija, export i validacija (u ovoj grani grade Light varijantu) |

---

## 8. Proces rada na liku (obavezno)

1. **Silueta (blockout):** proporcije, glava, kocka, loptice, odabrana kosa/brada/brkovi/naočale. Bez finalnih materijala, UV-a, riga i exporta.
2. **Odobrenje siluete:** korisniku se pokažu **front, 3/4, side, back i čista silueta** (jedan Workbench sheet je dovoljan — bez look-deva i bez suvišnih rendera). Čeka se izričita potvrda („odobravam”, „to mi daj”, „može proći” i sl.). Šutnja ili „nastavi” nije odobrenje.
3. **Final:** flat materijali, UV, čišćenje topologije, triangulacija, rig, test poza, export i validacija.
4. Svaka promjena siluete ili glave (npr. uklanjanje brkova, dodavanje kose, veće loptice) vraća lik na korak 2 — pokaži nove poglede i traži potvrdu.
5. **Varijante:** mijenja se samo glava; tijelo i loptice se kopiraju bez izmjena. Nazivi datoteka varijante imaju sufiks (npr. `_gray`, `_fade`, `_light`), a Base datoteke se ne prepisuju.
6. Ako korisnik odobri novo pravilo, **prvo ažuriraj ovaj README**, pa tek onda lik.

### Skripte (u grani `santa-coder-light` grade Light varijantu)
```text
scripts/build_silhouette.py       # sastavi dijelove siluete (Light glava + zajedničko tijelo)
scripts/finalize_character.py     # finalni materijali, join, UV, rig, rigidne težine
scripts/render_final_workbench.py # turnaround + siluete + test poze (Workbench)
scripts/compose_final_sheets.py   # light_turnaround.png + light_rig_poses.png
scripts/export_character.py       # GLB + FBX (samo mesh + rig)
scripts/validate_exports_live.py  # round-trip validacija exporta
```

---

## 9. Reference

- **Style slika:** korisnikova low-poly canyon scena (topli kamen, facetirani oblici, mekano sunčevo svjetlo, prigušene pastelne boje). Paleta i pravila gore definirana su prema njoj.
- **Kontrolni lik:** Santa Coder. Svaki novi lik mora uz njega izgledati kao da pripada istoj obitelji.
- **Odobrene varijante:** Base Santa Coder; Santa Coder Gray (sijeda kosa, crni brkovi, bez naočala, bez brade); Santa Coder Fade (muška frizura: tamni top + fade strane, bez brade, brkova i naočala); Santa Coder Light (ista frizura sa svijetlijom kosom, bez brade, brkova i naočala).
