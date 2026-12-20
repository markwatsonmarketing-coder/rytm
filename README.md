# Rytm

Budzik i plan dnia do krótkich ćwiczeń mentalnych. Aplikacja działa w całości w przeglądarce
(PWA): bez serwera, bez kont i bez kluczy. Dane zostają w telefonie (localStorage), a po pierwszym
otwarciu działa offline. Kopię zapasową robisz w zakładce „Więcej” (eksport/import pliku JSON).

Wyjątek: piosenka budzika z YouTube wymaga internetu.

## Uruchomienie
    npm install
    npm run dev      # podgląd
    npm run build    # gotowa strona w dist/

## Lektor i śmiechy (opcjonalnie)
Bez dodatkowych plików lektor to syntezator mowy telefonu (pl-PL), a śmiechy są syntetyczne.
Gotowe nagrania wrzuć do `public/audio/`: `intro_<id>.mp3` (id rozdziałów z `IntroVideoModal.tsx`)
oraz `laugh_haha.mp3`, `laugh_soft.mp3`, `laugh_warm.mp3`, `laugh_chuckle.mp3`.

## Publikacja za darmo
GitHub Pages: wgraj repozytorium na GitHuba, w Settings > Pages wybierz źródło „GitHub Actions”.
Workflow `.github/workflows/pages.yml` zbuduje i opublikuje stronę przy każdym pushu do `main`.
