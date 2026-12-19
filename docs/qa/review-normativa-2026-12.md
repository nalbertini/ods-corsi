# Review normativa del sito e dell'app · 19 dicembre 2026

Cosa si è guardato: le pagine pubblicate su www.officinedellosport.it (privacy,
cookie, contributi pubblici, dichiarazione di accessibilità, home, footer, corsi,
contatti), l'informativa dell'app (`informativa.html`), i servizi esterni che il
codice usa (`supabase/functions`, `.github/workflows`). Non è un parere legale:
i punti segnati «da verificare» vanno chiusi con chi segue la privacy o con la
federazione.

## Da sistemare subito

| # | Dove | Cosa | Perché |
|---|------|------|--------|
| 1 | Sito, Privacy | La P.IVA è `1000276001` (10 cifre); nell'informativa dell'app è `10002760014`. | Una P.IVA ha 11 cifre: quella del sito è sbagliata. |
| 2 | Sito, footer/home | Mancano denominazione dell'ASD, C.F. e P.IVA. Il footer dice solo «Officine dello Sport, Via Vittorio Sassi 26, Collegno». | Art. 35 DPR 633/1972: chi ha P.IVA la indica sulla home del sito. Va anche detto chi è il titolare del marchio (ASD Il Centro Judo, sede legale Rivoli; sede operativa Collegno). |
| 3 | Sito, Contributi pubblici | La pagina finisce con «ha ricevuto i seguenti contributi pubblici:» e poi niente. | L. 124/2017 c. 125: se nel 2025 i contributi sono ≥ 10.000 € vanno elencati (ente, importo, data, causale) entro il 30 giugno; se sono sotto soglia o nessuno, scriverlo. Così com'è sembra un elenco perso. |
| 4 | Sito | Nessuna traccia di safeguarding: modello organizzativo, codice di condotta, nome e contatti del responsabile contro abusi, violenze e discriminazioni. | D.Lgs. 39/2021 art. 16 e regolamenti delle federazioni: modello e codice si pubblicano sulla home (o in una sezione «Safeguarding») e si affiggono in sede, col responsabile e i suoi contatti. Con corsi dai 3 anni è il punto più visibile. Verificare le regole esatte di FIJLKAM e FIPE. |
| 5 | Informativa app | I pagamenti online passano da **Satispay** e **PayPal** (`supabase/functions/satispay`, `paypal`), ma l'informativa non li nomina. | Art. 13: vanno detti i destinatari. Sono titolari autonomi del pagamento: basta una riga che dica cosa ricevono (importo, riferimento) e il link alle loro informative. |
| 6 | Informativa app | Dice «Il database e i file restano nell'Unione Europea», ma il backup settimanale (database **e certificati medici**) sta come artifact di GitHub Actions, negli USA, in un repository pubblico. | La copia è cifrata AES-256 con una chiave che GitHub non ha, quindi il rischio è basso, ma la frase è inesatta. Nominare GitHub come luogo del backup cifrato; valutare un repository privato per il backup (oggi chiunque può scaricare la copia e provare la password). |

## Da sistemare presto

| # | Dove | Cosa |
|---|------|------|
| 7 | Informativa app | Manca il **Registro nazionale delle attività sportive dilettantistiche** (Dipartimento per lo Sport): i dati di tesserati e tecnici vi passano attraverso la federazione. Aggiungerlo fra i destinatari. |
| 8 | Informativa app | Federazioni (FIJLKAM, FIPE) e Dipartimento: dire che sono **titolari autonomi**, non fornitori. |
| 9 | Informativa app | Base giuridica del certificato medico: l'art. 9.2.b riguarda lavoro e sicurezza sociale. Da verificare con chi segue la privacy: più usate per le ASD sono 9.2.g con l'art. 2-sexies del Codice privacy, o il consenso (9.2.a) per la parte non obbligatoria. |
| 10 | Sito | Le foto con bambini (home: «I bambini e le bambine del gruppo in posa sul tatami») richiedono la liberatoria dei genitori. Il modulo firmato la prevede: verificare che ci sia per ogni bambino riconoscibile nelle foto del sito, e togliere la foto se un genitore revoca. |
| 11 | Documenti (non sul sito) | Nel repository non c'è il **registro dei trattamenti** (art. 30): l'esenzione sotto i 250 dipendenti non vale perché si trattano dati sanitari in modo non occasionale. Servono anche: nomine degli autorizzati (segreteria, istruttori; art. 29 e 2-quaterdecies), DPA accettati con Supabase, Register.it e GitHub (art. 28), procedura per le violazioni dei dati (art. 33-34). Da verificare se esistono già fuori dal repository. |
| 12 | Sito e app | Due telefoni diversi: 346 329 2786 (sito) e 347 911 9064 (titolare nell'informativa). Da verificare che siano giusti entrambi. |

## Piccole cose

- **Privacy del sito**: le foto si caricano dallo Storage di Supabase (`qfejpnkryrvjubcxvuco.supabase.co`), che quindi vede l'IP di chi visita. Aggiungere una riga accanto a GitHub Pages e GoatCounter.
- **Privacy del sito**: GoatCounter «gestito da Martin Tournoij, in Irlanda»: da verificare sull'informativa di GoatCounter.
- **Informativa app**: Supabase Inc. ha sede negli USA anche se i server sono a Stoccolma; citare le clausole contrattuali tipo del suo DPA.
- **Informativa app**: l'app usa l'archivio del browser per l'accesso. È uno strumento tecnico e non serve consenso, ma una riga («l'app ricorda l'accesso sul dispositivo, niente cookie di profilazione») evita dubbi.
- **Informativa app**: il periodo delle presenze, se il database non risponde, resta «stabilito dalla palestra (oggi indicato in segreteria)». Va bene come ripiego, ma il testo fisso della pagina potrebbe dire il numero di oggi.
- **Connettore contabilità con Claude**: legge i movimenti di banca senza persona né intestatario (`147`, `77`), ma la descrizione di un bonifico spesso contiene il nome di chi paga. Se è così, Anthropic va nominata nell'informativa (come già previsto per la chat della segreteria, ora spenta).
- **Sito**: consigliati, anche se non obbligatori, il numero di iscrizione al Registro nazionale e lo statuto scaricabile.

## Cosa va già bene

- **Cookie**: il sito non usa cookie né archivio del browser. GoatCounter conta senza cookie, quindi niente banner, ed è giusto così. La cookie policy lo spiega bene.
- **Privacy del sito**: titolare, finalità, basi giuridiche, trasferimento verso GitHub, diritti e reclamo al Garante ci sono tutti.
- **Informativa app**: è molto completa. Ha i tempi di conservazione per tipo di dato, i ruoli che vedono cosa, i minori (dati del genitore, tablet con sola iniziale), il certificato su carta e cancellato dall'app e il documento d'identità stampato e cancellato. Niente profilazione.
- **Accessibilità**: su 11 pagine tutte le immagini hanno l'alt, c'è un solo H1, i titoli non saltano livelli, c'è il link per saltare al contenuto e lo zoom non è bloccato. La dichiarazione è volontaria: un'ASD sotto i 10 dipendenti e i 2 milioni non è tenuta né alla L. 4/2004 né all'EAA, anche per l'app con i pagamenti. Il controllo automatico con axe non è stato rifatto in questa review.

## Fonti sul safeguarding

- [FIDAL, Safeguarding in breve](https://fidal.it/../upload/EmiliaRomagna/2025/comunicati/Safeguarding%20in%20breve.pdf)
- [Federciclismo, adempimenti delle affiliate](https://federciclismo.it/download/4694/newsletter/227810/newsletter-gli-adempimenti-per-le-affiliate-in-materia-di-safeguarding.pdf)
- [TeamSystem, obbligo di safeguarding per ASD e SSD](https://www.teamsystem.com/magazine/sport-e-wellness/obbligo-di-safeguarding-asd-e-ssd/)
