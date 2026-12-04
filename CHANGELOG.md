## v0.8.1 — 05.12.2026

- feat: nowe okno wyboru kategorii - kafelki z kolorowymi ikonami, wyszukiwarka, ostatnio używane i propozycja AI w jednym miejscu
- feat: własne kategorie i podkategorie z dowolnym kolorem i ikoną, a istniejące kategorie można edytować
- feat: kolejność kategorii w oknie wyboru można ustawić, przeciągając kafelki
- feat: majątek na kafelkach - każdy składnik pokazuje kwotę, zmianę i mały wykres, a obok wykresu widać podział na rodzaje
- feat: aktualizacja majątku w jednym oknie - wszystkie składniki na jednej liście, widać, które są już wpisane, a Enter przechodzi do następnego
- feat: kliknięcie punktu na wykresie majątku otwiera stan z tego dnia do poprawy
- feat: w „Do klasyfikacji” uzasadnienie propozycji AI pokazuje się po najechaniu na kategorię zamiast podpisu pod każdym wierszem
- fix: podkategorie można dodawać tylko do wydatków i przychodów, więc podkategoria przelewu nie zawyża już sum

## v0.8.0 — 27.11.2026

- feat: okno otwiera się tak, jak zostało zamknięte - w tym samym rozmiarze, zmaksymalizowane albo na pełnym ekranie
- feat: komunikaty znikają same; kółko wokół X pokazuje, ile czasu zostało, a najechanie myszą wstrzymuje odliczanie
- feat: przy sugestiach AI zmiana kategorii tylko zmienia wybór - zapisuje się dopiero po kliknięciu „Zatwierdź”, a potem od razu można przejść do następnej sugestii
- feat: kopia zapasowa całej aplikacji w jednym pliku, do zapisania np. na dysku zewnętrznym i wczytania także na innym komputerze (Ustawienia → Dane i prywatność)
- fix: wydatek z gotówki większy niż stan gotówki nie dostaje kursu z dawnej wypłaty, tylko jest oznaczony jako bez kursu
- fix: gotówka wypłacona danego dnia pokrywa wydatki z tego samego dnia, niezależnie od kolejności wpisania
- fix: przerwana aktualizacja bazy danych nie blokuje uruchomienia aplikacji

## v0.7.4 — 22.10.2026

- fix: edycja grupy pokazuje aktualny koszt i nie przywraca poprzedniego
- fix: „Zatwierdź pewne” nie przerywa się na sugestii AI do transakcji, która ma już kategorię
- fix: AI nie proponuje dwóch kategorii dla tej samej transakcji
- fix: operacja na 0 zł oznaczona jako wypłata z bankomatu nie blokuje gotówki, podsumowania i historii
- fix: edycja otrzymanej gotówki w obcej walucie zachowuje walutę
- fix: wycena majątku nie używa kursu NBP z poprzednio wybranego dnia
- fix: oczekujące płatności w Revolucie nie zawyżają salda konta walutowego
- fix: komunikat o nieobsługiwanym pliku wymienia PKO BP

## v0.7.3 — 22.10.2026

- fix: saldo walutowego konta Revolut nie pokazuje pieniędzy, których nie ma, gdy płatności zrealizowały się w innej kolejności, niż je rozpoczęto

## v0.7.2 — 13.10.2026

- feat: AI proponuje kategorie dla transakcji widocznych na górze listy „Bez kategorii” i szuka w internecie nieznanych sprzedawców
- feat: AI może zaproponować dopisanie transakcji do istniejącej grupy
- feat: w historii jeden checkbox zaznacza wszystkie wyniki filtra
- feat: aktualizacje mają osobną zakładkę w ustawieniach
- fix: przełączanie stron nie miga - odwiedzone strony pokazują dane od razu
- fix: w czasie analizy AI widać, że trwa, a wynik jest opisany jednym zdaniem
- fix: odrzucona propozycja AI wraca do analizy po zmianie instrukcji dla AI
- fix: usunięte transakcje wracają po ponownym wgraniu wyciągu
- fix: okienko kategorii w filtrze historii nie przeskakuje po zaznaczeniu
- fix: „Cofnij” opisuje usunięcie transakcji i zmianę grupy po polsku
- fix: podsumowanie zostaje przy słupkach po zmianie miesiąca
- fix: w majątku składniki bez kwoty w ostatniej wycenie są zwinięte razem z zerowymi
- fix: pierwsze liczenie gotówki wyjaśnia, co stanie się z nadwyżką

## v0.7.1 — 13.10.2026

- feat: grupy można edytować — nazwę, kategorię, koszt i datę — oraz dopisywać do nich transakcje
- feat: zaimportowane transakcje można usunąć z historii, a ponowny import wyciągu ich nie przywraca
- feat: historia doładowuje kolejne transakcje zamiast dzielić je na strony, a zaznaczenie zostaje po zmianie filtrów
- feat: zaznaczenie kategorii w filtrze historii obejmuje jej podkategorie, a filtr kont pokazuje też same grupy
- feat: kursy walut w wycenie majątku wpisują się same z NBP i można je poprawić
- feat: składniki majątku z zerową kwotą są na końcu listy
- feat: waluty wybiera się z listy z wyszukiwaniem, także po polskiej nazwie
- fix: wydatki z gotówki w obcej walucie mają kurs w historii i w sumie grupy
- fix: saldo walut na koncie liczy się od najnowszego salda z wyciągu, więc starszy wyciąg z przerwą go nie psuje
- fix: okno wyboru kategorii da się przewinąć, a strzałki miesięcy w podsumowaniu nie skaczą
- fix: komunikaty pojawiają się w rogu ekranu i nie przesuwają strony
- uwaga: grupę utworzoną z wydatkami z gotówki w obcej walucie warto otworzyć i sprawdzić jej koszt

## v0.7.0 — 08.10.2026

- feat: zakładki „Waluty” i „Gotówka” zastępują „Portfele”
- feat: wymiany walut na Revolucie łączą się same w obie strony, a zysk albo strata ze sprzedaży waluty trafia do „Różnic kursowych”
- feat: dla waluty, która była na koncie przed pierwszym wyciągiem, można podać jej koszt w złotówkach
- feat: wypłaty z bankomatu i wpłaty gotówki są rozpoznawane same i nie liczą się jako wydatki
- feat: „Policz gotówkę” — po wpisaniu, ile zostało, różnica trafia do wydatków z podziałem na kategorie
- feat: otrzymana gotówka, wymiany w kantorze i wypłaty w obcej walucie
- feat: ręczne wpisy, liczenia gotówki i wymiany można poprawić albo usunąć
- feat: opłaty Revoluta są osobnymi transakcjami
- feat: konta mają nazwy banków: Nest, Revolut, Erste, ING, VeloBank, PKO BP
- feat: kategoria zapisuje się od razu po wybraniu, a „Zapamiętaj dla sprzedawcy” jest pod ręką
- feat: historia filtruje po koncie i zakresie dat
- feat: po imporcie każdy plik ma podsumowanie — konto, zakres dat, nowe i powtórzone transakcje — z przejściem do historii
- feat: gwiazdka w podsumowaniu prowadzi do wydatków bez kursu
- feat: przewodnik prowadzi od razu do importu pierwszego wyciągu
- feat: komunikaty można zamknąć, a „Cofnij” zostaje po zamknięciu okna
- fix: import przetwarza wszystkie upuszczone pliki i odrzuca błędne waluty i kwoty
- fix: folder kopii bazy nie rośnie bez potrzeby — zostaje 5 kopii sprzed zmian, 7 dziennych i 3 sprzed aktualizacji
- fix: podsumowanie otwiera się na okresie z danymi, a brak kursu oznacza gwiazdka zamiast czerwonego paska
- uwaga: aktualizacja usuwa dane starych portfeli — salda początkowe, rozliczenia i ręcznie dodane połówki wymian. Transakcje z banków, kategorie i reguły zostają.

## v0.6.1 — 07.10.2026

- fix: poprawne koszty historyczne i wyniki sprzedaży walut, bez podwójnego odejmowania zaimportowanej wymiany
- fix: przeliczanie rzeczywistego kosztu grupy po kursie ważonym jej wydatków
- fix: brakujące i częściowe wyceny walut są widoczne zamiast pozornie pełnych kwot w PLN
- fix: anulowane operacje bankowe nie zmieniają salda portfela, a sprzedaż waluty wymaga wpływu w PLN
- fix: import PKO uwzględnia operacje z ujemnym saldem; ponowny import uzupełnia pominięte operacje bez duplikatów
- fix: import plików ze znakami narodowymi w nazwie
- fix: zbiorcze zatwierdzanie sugestii zapisuje wszystkie zmiany albo wycofuje całą operację
- fix: nieprawidłowe zapisane preferencje AI nie blokują uruchomienia aplikacji
- fix: ograniczenie dostępu do lokalnego API do zaufanych adresów hosta

## v0.6.0 — 05.10.2026

- feat: nowa zakładka „Majątek” — co jakiś czas wpisujesz, ile masz na kontach, lokatach, w obligacjach czy złocie, a aplikacja rysuje wykres całego majątku
- feat: kwoty w walutach obcych liczą się po kursie z dnia zapisu i późniejszy kurs ich nie zmienia
- feat: historia zapisów z podziałem na rodzaje składników — każdy zapis można poprawić albo usunąć
- feat: nieaktywne i wyzerowane składniki są zwinięte na dole listy, a ich historia zostaje

## v0.5.0 — 05.10.2026

- feat: aktualizacje z poziomu aplikacji — sprawdzanie dostępności, pobieranie i instalacja po zamknięciu okna
- feat: opcjonalne sprawdzanie aktualizacji w tle, najwyżej raz dziennie i bez blokowania startu

## v0.4.1 — 02.10.2026

- fix: aplikacja na Linuksie uruchamia się na nowszych dystrybucjach (np. Fedora 44), zamiast zamykać się zaraz po starcie

## v0.4.0 — 02.10.2026

- feat: portfele na gotówkę i waluty obce — wydatki w euro czy dirhamach liczą się w złotówkach po kursie Twojej wymiany
- feat: wymiany walut z wyciągów Revoluta same zakładają i zasilają portfel
- feat: „Rozlicz” w portfelu — wpisujesz, ile zostało, a różnica trafia do wydatków
- feat: podsumowanie domyślnie liczy wszystkie waluty łącznie w złotówkach
- feat: grupy mogą łączyć transakcje w różnych walutach
- feat: filtr waluty w historii transakcji
- feat: nowy, spokojniejszy wygląd wszystkich stron
- feat: sugestie powiązań AI są teraz w „Do klasyfikacji”, razem z transakcjami, których dotyczą
- feat: „Zatwierdź pewne” zatwierdza jednym kliknięciem sugestie AI z pewnością od 90%
- feat: „Cofnij” w komunikacie po każdej zmianie
- feat: na stronie Import widać, do którego dnia masz dane z każdego rachunku
- feat: nowy przewodnik z przykładami (Ustawienia → Pomoc)
- feat: nowe logo aplikacji
- fix: przelewy bez nazwy sprzedawcy pokazują swój tytuł zamiast powtórzonego nazwiska
- fix: AI nie uznaje już przelewu do innej osoby za przelew własny
- fix: listy rozwijane w okienkach nie są już przycinane
- fix: w jasnym motywie przy ciemnym motywie systemu pola wyboru nie są już wypełnione

## v0.3.2 — 16.09.2026

- feat: dodano obsługę wyciągów PDF z PKO BP
- fix: import wyciągów Nest nie gubi już cicho transakcji o tej samej kwocie i opisie tego samego dnia
- fix: ekran „Co nowego” i samouczek nie pokazują się już przy każdym uruchomieniu aplikacji desktopowej

## v0.3.1 — 16.09.2026

- fix: ten sam kontrahent w wyciągu Erste nie rozjeżdża się już na kilka wpisów w kolejce klasyfikacji
- fix: ekran „Co nowego” pokazuje teraz wszystkie wersje od ostatnio widzianej, nie tylko najnowszą

## v0.3.0 — 16.09.2026

- feat: dodano wyszukiwanie w wyborze kategorii
- feat: listy klasyfikacji i automatycznych przypisań ładują teraz kolejne pozycje automatycznie po doscrollowaniu do końca
- feat: suma kwot przy grupowych sugestiach AI pokazuje rozwijaną listę pojedynczych transakcji, a podsumowanie analizy AI jest czytelniejsze
- fix: ekran ładowania pojawia się od razu przy starcie aplikacji na Windows, zamiast pustego okna
- fix: szybki restart aplikacji na Windows nie pokazuje już fałszywego komunikatu "aplikacja jest już uruchomiona"
- fix: usunięto osierocone pliki WAL kopii zapasowych, które nie były czyszczone przy rotacji

## v0.2.1 — 14.09.2026

- feat: dodano obsługę wyciągów z Erste (CSV) oraz ING i Velo (PDF), obok Nest i Revolut
- feat: dodano ikonki pomocy na stronie importu, wyjaśniające rozpoznawanie banku, dwa sposoby wgrywania wyciągów i zakres cofania zmian
- feat: dodano przewodnik po aplikacji (4 kroki) oraz kartę „Pomoc” w ustawieniach
- feat: dodano listę „Co nowego” w ustawieniach i jednorazowy komunikat po aktualizacji
- fix: okna dialogowe (ustawienia, reguły, rejestr) nie przeskakują już na ekranie przy zmianie zawartości zakładek
- fix: usunięto biały błysk ekranu ładowania przy odświeżeniu strony w ciemnych motywach
- fix: zainstalowana aplikacja desktopowa zapisuje dane we właściwym katalogu systemowym zamiast w katalogu roboczym procesu
