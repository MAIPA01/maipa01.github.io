# MAIPA — portfolio

Strona: https://maipa01.github.io

Czysty HTML/CSS/JS — **bez kroku budowania**. Cała treść jest w plikach JSON w `data/`.
Zmieniasz JSON → commit → po ~1 minucie zmiana jest na stronie (odśwież z Ctrl+F5).

## Strony
| Adres | Co to jest |
|---|---|
| `index.html` | strona główna |
| `project.html?id=<id>` | **strona projektu** — jeden szablon dla wszystkich projektów, generuje się z `data/projects.json` |
| `team.html?id=<id>` | **strona zespołu** — logo, opis, członkowie z rolami i projekty zespołu (`data/teams.json`) |
| `404.html` | „nie znaleziono” — GitHub Pages pokazuje ją sam dla każdego złego adresu |
| `finale.html` | **„Portfolio ukończone!”** — odblokowuje się po przejściu wszystkich poziomów trybu gry (bez tego → 404) |

Nagłówek, stopka, tryb dzień/noc, wybór języka i tryb gry działają na każdej stronie (`js/core/`).

## Gdzie co edytować
| Plik | Co zawiera |
|---|---|
| `data/profile.json` | imię, role w hero, „O mnie”, statystyki, karty umiejętności, **narzędzia**, **języki**, **hobby**, prawa autorskie w stopce |
| `data/timeline.json` | **edukacja i doświadczenie** → sekcja „Droga” (roadmapa) |
| `data/projects.json` | projekty (gry, silniki, biblioteki, aplikacje, **modele 3D**) + kategorie |
| `data/teams.json` | zespoły: nazwa, logo, opis, członkowie (id osób), linki |
| `data/people.json` | osoby: imię i nazwisko, linki (GitHub, itch…), `"me": true` przy Tobie |
| `data/characters.json` | karty postaci (pozy, opis, model VRM/GLB) |
| `data/socials.json` | kontakty i social media |
| `data/game.json` | tryb gry: **grywalne postacie**, **easter eggi**, fizyka, platformy, auto i garaż |
| `data/i18n/*.json` | tłumaczenia interfejsu (menu, przyciski, tytuły sekcji, teksty gry) |

Ogólne zasady: każdy tekst może być zwykłym napisem albo `{"en": "...", "pl": "..."}`;
`"hidden": true` chowa element bez kasowania; link z pustym `"url"` jest ukryty.
`"draft": true` (szkic) — element widać **tylko lokalnie** (`localhost`) z żółtą przerywaną ramką i etykietą DRAFT,
a na prawdziwej stronie go nie ma. Tak oznaczyłem wpisy, których nie znałem (daty studiów, IDE…) — popraw je i usuń `"draft"`.

### Podpowiedzi w VS Code (schematy JSON)
Każdy plik w `data/` ma na górze `"$schema"` (plus `.vscode/settings.json`), więc VS Code:
podpowiada nazwy pól (**Ctrl+Spacja**), dozwolone wartości (np. `category`, `type` linku), pokazuje opis pola po najechaniu
i podkreśla literówki. Schematy są w `schemas/`.

Sprawdzenie wszystkiego naraz (pola, id zespołów/osób/projektów, czy pliki obrazków istnieją):
```
pip install jsonschema referencing
python tools/validate-data.py
```

### Długie teksty
Pola z Markdownem (`description`, `sections[].body`, opis zespołu) można pisać na trzy sposoby:
```jsonc
"description": { "en": "Jeden długi napis…", "pl": "…" }
"description": {                                   // tablica krótkich linii — najwygodniej w JSON
  "en": ["Pierwsze zdanie akapitu,", "ciąg dalszy tego samego akapitu.", "", "Nowy akapit.", "- punkt listy"],
  "pl": ["…"]
}
"description": { "en": { "file": "content/margs.en.md" }, "pl": { "file": "content/margs.pl.md" } }   // osobny plik .md
```
W tablicy pojedyncze przejście do nowej linii to spacja (ten sam akapit), pusta linia `""` zaczyna nowy akapit,
a linia zakończona dwiema spacjami albo `\` wymusza złamanie wiersza.

## Projekty (`data/projects.json`)
`"listed": false` — strona projektu działa (`project.html?id=…`), ale projektu nie ma w żadnej liście ani w grze (np. strona pracy dyplomowej).
`"draft": true` — projekt widać tylko lokalnie.

Jeden wpis = karta na stronie głównej + własna podstrona `project.html?id=...`.

```jsonc
{
  "id": "destiny-painter",                 // adres podstrony: project.html?id=destiny-painter (małe litery, myślniki)
  "title": "Destiny Painter",
  "category": "game",                      // game | engine | library | app | model  (lista w "categories")
  "featured": true,                        // na początek listy + czerwony badge
  "year": "2025",
  "icon": "images/projects/destiny-painter-icon.webp",
  "iconFit": "contain",                    // "contain" = cała ikona (kwadratowe ikony), "cover" = wypełnij kartę
  "banner": "images/projects/destiny-painter-banner.webp",   // opcjonalny: tło nagłówka podstrony i obrazek na karcie
  "cardImage": "icon",                     // opcjonalnie: na karcie pokaż ikonę zamiast bannera
  "summary":     { "en": "Krótki opis — karta i nagłówek.", "pl": "..." },
  "description": { "en": "Długi opis — **Markdown**.",      "pl": "..." },
  "tags": ["Unity", "C#"],
  "links": [
    { "type": "itch", "url": "https://..." },
    { "type": "youtube", "label": "Trailer", "url": "https://youtu.be/..." }
  ],

  "gallery": [                             // zrzuty ekranu / rendery / zdjęcia
    { "src": "images/projects/dp/shot1.webp", "caption": { "en": "Main menu", "pl": "Menu" } },
    { "caption": "Camera 1", "variants": [ // kilka wersji jednego obrazka (przyciski na obrazku)
        { "label": { "en": "Day", "pl": "Dzień" }, "src": ".../Day.webp" },
        { "label": { "en": "Night", "pl": "Noc" }, "src": ".../Night.webp" } ] }
  ],
  "galleryTitle": { "en": "Gameplay", "pl": "Rozgrywka" },   // opcjonalnie; domyślnie wg kategorii

  "videos": [ { "url": "https://vimeo.com/123", "title": "Gameplay", "cover": "images/projects/x/cover.webp" } ],
                                           // + automatycznie linki youtube/vimeo z "links" (tam też można dać "cover")

  "webBuild": { "url": "https://.../index.html", "aspect": "16/9" },       // gra w przeglądarce (iframe, ładuje się po kliknięciu)
  // gra z układem w stałych pikselach (np. p5.js createCanvas(windowWidth, windowHeight)):
  // "webBuild": { "url": "...", "width": 1280, "height": 760 }  → renderuje się w 1280×760 i skaluje do bloku

  "model": {                               // model 3D w kilku wersjach — to wciąż JEDEN model
    "variants": [
      { "label": "HighPoly", "src": "models/glock18D/HighPoly.glb" },
      { "label": "250",      "src": "models/glock18D/250.glb.obf" }
    ],
    "cameraOrbit": "30deg 75deg auto", "autoRotate": true
  },

  "sections": [                            // dodatkowe sekcje (np. dla bibliotek: instalacja, przykład użycia)
    { "title": { "en": "Usage", "pl": "Użycie" }, "body": "```cpp\nmargs::Parser p;\n```" }
  ],

  "team": {                                // zespół z data/teams.json + role osób W TYM projekcie
    "id": "drop-table",
    "name": "Drop Table – 1",              // opcjonalnie: inna nazwa tylko w tym projekcie
    "logo": "images/teams/drop-table/logo-1.webp",   // opcjonalnie: inne logo tylko w tym projekcie
    "members": [
      { "person": "patryk-antosik", "role": { "en": "Gameplay programmer", "pl": "Programista rozgrywki" } },
      { "person": "marceli-antosik", "role": { "en": "Art lead", "pl": "Lider artystyczny" } }
    ]
  },
  "whatIDid": [                            // lista: co konkretnie zrobiłem (Markdown w linii dozwolony)
    { "en": "Player movement", "pl": "Poruszanie się postaci" }
  ],

  "related": ["twin2-engine"],              // „Powiązane projekty” na dole podstrony
  "layout": ["play", "videos", "gallery", "about", "sections"]   // opcjonalnie: własna kolejność bloków
}
```

**Typy linków:** `github`, `itch`, `playstore`, `youtube`, `vimeo`, `web`, `download`, `docs`, `vroid`, `play`.
Linki YouTube/Vimeo otwierają się w odtwarzaczu na stronie (bez wychodzenia), a na podstronie projektu są osadzone.

**Układ podstrony zależy od kategorii** (zmienisz go polem `layout`):
- `game` — Zagraj w przeglądarce → Filmy → Zrzuty ekranu → O projekcie → Sekcje
- `model` — Model 3D (z przełącznikiem wersji) → Rendery → O projekcie
- `library` / `engine` / `app` — O projekcie → Sekcje (Markdown, bloki kodu) → Filmy → Galeria

**Okładki filmów:** pole `cover`; bez niego okładka pobiera się sama (YouTube — miniatura filmu, Vimeo — przez publiczne API Vimeo).

**Gry w przeglądarce:** kliknięcie w okno gry daje jej klawiaturę (czerwona ramka) — strzałki, spacja i kółko myszy
nie przewijają wtedy strony, a P nie włącza trybu gry. Kliknięcie gdziekolwiek poza grą (albo Esc) oddaje klawiaturę stronie.
Działa dla gier z każdej domeny (także gdy testujesz lokalnie na `localhost`, a gra jest na `maipa01.github.io`).
Wyłączysz to `"captureKeys": false`.

## Zespoły i osoby
- `data/people.json` — każda osoba raz: `id`, `name`, `links`, opcjonalnie `avatar`, `title`, `"me": true`.
- `data/teams.json` — `id`, `name`, `logo` (puste = pikselowy znak z inicjałami), `banner`, `summary`, `description`, `members` (id osób), `links`,
  `history` — poprzednie nazwy i logo (od najstarszej): `{ "name", "logo", "from", "to", "note" }`. Na stronie zespołu jest z nich sekcja
  „Poprzednie nazwy i logo” z projektami wydanymi pod daną nazwą (projekty, które w `"team"` mają tę nazwę albo to logo).
  Bez `from` / `to` lata biorą się z tych projektów.
- W projekcie podajesz tylko `team.id` i role osób w tym projekcie. Strona zespołu (`team.html?id=…`) sama zbiera
  wszystkie jego projekty i role każdej osoby we wszystkich projektach.

**Markdown w opisach:** `**pogrubienie**`, `*kursywa*`, `` `kod` ``, listy `- `, `1. `, nagłówki `## `, linki `[tekst](url)`,
cytat `> `, bloki kodu ```` ```cpp ... ``` ````. Link do innego projektu: `[Wind Rider](project.html?id=wind-rider)`.

**Kategorie:** w `categories`. `"showInProjects": false` (tak ma `model`) = nie pokazuj w siatce „Projekty”
(modele 3D mają własną sekcję „Modele 3D”).

### Pliki do pobrania i sumy kontrolne
Instalatory trzymaj w `Instalatory/` i dawaj do nich link `"type": "download"`. Na stronie projektu w prawej kolumnie
pojawia się wtedy karta **„Sumy kontrolne”**: SHA-256 i MD5 każdego pliku (z przyciskiem *Kopiuj*), rozmiar i krótka
instrukcja, jak sprawdzić pobrany plik (Windows / macOS / Linux). Po najechaniu na przycisk pobierania widać SHA-256.

Sum nie wpisujesz ręcznie — robi to skrypt (bez dodatkowych pakietów):
```
python tools/checksums.py              # uzupełnia/odświeża "sha256", "md5", "size" w linkach download (pliki z repo)
python tools/checksums.py --remote     # to samo + linki zewnętrzne (np. GitHub Releases — pobiera je, żeby policzyć)
python tools/checksums.py --check      # tylko sprawdza (nic nie zapisuje); kod błędu 1, gdy czegoś brakuje lub jest nieaktualne
python tools/checksums.py plik.exe     # wypisuje sumy dowolnych plików
```
**Po każdej podmianie instalatora uruchom `python tools/checksums.py`** — `tools/validate-data.py` zgłasza błąd,
gdy suma w JSON nie pasuje do pliku w `Instalatory/`, i ostrzeżenie, gdy jej brakuje.
Dla linków zewnętrznych suma jest prawdziwa tylko, dopóki ktoś nie podmieni pliku w wydaniu — wtedy `--remote` jeszcze raz.

## Obrazki
Wrzucaj duże PNG gdzie chcesz, a potem zrób z nich lekkie WebP:
```
pip install pillow
python tools/optimize-images.py images/renders           # cały folder
python tools/optimize-images.py images/projects/x.png    # jeden plik
```
Tworzy `.webp` obok oryginału — w JSON wpisuj ścieżkę do `.webp`.
Rendery z repo: 96 MB PNG → 2,3 MB WebP. Oryginalnych PNG strona już nie używa — możesz je usunąć albo zostawić jako źródła.

## Modele 3D
- **.glb / .gltf** → podgląd `<model-viewer>` (Blender: File → Export → glTF 2.0 → *glTF Binary*; przy dużych włącz *Draco*).
  Dekodery Draco/Meshopt są w `js/vendor/` — skompresowane modele działają bez zewnętrznych serwerów.
- **.vrm** (VRoid Studio) → osobny podgląd three.js + three-vrm: poprawne cieniowanie VRoid, mruganie, „oddech”,
  patrzenie w kamerę. Ładuje się dopiero po kliknięciu „Zobacz w 3D”.
- Wersje jednego modelu (HighPoly / 1500 / LowPoly / cokolwiek): `model.variants` — `label` to dowolny tekst.

### Ochrona modeli przed pobraniem
Szczerze: **nie da się w 100% ochronić pliku, który przeglądarka ma wyświetlić** — do pokazania modelu przeglądarka
musi dostać wszystkie wierzchołki i tekstury, więc zdeterminowana osoba zawsze je wyciągnie (np. z pamięci karty graficznej).
Osobne repo nic nie zmienia (publiczne → ten sam publiczny URL; prywatne → strona nie może go pobrać bez tokenu, a token musiałby być w kodzie).

Co realnie pomaga (od najskuteczniejszego):
1. **Pokazuj wersje „wystawowe”**, nie robocze: niższa rozdzielczość tekstur, bez plików .blend / źródeł, ewentualnie znak wodny na teksturze.
2. **Zaciemnianie plików** (gotowe narzędzie):
   ```
   python tools/obfuscate-model.py models/glock18D/HighPoly.glb     # → HighPoly.glb.obf
   ```
   i w JSON `"src": "models/glock18D/HighPoly.glb.obf"`. Plik `.obf` nie otwiera się w żadnym programie, a strona
   dekoduje go w pamięci. Nie wrzucaj wtedy oryginału do repo. Odstrasza 99% osób („zapisz jako”, link z kodu),
   ale nie jest szyfrowaniem.
   **Czy klucz można trzymać w `.env`?** Nie da się tego zrobić na GitHub Pages: to hosting plików statycznych, bez serwera,
   który mógłby przeczytać `.env`. Wszystko, czego potrzebuje przeglądarka do odkodowania modelu, musi do niej trafić —
   gdyby klucz był w `.env` wrzuconym do repo, strona by go udostępniła; gdyby go nie było w repo, strona nie mogłaby odkodować modeli.
   Zmiana klucza też nic nie daje: dekoder jest w `js/core/viewer3d.js`. Prawdziwa ochrona wymagałaby serwera z logowaniem (np. Cloudflare Workers),
   a i tak to, co trafi do karty graficznej, da się przechwycić.
3. **Licencja** w opisie (np. „© Patryk Antosik — all rights reserved”) — daje Ci podstawę prawną.
4. **Modele VRoid**: na VRoid Hub możesz zablokować pobieranie, ale plik `.vrm` wrzucony do repo GitHub Pages jest publiczny —
   używaj `.vrm.obf`.

## Sekcje „Narzędzia”, „Droga” i „Poza kodem”
- **Narzędzia** (`profile.json` → `toolbox`): grupy z ikoną (`code`, `engine`, `wrench`, `branch`, `brush`…) i listą `items`
  (`name` + opcjonalny `note`, np. wersja języka).
- **Droga** (`data/timeline.json`): `education` i `work` — każdy wpis: `start` / `end` (`"RRRR-MM"`, brak `end` = obecnie),
  `title`, `place`, `location`, `description`, `url`, a dla studiów także `specialization` (specjalizacja), `grade` (ocena końcowa)
  i `thesis` (praca dyplomowa). Strona sama układa wszystko po dacie na jednej drodze: edukacja po lewej, praca po prawej
  (na telefonie jedna kolumna).
  ```jsonc
  "specialization": { "en": "Game development", "pl": "Tworzenie gier" },
  "thesis": {
    "title": { "en": "…", "pl": "…" },   // temat pracy
    "project": "thesis-bsc"             // strona z opisem i zdjęciami = zwykły projekt w data/projects.json…
    // "url": "https://…"               // …albo zewnętrzny link (PDF, repozytorium)
  }
  ```
  Strona pracy to zwykły projekt (opis, sekcje, galeria, wideo, linki) z `"listed": false` — wtedy nie ma go w siatce projektów,
  w modelach 3D ani w poziomach gry, a przycisk „wróć” prowadzi do sekcji „Droga”. Przykład: `thesis-bsc` (szkic, widoczny tylko lokalnie).
- **Poza kodem** (`profile.json` → `languages`, `hobbies`): język + poziom (`A1`…`C2` albo `native`) + opcjonalny opis poziomu;
  hobby: `id`, `icon`, `title`, `text`, `accent: "folk"` (pasy jak na stroju łowickim). `id` hobby można użyć w easter eggu.
- **Stopka** (`profile.json` → `copyright`): rok od którego (`since`), właściciel i `notice` — jedna notka pod © (prawa autorskie, pixel art).

## Postacie
- **Karty** w sekcji „Postacie”: `data/characters.json` — `images` (pozy), `description`, `tags`, `links`, `model` (`.vrm`, `.glb` lub ich `.obf`).
- **Grywalne postacie**: `data/game.json` → `characters` (całe ustawienia gry w jednym pliku):
  ```jsonc
  { "id": "remi", "character": "remi", "sprite": "assets/game/characters/remi/remi.png" },   // "character" = id karty z characters.json
  { "id": "folk-dancer", "name": {"en": "Folk Dancer", "pl": "Tancerka ludowa"},
    "sprite": "assets/game/characters/folk-dancer/folk-dancer.png", "unlock": "folk-dance" }  // bez karty, odblokowana easter eggiem
  ```
  `character` łączy postać z kartą (stąd nazwa i E na karcie wybiera tę postać). Opcjonalnie: `name`, `frameWidth`, `frameHeight`,
  `hitbox`, `animations` (nadpisują `player`). Z `unlock` postać jest pod **C** czarną sylwetką „???” aż do znalezienia easter egga.

## Języki
Przełącznik w menu (EN/PL). Język wybiera się sam według przeglądarki i jest zapamiętywany; wymuszenie: `?lang=pl`.
- Interfejs: `data/i18n/<kod>.json`; w HTML `data-i18n="nav.about"`, atrybuty: `data-i18n-attr="aria-label:nav.menu"`.
- Treść: `{"en": "...", "pl": "..."}` w dowolnym polu tekstowym.
- **Nowy język:** dopisz go w `data/i18n/languages.json`, skopiuj `en.json` jako `<kod>.json`, przetłumacz.
  Braki pokazują się w języku domyślnym, a w konsoli (F12) jest lista nieprzetłumaczonych tekstów ze ścieżkami.

## Tryb dzień / noc
Przycisk ☀/☾ w menu. Domyślnie według ustawień systemu, wybór jest zapamiętywany.
Kolory obu trybów są w `css/common/tokens.css` (`:root` = dzień, `[data-theme="dark"]` = noc).

## Tryb gry (klawisz **P** albo przycisk **GRAJ**)
Strona jest poziomem: górne krawędzie elementów to platformy, a **boki strony** to ściany, po których można się wspinać.

| Klawisz | Akcja |
|---|---|
| ← → / A D | ruch |
| Spacja / Z / K / ↑ / W | skok, w powietrzu drugi skok |
| dociśnij do boku strony w powietrzu | chwyć się ściany; ↑ wspinaczka (ograniczona wytrzymałość), ↓ zjazd, Spacja odbicie |
| ↓ na platformie | zeskok — **trzymaj ↓**, a postać spada przez kolejne platformy |
| E | użyj: otwórz projekt / zespół, wróć, wybierz postać, kliknij link |
| F | machnij |
| C | wybór postaci |
| **T** | **wyzwanie** na tej stronie; w trakcie wyzwania **T przerywa je** (zostajesz w trybie swobodnym, jak E przy wysiadaniu z auta) |
| **G** | **garaż** (tuning auta za monety) |
| R | bez wyzwania (i po wygranym wyzwaniu): na górę strony · w trakcie wyzwania: od nowa · w grze autem: od nowa |
| **N** | **następny poziom** (gdy ten jest ukończony) — od razu, bez startu wyzwania |
| **H** | **pomoc**: sterowanie dla tego, co teraz robisz (chodzenie, wyzwanie albo auto); H jeszcze raz chowa. Na telefonie przycisk **?** |
| Esc | zamyka garaż / wybór postaci / okienko „Poziom ukończony”, poza tym wyjście z trybu gry |
| **P** | **start i wyjście z trybu gry** (przyciski GRAJ mają obok literę **P**, a w trybie gry zmieniają się na „Wyjdź”) |

**Tryb swobodny** (po P): chodzisz po stronie, monet nie ma. W trybie gry nie otwierają się obrazki (galerie, postacie), filmy
ani gry przeglądarkowe (zamiast przycisku jest informacja „wyjdź z trybu gry (P)”). Po wejściu na stronę projektu postać ląduje
na bloku „O projekcie” (`spawnAt` w `data/game.json`; gdy go nie ma — na pierwszym bloku). Filtry projektów liczą w trybie gry
tylko odblokowane projekty, a puste filtry znikają. „Powiązane projekty” zostają widoczne, ale zablokowany ma kłódkę i dopisek,
które wyzwanie go odblokuje. Strona główna jako poziom nazywa się „Strona główna” (`game.homeLevel`).
Komunikaty i pomoc (H / ?) pokazują się u góry, pod paskiem statusu.

**Wyzwanie (T):** teleport na górę strony, pojawiają się monety, czas rusza przy pierwszym ruchu. Zbierz wszystkie →
rekord czasu, monety do garażu (tylko za pierwsze ukończenie) i odblokowanie następnego poziomu. Na koniec wyskakuje okienko
**„Poziom ukończony”**: czas (+ rekord), monety, nazwa odblokowanego poziomu, przycisk **Następny poziom** (N / E) i **✕** (ESC).
Po ostatnim poziomie zamiast „Następny poziom” jest „Zobacz finał”.
W trakcie wyzwania nie da się przejść na inną stronę (ani E, ani kliknięciem), filtry projektów są wyłączone, auto jest niedostępne.
Wyjście z trybu gry (Esc) przerywa wyzwanie.

**Poziomy:** strona główna to hub. Podstrony projektów odblokowują się po kolei, w kolejności kart na stronie głównej
(najpierw siatka projektów, potem modele 3D). **W trybie gry zablokowane projekty są ukryte** (karty, kafelki 3D, „podobne projekty”),
a na końcu siatki stoi karta „ZABLOKOWANE” z informacją, które wyzwanie odblokuje kolejny („ukończ wyzwanie na tej stronie” na stronie głównej).
Odblokowany projekt „wskakuje” z animacją, gdy pojawi się na ekranie. Ukończone mają ptaszka. Na kartach projektów **nie ma monet**.
Blokady działają **tylko w trybie gry** —
zwykły odwiedzający zawsze ma dostęp do wszystkiego. Strony zespołów i 404 nie są poziomami (można po nich chodzić, ale nie ma wyzwania).

**Easter eggi** (`data/game.json` → `easterEggs`): miejsce na stronie (selektor CSS `at`) — stań na nim / dotknij go i wciśnij **E**.
```jsonc
{ "id": "folk-dance", "name": {...}, "at": ".hobby-card[data-hobby=\"folk-dance\"]",
  "nearby": {...},    // dymek, gdy jesteś BLISKO nieznalezionego egga („Słychać w pobliżu odgłos silnika…”); na nim: „E: sprawdź”
  "hint": {...},      // dymek nad postacią — pokazuje się PO znalezieniu
  "message": {...},   // komunikat przy pierwszym znalezieniu
  "clue": {...} }     // podpowiedź, GDZIE szukać — przy zablokowanej postaci (C) i zablokowanych częściach w garażu
{ "id": "car", "at": ".band-1", "action": "car-game" }   // ten startuje grę autem (za każdym razem)
{ "id": "folk-dance", ..., "action": "dance" }            // postać tańczy (za każdym razem; ruch albo E przerywa)
{ "id": "zuzia-bubu", "buy": "pink-bubu-rover", ... }     // bez "at": znajduje się przez KUPIENIE tej części auta w garażu
{ "id": "red-wizard", "page": "project", "pageId": "the-wizards", "at": ".pp-icon", ... }   // tylko na project.html?id=the-wizards
```
`page` = rodzaj strony: `home`, `project`, `team`, `notfound`, `finale`; `pageId` = id projektu / zespołu (przy `project` / `team`).
Bez `page` egg działa na każdej stronie, na której istnieje `at`. Pusty `at` = egg jeszcze nie działa i nie wlicza się do licznika.
`tools/validate-data.py` sprawdza, czy `pageId` istnieje.
Wszystko, co ma `"unlock": "<id egga>"` (postacie w `characters`, karoserie/koła/tuning w `car`), jest zablokowane
(czarne / „???”) do znalezienia egga, a potem darmowe. Licznik znalezionych jest w HUD, pod **C** i na stronie finału
(aktualizuje się też po przejściu gry). Nowy egg = nowy wpis w JSON, bez zmian w kodzie.

**Garaż (G):** zamknięty, dopóki nie znajdziesz auta („nie masz jeszcze auta”). Auto składa się z **karoserii** i **kół**
(każde osobno do kupienia, koła mają wspólną animację obrotu) oraz **tuningu**. **Ceny są stałe** (`"price"` w monetach,
0 = darmowe od początku) — dodanie projektów nie zmienia trudności, najwyżej zostanie graczowi trochę monet.
Teraz do zdobycia jest **166** monet (strona główna 17 + projekty) i tyle samo kosztuje razem wszystko w garażu
(`python tools/validate-data.py` pokazuje sumę cen).
Domyślnie założona jest pierwsza darmowa karoseria i pierwsze darmowe koła z listy.

W grze autem: przeszkody na ziemi przeskakujesz, **drony** latają tuż nad dachem — przelatują nad autem na ziemi,
ale jeśli jesteś jeszcze w powietrzu po skoku, musisz szybko docisnąć **↓**. **Rampa** wybija auto wysoko (auto przechyla się do tyłu),
a wzdłuż lotu wiszą **gwiazdki** (`car.bonus`, +25 pkt każda — inne niż monety z wyzwań).

**Auto w `data/game.json` → `car`** (wszystkie obrazki w `assets/game/car/`):
```jsonc
"wheelAnchors": [[7, 13], [26, 13]],   // ŚRODKI kół na karoserii (piksele karoserii) — działa dla kół każdego rozmiaru i skali
"exhaust": [1, 11.5],                  // rura wydechowa (piksele karoserii)
"bodies": [{ "id": "monster-truck", "sprite": "...", "price": 20,
             "wheelAnchors": [[7, 12], [26, 12]], "exhaust": [0, 6],      // nadpisania tylko dla tej karoserii
             "hitbox": { "x": 0, "y": 0, "w": 32, "h": 20 },               // opcjonalnie; bez niego liczy się sam z obrazka + kół
             "size": { "w": 32, "h": 16 }, "frames": 2, "fps": 6,          // animowana karoseria (klatki obok siebie)
             "pixelScale": 4 }],
"wheels": [{ "id": "sport-big", "sprite": "...", "price": 6, "size": 16,   // rozmiar klatki koła (duże koła: 16)
             "frames": [0, 1, 2, 3], "pixelScale": 4 }],                  // kolejność klatek obrotu
"upgrades": [{ "id": "springs", "icon": "...", "price": 15, "effect": { "jumpMultiplier": 1.22 } }],
                                       // efekty: jumpMultiplier, airJumps (dodatkowe skoki), shields (przetrwane kraksy)
"obstacles": [{ "id": "drone", "sprite": "...", "kind": "air", "frames": 2, "fps": 10, "chance": 2, "pixelScale": 4 }],
"bonus": { "sprite": "assets/game/car/bonus/star/star.png", "frames": 4, "fps": 10, "points": 25, "perRamp": 5 }
```
- przeszkody: `kind` = `ground` (przeskocz), `air` (dron — leci tuż nad dachem TWOJEGO auta), `ramp` (rampa); `chance` = jak często;
- `pixelScale` można nadpisać w karoserii, kołach, przeszkodzie i gwiazdce (domyślnie `car.pixelScale`, a bez niego globalne `pixelScale`).

### Strona „Portfolio ukończone!” (`finale.html`)
Po ukończeniu wyzwania na **ostatnim** poziomie gra sama przenosi na `finale.html`: fajerwerki na całej stronie,
animowany napis „Gratulacje!”, machające wszystkie grywalne postacie i statystyki. Od tej chwili w stopce każdej strony jest
przycisk **„Portfolio ukończone!”**. Wejście na `finale.html` bez ukończenia wszystkiego przenosi na 404.

**Podgląd bez przechodzenia gry:**
- lokalnie: http://localhost:8000/finale.html?preview (działa tylko na `localhost` — na prawdziwej stronie `?preview` nic nie daje);
- albo w konsoli przeglądarki (F12): `maipa.completeAll()` (zalicza wszystkie poziomy + monety), potem odśwież;
  `maipa.resetProgress()` czyści postęp, `maipa.findAllEggs()` znajduje wszystkie easter eggi, `maipa.eggs()` pokazuje,
  które masz, a `maipa.resetAll()` czyści wszystko (postęp, eggi, rekordy) — jak przy pierwszej wizycie.

Postęp (ukończone poziomy, monety, zakupy) zapisuje się w przeglądarce (`localStorage`: `maipa-progress`).

### Własne sprite'y (Aseprite)
Każda postać ma jeden poziomy pasek klatek 17×17 (`assets/game/characters/<id>/<id>.png`), układ wspólny:

| klatki | animacja |
|---|---|
| 0–1 | idle |
| 2–5 | bieg |
| 6 | skok |
| 7 | spadanie |
| 8–9 | machanie |
| 10–11 | wspinaczka |
| 12 | zjazd po ścianie |

Aseprite: **File → Export Sprite Sheet → Sheet type: Horizontal Strip**, bez paddingu. Inny układ/rozmiar ustawisz w `data/game.json` → `player`
(albo per postać w `data/game.json` → `characters`). Auto: `assets/game/car/` (opis wyżej), moneta: `assets/game/coin/coin.png`.

## Podgląd lokalny
Nie otwieraj plików dwuklikiem (przeglądarka blokuje JSON z dysku). W folderze repo:
```
python -m http.server
```
i wejdź na http://localhost:8000 (404 lokalnie: http://localhost:8000/404.html).

## Struktura
```
index.html, project.html, team.html, 404.html, finale.html
css/common.css          wspólny wygląd — importuje pliki z css/common/:
  common/tokens.css       kolory dzień/noc, fonty, rozmiary
  common/fonts.css, base.css, buttons.css, nav.css, cards.css, viewer.css,
  common/dialogs.css, markdown.css, detail-page.css (project + team), footer.css
css/pages/<strona>.css  wygląd jednej strony: home, project, team, notfound, finale
css/game.css            tryb gry (każda strona)
js/core/                wspólny kod stron (spis w js/core/index.js):
  boot.js                 bootPage() — od tego zaczyna każda strona
  i18n.js, dom.js, storage.js, icons.js, site.js, chrome.js (nagłówek, stopka, motyw, język)
  content.js, markdown.js, media.js (lightbox, wideo), viewer3d.js, vrm.js, levels.js, play.js
js/pages/               jeden plik na stronę: home.js, project.js (+ project/), team.js, notfound.js, finale.js (+ finale/)
js/game/                tryb gry (spis modułów w js/game/index.js):
  index.js                createPlayMode(), pętla gry
  context.js              konfiguracja + wspólny stan „G”
  player.js, physics.js, level.js, input.js, interact.js, eggs.js (easter eggi), challenge.js, progress.js, hud.js, ui.js, render.js, ...
  car/parts.js, car/runner.js, car/garage.js   auto: części, gra, garaż
js/vendor/              model-viewer, three.js + three-vrm (bez CDN)
data/                   TREŚĆ
assets/game/            sprite'y gry (postacie, moneta, auto: car/bodies, wheels, obstacles, upgrades)
schemas/                schematy JSON (podpowiedzi w VS Code)
tools/                  optimize-images.py, obfuscate-model.py, validate-data.py, checksums.py
```

**Nowa strona:** skopiuj np. `team.html`, podmień `css/pages/…css` i `js/pages/…js`; w JS:
`import { bootPage } from '../core/index.js'; bootPage({ page: 'nazwa', render(data) { … } });`
**Nowa funkcja gry:** nowy plik w `js/game/` z `export function installCośTam(G) { G.mojaFunkcja = … }`
i jedno wywołanie w `js/game/index.js`.

**Na telefonie:** przyciski na dole ekranu są **piktogramami** (postać, od nowa, stoper = wyzwanie, auto = garaż, dłoń = użyj,
machanie, ⏭ następny poziom, ✕ wyjście, ? pomoc); tymi samymi piktogramami są zastąpione litery klawiszy w napisach
(„E: otwórz” → [dłoń] otwórz). Przycisk E pokazuje, co E zrobi w tym miejscu: dłoń, **drzwi auta** (wsiadanie / wysiadanie)
albo **tancerkę** (pole folkowe) — dopiero po znalezieniu danego easter egga. Strzałki i **A** (skok) zostają. Menu (garaż, wybór postaci) zamyka **✕** albo dotknięcie ciemnego tła.
Gra autem włącza się na **cały ekran**: znika pasek strony, widok jest przeskalowany tak, by zmieściły się skoki z rampy,
droga biegnie przy dolnej krawędzi, a pod nią są tylko przyciski: **▼** (docisk) po lewej, **E** (wysiądź) i **▲** (skok) po prawej,
**✕** i **?** u góry. Telefon obraca się poziomo, jeśli przeglądarka na to pozwala (Android/Chrome — pełny ekran);
na iPhonie pojawia się prośba „Obróć telefon poziomo” z przyciskiem pełnego ekranu.

**Taniec** (`js/game/dance.js`): na polu folkowym E = taniec dowolnej postaci z jej własnych klatek (idle / run / jump / wave),
bez dodatkowego pixel-artu — 8 taktów à la krakowiak: hołubiec (podskok ze stuknięciem obcasami), kroki na boki, obrót
(postać „zwęża się” i odwraca), ręce w górę; wstążki w kolorach pasiaka łowickiego i krótka melodia. Trwa 2 pętle.

**Widoczność postaci:** wokół postaci jest rysowana automatycznie cieniutka (1 px), półprzezroczysta biała obwódka
z jej własnej sylwetki (`RIM` w `js/game/render.js`) — ciemne postacie nie znikają na ciemnej stronie, na jasnej prawie jej nie widać.

**Pasek nawigacji:** burger włącza się nie od stałej szerokości, tylko gdy linki nie mieszczą się w jednym rzędzie
(najpierw próbuje ciaśniejszego odstępu) — działa przy każdej liczbie linków i każdym języku. Menu burgera przewija się,
gdy się nie mieści, a na niskim ekranie (telefon poziomo) linki są w dwóch kolumnach.
