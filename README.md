# Darts 501 – iPhone PWA

## Tartalom
- 501-es pontozás, tetszőleges játékosszámmal
- Double Out és Straight Out
- Dobott körpontszám levonása, bust-kezelés
- Kiszállóajánló 170 ponttól
- Visszavonás, helyi automatikus mentés
- Offline cache (Service Worker)

## iPhone telepítés
1. Töltsd fel a teljes mappát egy HTTPS-t támogató statikus tárhelyre (pl. saját webtárhely vagy GitHub Pages).
2. Nyisd meg a közzétett címet iPhone-on a Safariban.
3. Nyomd meg a Megosztás gombot.
4. Válaszd a „Főképernyőhöz adás” lehetőséget.
5. Kapcsold be a „Megnyitás webalkalmazásként” opciót, ha megjelenik, majd koppints a Hozzáadásra.

Fontos: a PWA fájlcsomag elkészült, de önmagában még nincs nyilvános webcíme. A telepítéshez HTTPS-es tárhelyre kell feltölteni. A játékállás az adott böngésző/eszköz helyi tárhelyén mentődik, nem szinkronizál több telefon között.


## v4 újdonságok
- Utolsó három nyíl pontszámából számított, élő háromnyilas átlag.
- Kiszállóajánlások frissítése a táblán rögzített minden dobás után.
- A táblás körök véglegesítése külön megerősítést kér.
- Körönkénti dobásösszegzés a találatok nevével.
- Javított klasszikus tábla-színezés, szélesebb tripla kattintási sáv és áthelyezett Mellé gomb.
- Befejezett játékok helyi előzményei játékosnevekkel és átlagokkal.
