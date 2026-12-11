# ZLW wagenbezetting

Lokale interface voor reserveringen uit klassieke Outlook. Er worden geen afspraken gewijzigd en geen gegevens naar een hostingdienst verzonden.

## Openen

Dubbelklik op `Start-Wagenbezetting.cmd` (Windows en Node.js vereist). Het dashboard opent direct met de laatste export, zonder Outlook uit te lezen. Laat het commandovenster open. Kies de periode, werkdagen en werkuren bovenaan.

Bij de eerste start is er nog geen export. Open klassieke Outlook en klik in het dashboard op **Opnieuw laden** om de wagenagenda’s in te lezen. Agenda-exporten, lokale instellingen en browserprofielen worden niet naar GitHub meegenomen.

Klik op **Instellingen** om wagens toe te voegen of te verwijderen en per wagen een teamnota (bijvoorbeeld Mobiel Team) te bewaren. Gebruik de exacte agendanaam; **Agenda’s zoeken in Outlook** haalt alleen de lijst met beschikbare agenda’s op. Open een nieuwe gedeelde agenda eerst in klassieke Outlook. Instellingen staan lokaal in `scripts/fleet-settings.json`.

Klik bovenaan **Wagenagenda’s** op **Opnieuw laden** om reserveringen uit de ingestelde agenda’s opnieuw in te lezen. Zonder opgeslagen instellingen worden ZLW-agenda’s gebruikt. Per wagen staan de teamnota, gereserveerde uren en het bezettingspercentage in **Gebruik per wagen**. Dit percentage gebruikt de gekozen werkdagen en werkuren als beschikbare capaciteit.

Het losse bestand `scripts/wagenagenda-export/index.html` blijft bruikbaar voor de bestaande export; live herladen en agenda’s zoeken vereisen de launcher.

## Dashboard openen

Open klassieke Outlook en voer in Windows PowerShell uit:

```powershell
powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -File "C:\Users\biesiadab.ZNH\BB-Keep\zhl_fleet\Start-Wagenbezetting.ps1"
```

Voor een andere exportperiode (Tot is exclusief):

```powershell
powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -File "C:\Users\biesiadab.ZNH\BB-Keep\zhl_fleet\scripts\export_wagenagendas.ps1" -Van "2025-10-20" -Tot "2026-10-20"
```

De export bevat CSV-bestanden, een lokaal data.js-bestand en index.html. Houd deze bestanden bij elkaar. De actuele export wordt vervangen bij verversen.

## Berekening

Het tabblad **Meetmomenten** heeft een eigen periode, weekdagen, tijdstippen (standaard 10:00, 12:00 en 15:00) en wagenselectie. Deze keuzes worden in de browser bewaard. **Per wagen** toont hoe vaak een wagen op dat exacte uur gereserveerd was tegenover het aantal onderzochte weekdagen. **Wagenpark** toont het gemiddelde en maximum tegenover het geselecteerde wagenpark en de exacte aantallen per datum. Een boeking die precies op het meetmoment eindigt telt niet meer mee; een boeking die dan begint wel. Wagens met ontbrekende of onvolledige agenda’s tellen niet mee in het totaal.

Beide tabbladen tonen grafieken: bezettingsbalken per wagen en weekdag, een kleurenraster voor boekingsfrequenties en een tijdlijn voor meetmomenten. Onder elke grafiek staat **Toon data**, standaard ingeklapt, met de exacte cijfers. Beweeg over balken, vakjes of punten voor details.

Bezetting = gereserveerde uren binnen de gekozen werkvensters / beschikbare wagenuren. Overlap per wagen wordt samengevoegd. Een hele-dagafspraak telt alleen binnen de gekozen werkuren. Vrij gemarkeerde afspraken en geannuleerde vergaderingen tellen niet mee; voorlopige afspraken wel. Agenda's met leesfouten worden uitgesloten van teller en noemer. Piekbezetting telt verschillende wagens tegelijk. Feestdagen, onderhoud en verschillen tussen voertuigtypes worden niet automatisch verwerkt. De lokale tijden in de export volgen de Windows-tijdzone tijdens export; gebruik dezelfde tijdzone in je browser.

Dit meet reserveringen, geen werkelijk gereden gebruik of geweigerde aanvragen. Nulresultaten en historische synchronisatie moeten worden gecontroleerd. De keuze voor een gelijkblijvend wagenpark gedurende de periode is een aanname; beperk de periode of selectie als een wagen later in dienst kwam.

## Controle

`node scripts/test-fleet.cjs` controleert de syntax en berekening voor overlap, werkuren, annuleringen, vrije afspraken en gelijktijdig gebruik op aansluitende intervallen. Outlook-export wordt op het aanwezige profiel uitgevoerd en schrijft leesfouten naar controle.csv.
