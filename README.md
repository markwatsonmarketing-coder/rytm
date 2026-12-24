# Rytm (wersja niezależna)

Budzik i plan dnia do krótkich ćwiczeń. Zwykła aplikacja przeglądarkowa (PWA):
bez serwera, bez kluczy API, bez logowania. Dane zapisują się w przeglądarce,
kopię zapasową robisz w zakładce „Więcej” (eksport i import pliku).

## Uruchomienie

```
npm install
npm run dev        # podgląd na http://localhost:5173
npm run build      # gotowa aplikacja w folderze dist/
npm run preview    # podgląd zbudowanej wersji
```

Folder `dist/` możesz wgrać na dowolny hosting plików statycznych.

## Dźwięk (pliki w `public/`)

- `public/lektor/*.wav` – nagrania lektora filmu wprowadzającego (nazwa = id rozdziału w `IntroVideoModal.tsx`).
- `public/laughs/<id>.wav` – cztery ciche śmiechy (`laugh_haha`, `laugh_soft`, `laugh_warm`, `laugh_chuckle`).
  Gdy pliku brak, gra syntetyczny śmiech wbudowany w aplikację.
- `public/songs/hej-miski-czas-wstac.mp3` – główna piosenka budzika (do dodania; plik, do którego masz prawa).
  Gdy pliku brak, budzik dzwoni standardowym dźwiękiem.
- Własną piosenkę wybierasz w aplikacji (zakładka Budzik, „Wybierz plik z piosenką”);
  zostaje tylko na tym urządzeniu.

## Uwaga

Przeglądarka nie pozwala stronie wybudzić telefonu po całkowitym zamknięciu aplikacji.
Do niezawodnej pobudki użyj trybu „Czuwanie przy łóżku” albo eksportu do kalendarza (.ics).

## Aplikacja na Androida

Plik `Rytm.apk` buduje GitHub i dodaje go w zakładce Releases. Budziki ustawia system
(katalog `android/`), więc dzwonią przy zamkniętej aplikacji. To wersja testowa:
przed instalacją nowszej trzeba odinstalować starą, najpierw robiąc kopię w zakładce „Więcej”.

## Licencje dźwięków

- `public/laughs/*` - fragmenty nagrania "Group giggling" (Nocturnal_Vanguard / AuraVoice, opengameart.org/content/group-giggling), licencja CC0 - zastąpione nagraniami z ElevenLabs (głos Olivia), głośność wyrównana.
