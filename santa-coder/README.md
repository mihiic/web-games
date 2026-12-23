# Santa Coder — lik i obvezni style guide

> **PRAVILO PROJEKTA:** svi budući likovi u `web-games` projektu **MORAJU** izgledati po pravilima iz ovog README-a. Ovo nije inspiracija nego standard. Ako lik odstupa, nije gotov. Odstupanje je dopušteno samo ako ga korisnik izričito zatraži — tada se pravilo ovdje ažurira.

![Santa Coder — finalni turnaround](previews/final_turnaround.png)

![Santa Coder — 3/4 pogled](previews/final_threequarter.png)

**Santa Coder** je Rayman-style chibi programer u božićnom odijelu: ogromna ćelava glava, smeđa brada, uokvirene naočale, sićušno crveno kockasto tijelo, leteće loptice umjesto ruku i stopala. Nema kape, kose, brkova, ruku, nogu ni rekvizita.

---

## 1. Obavezna pravila za SVE buduće likove

### Silueta i proporcije — „#1” chibi
- **Glava je ogromna:** dominira likom, približno 55 % ukupne visine (s bradom vizualno ~65 %), široka oko 2,5× od tijela. Oblik: facetirana kugla (iko sfera).
- **Tijelo je sićušna kocka:** ravan box, bez zaobljenja i bez lathe profila. Rubovi odjeće, remen, kopča i ovratnik su ravni „flush” slojevi na kocki.
- **Ruke su samo loptice:** po jedna facetirana kuglica sa svake strane tijela. Nema ruku, ramena, zglobova, prstiju, rukavica ni manšeta.
- **Stopala su samo loptice:** po jedna tamna facetirana kuglica ispod tijela. Nema nogu, gležnjeva, čizama, potplata ni krznenih manžeta.
- **Loptice lete:** ruke i stopala su odvojeni otoci s vidljivim razmakom od tijela. Tijelo i glava miruju (Rayman princip).
- **Lice:** velika ćelava glava, krupne uokvirene naočale, velik nos, gusta brada. **Bez brkova** i **bez bočnih šiljaka / „rogova” na bradi**.
- **Zabranjeno bez izričitog odobrenja:** kapa, kosa, brkovi, bočni šiljci na bradi, ruke, noge, prsti, čizme, plašt, rep, krila, oružje i rekviziti (laptop, šalica, torba, mobitel…).
- **Ravno sjenčanje (flat shading):** svaki facet mora biti vidljiv. Nema smooth shadinga, subdivision surfacea ni zaobljenih bevela.
- **Bez tekstura:** samo flat boje kroz Principled BSDF. Maksimalno **8 materijala** po liku.

### Budžet poligona
| Dio | Cilj |
| --- | --- |
| **Ukupno po liku** | **400–600 trokuta** (Santa Coder: **454**) |
| Glava (iko sfera, subdiv 2) | 80 tris |
| Nos (iko sfera, subdiv 1) | 20 tris |
| Brada | ~60 tris |
| Naočale (2 okvira + most + 2 kraka) | 100 tris |
| Oči (2 oktaedra) + obrve (2 kutije) | 40 tris |
| Tijelo: kocka + 5 ravnih slojeva | 72 tris |
| Ruke + stopala (4 loptice, subdiv 1) | 80 tris |

### Paleta i sjenčanje
Topli, sunčani, prigušeni tonovi u duhu priložene low-poly canyon style slike (topli kamen, drvo, prigušena božićna crvena). Bez neona i bez plastičnog sjaja.

| Materijal | Hex | Roughness | Metallic | Upotreba |
| --- | --- | --- | --- | --- |
| `M_CoatRed` | `#A9272C` | 0.82 | 0.00 | kocka kaputa |
| `M_FurCream` | `#EDE4D5` | 0.92 | 0.00 | rub kaputa, ovratnik, ruke-loptice |
| `M_BeardBrown` | `#6D4325` | 0.86 | 0.00 | brada, obrve |
| `M_SkinWarm` | `#D49B75` | 0.76 | 0.00 | glava |
| `M_NoseRose` | `#C36C56` | 0.76 | 0.00 | nos |
| `M_Charcoal` | `#241F1C` | 0.62 | 0.00 | naočale, remen, stopala-loptice |
| `M_Brass` | `#D2A045` | 0.36 | 0.55 | kopča remena |
| `M_EyeBlack` | `#14110F` | 0.30 | 0.00 | oči |

---

## 2. Santa Coder — identitet i odobrene odluke

- **Glava:** ćelava, bez kape i bez kose. Naočale su kvadratni crni okviri (`#241F1C`) sa smeđim obrvama iznad; oči su crni dijamanti; nos je krupna facetirana kuglica.
- **Brada:** smeđa (`#6D4325`), šiljasta prema dolje, bez brkova i bez bočnih „rogova”. Skraćena je tako da ne prekriva remen i kopču na sićušnom tijelu.
- **Tijelo:** crvena kocka 0.36 × 0.27 × 0.36 m s bijelim donjim rubom, crnim remenom, mesinganom kopčom i malim bijelim ovratnikom.
- **Ruke:** bijele facetirane loptice, radijus 0.068 m, slobodno lebde lijevo i desno od kocke.
- **Stopala:** tamne facetirane loptice, radijus **0.096 m** (malo povećane na korisnikov zahtjev), donji rub im je točno na z = 0.
- **Rekviziti:** nema ih — laptop i šalica su uklonjeni.
- **Dimenzije:** visina 1.592 m, širina 0.899 m, dubina 1.011 m. Origin je na tlu između stopala; u Blenderu lik gleda prema **−Y**.

---

## 3. Tehnikalije i game-ready podaci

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
- **Testovi:** programski rigidni deform test (podizanje `Hand.L` + zakretanje `Head`) i tri renderirane poze — vidi [final_rig_poses.png](previews/final_rig_poses.png).
- **Export:** `santa_coder.glb` (glTF 2.0, Y-up, skin + 8 materijala, 454 tris) i `santa_coder.fbx` (Y-up, armature + mesh, 454 tris). U export ide samo lik — bez svjetala, kamera i pozadine.
- **Validacija:** GLB i FBX su ponovno uvezeni u čisti Blender; oba imaju 1 mesh, 1 armaturu, 454 tris, 8 materijala, `UVMap`, 7 kostiju i dimenzije 0.899 × 1.011 × 1.592 m. Rezultati su u [export_validation.json](export_validation.json). (GLB pri importu ima 1102 vrha jer flat-shading normale razdvajaju vrhove po licima; broj trokuta ostaje 454.)

![Rig test — tri poze](previews/final_rig_poses.png)

---

## 4. Datoteke

| Datoteka | Opis |
| --- | --- |
| [santa_coder_final.blend](santa_coder_final.blend) | finalni Blender file: mesh + rig, spreman za dalje |
| [santa_coder.glb](santa_coder.glb) | glTF 2.0 binarni export za game engine |
| [santa_coder.fbx](santa_coder.fbx) | FBX export s armaturom |
| [export_validation.json](export_validation.json) | rezultati round-trip validacije GLB/FBX |
| [santa_coder_silhouette.blend](santa_coder_silhouette.blend) | međukorak: odobrena silueta prije finala |
| [previews/final_turnaround.png](previews/final_turnaround.png) | front, 3/4, side, back + čiste siluete |
| [previews/final_rig_poses.png](previews/final_rig_poses.png) | dokaz rigidnog riga |
| [scripts/](scripts/) | generator, finalizacija, export i validacija |

---

## 5. Proces rada na liku (obavezno)

1. **Silueta (blockout):** proporcije, glava, kocka, loptice, brada, naočale. Bez finalnih materijala, UV-a, riga i exporta.
2. **Odobrenje siluete:** korisniku se pokažu **front, 3/4, side, back i čista silueta**. Čeka se izričita potvrda („odobravam”, „to mi daj” i sl.). Šutnja ili „nastavi” nije odobrenje.
3. **Final:** flat materijali, UV, čišćenje topologije, triangulacija, rig, test poza, export i validacija.
4. Svaka promjena siluete (npr. nova veličina glave, uklanjanje brkova, veće loptice) vraća lik na korak 2 — pokaži nove poglede i traži potvrdu.
5. Ako korisnik odobri novo pravilo, **prvo ažuriraj ovaj README**, pa tek onda lik.

### Skripte
```text
scripts/build_silhouette.py       # sastavi dijelove siluete (odobreni dizajn)
scripts/finalize_character.py     # finalni materijali, join, UV, rig, rigidne težine
scripts/render_final_workbench.py # turnaround + siluete + test poze (Workbench)
scripts/compose_final_sheets.py   # final_turnaround.png + final_rig_poses.png
scripts/export_character.py       # GLB + FBX (samo mesh + rig)
scripts/validate_exports_live.py  # round-trip validacija exporta
```

---

## 6. Reference

- **Style slika:** korisnikova low-poly canyon scena (topli kamen, facetirani oblici, mekano sunčevo svjetlo, prigušene pastelne boje). Paleta i pravila gore definirana su prema njoj.
- **Kontrolni lik:** Santa Coder. Svaki novi lik mora uz njega izgledati kao da pripada istoj obitelji.
