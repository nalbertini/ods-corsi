---
name: ODS Corsi
description: Il calendario dei corsi e il registro delle presenze di Officine Dello Sport, Collegno.
colors:
  fondo: "#eef5fa"
  superficie: "#ffffff"
  superficie-alta: "#cfe6f4"
  menu: "#0d2a3d"
  menu-aperta: "#1d4560"
  menu-piede: "#0a2232"
  riga: "#cfe6f4"
  riga-campo: "#14709f"
  tratteggio: "#14709f"
  testo: "#0d2a3d"
  testo-spento: "#46606f"
  blu: "#14709f"
  rosso-ingranaggio: "#e4292a"
  verde-ingranaggio: "#12913f"
  giallo-ingranaggio: "#f4c31b"
  viola-corso: "#8b5cc4"
  su-colore: "#0d2a3d"
  su-rosso: "#ffffff"
  rosso-testo: "#b81d1d"
  verde-testo: "#0b7a33"
  giallo-testo: "#8f6a00"
typography:
  display:
    fontFamily: "'Saira Condensed', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "56px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.02em"
    fontFeature: "tnum"
  headline:
    fontFamily: "'Saira Condensed', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.04em"
  title:
    fontFamily: "'Saira Condensed', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "0.03em"
  body:
    fontFamily: "Barlow, 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 500
    lineHeight: 1.4
  body-small:
    fontFamily: "Barlow, 'Helvetica Neue', Helvetica, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "'Saira Condensed', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    letterSpacing: "0.24em"
  button:
    fontFamily: "'Saira Condensed', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    letterSpacing: "0.16em"
    fontVariation: "oblique 9deg"
rounded:
  none: "0px"
  timbro: "3px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
  xl: "28px"
  bordo-pagina: "20px"
  bordo-tablet: "32px"
components:
  button-primary:
    backgroundColor: "{colors.rosso-ingranaggio}"
    textColor: "{colors.su-rosso}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 22px"
    height: "56px"
  button-go:
    backgroundColor: "{colors.verde-ingranaggio}"
    textColor: "{colors.su-colore}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 22px"
    height: "56px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.tasto}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 22px"
    height: "56px"
  button-ghost-hover:
    textColor: "{colors.testo}"
  icon-button:
    textColor: "{colors.tasto}"
    rounded: "{rounded.none}"
    size: "44px"
  card:
    backgroundColor: "{colors.superficie}"
    rounded: "{rounded.none}"
    padding: "14px"
  input:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.testo}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "52px"
  riga-appello:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.testo}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "56px"
  scheda:
    backgroundColor: "transparent"
    textColor: "{colors.testo-spento}"
    rounded: "{rounded.none}"
    height: "44px"
  scheda-attiva:
    backgroundColor: "transparent"
    textColor: "{colors.testo}"
  chip:
    textColor: "{colors.testo-secondario}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "44px"
  tablet-tessera:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.testo}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "84px"
---

# Design System: ODS Corsi

## Overview

**Creative North Star: "Il Tabellone di Palestra"**

ODS Corsi è segnaletica di sala prima che interfaccia. Si usa in piedi, col telefono in una mano durante l'appello, da un tablet appeso al muro guardato da due metri, dal computer della reception tra una telefonata e l'altra. Ogni scelta visiva risponde a quella scena: fondo nero pieno, i cinque colori degli ingranaggi del marchio usati come segnali, lettere condensate in maiuscolo obliquo che si leggono dalla porta, bersagli alti quanto un dito di fretta. *Prima si legge da lontano, poi si fa bello* (lo dice il codice stesso).

La densità è quella di un tabellone: poche cose, grandi, con contrasto netto. Niente angoli arrotondati, niente ombre decorative, niente sfumature: la profondità la fanno i bordi da 2px e il passaggio da `superficie` a `superficie-alta`. Lo stato si capisce dal colore del bordo e dal segno grande a sinistra prima ancora di leggere il nome. L'aspetto è uno solo, quello del sito della palestra: fondo azzurro, superfici bianche, inchiostro blu scuro, blu e giallo. Il nero, il bianco e il Tatami sono stati tolti, col tasto che li cambiava.

Il sistema rifiuta l'aspetto da SaaS generico: niente card morbide con ombra, niente pillole arrotondate, niente gradienti, niente icone decorative dove basta una parola in maiuscolo.

**Key Characteristics:**
- Nero palestra (`#121212`) come fondo, superfici a gradini tonali, bordi 2px pieni.
- Cinque colori del marchio, ciascuno con un solo significato (rosso azione/errore, verde fatto/presente, giallo avviso/prova, blu informazione, testo).
- Saira Condensed obliqua 9° per tasti e titoli, Barlow per il testo corrente.
- Raggio zero ovunque, tranne il timbro kanji.
- Misure dettate dal tocco: righe da 56px (48px nell'appello sul telefono), tasti tablet da 60–96px.
- Etichette spaziate (0.12–0.24em) in maiuscolo come struttura della pagina.

## Colors

Gli azzurri e l'inchiostro del sito con i segnali puri presi dagli ingranaggi del logo.

### Primary
- **Rosso Ingranaggio** (#e4292a): ciò che manca o non va — l'assenza nell'appello, il SENZA APPELLO, i dati mancanti, gli errori — e, in segreteria, solo i tasti di ciò che non si annulla (FAI LA RICEVUTA, STAMPATO CANCELLALO, IMPORTA). Fuori dalla segreteria resta anche l'azione principale (`btn-primary`, avvio del timer) e il timbro kanji. Non è un colore dei corsi.  come testo piccolo diventa **Rosso Testo** (`--rosso-testo`: #b81d1d), perché il rosso del marchio si ferma a 3,8:1.

### Secondary
- **Verde Ingranaggio** (#12913f): conferma e presenza. Come testo piccolo diventa **Verde Testo** (#0b7a33, `--verde-testo`), come il giallo. Tasto `btn-go`, "SEGNA LA PRESENZA" del tablet, riga presente, conteggio completo, toast di conferma.

### Tertiary
- **Giallo Ingranaggio** (#f4c31b): avviso e attenzione. Bordi delle prove, spia della coda offline, giorno di oggi, bollino PROVA. Come testo diventa **Giallo Testo** (#8f6a00), perché il giallo puro sul bianco non si legge.
- **Blu Ingranaggio** (#14709f): informazione quieta. I puntini delle lezioni nella striscia dei giorni, le barre delle statistiche.

### Neutral
- **Fondo** (#eef5fa): fondo di pagina; il testo sopra i colori del marchio (`su-colore`) è l'inchiostro #0d2a3d.
- **Superficie** (#ffffff): card, righe, campi.
- **Superficie Alta** (#cfe6f4): stato selezionato (giorno scelto, scheda attiva, chip premuto).
- **Menu** (#0d2a3d): la colonna del menu di segreteria, con testo bianco e azzurro. **Menu aperta** (#1d4560) è la voce aperta, un gradino più chiaro; **Menu piede** (#0a2232) il piede fisso, uno più scuro.
- **Riga** (#cfe6f4): i bordi di ogni contenitore e tasto; anche divisori e linea dei titoletti.
- **Riga Campo** (#14709f): il bordo dei campi, delle scelte del modulo e del tasto INDIETRO, a 3:1 sul fondo (WCAG 1.4.11); il resto resta su `Riga`.
- **Tratteggio** (#14709f): bordi tratteggiati di "aggiungi" e del riquadro firma.
- **Testo** (#0d2a3d) e **Testo Spento** (#46606f): due gradini di testo, dal nome al segnaposto (il segnaposto dei campi usa lo Spento: è l'unica indicazione di cosa scrivere e deve leggersi). `Testo Secondario` è uguale a `Testo`.
- **Tasto** (#0d2a3d): il testo dei tasti a linea a riposo.
- **Tinte** (`--tinta-rosso` #fbe9e9, `--tinta-giallo` #fcf6e6, `--tinta-verde` #e3f2e8, `--tinta-neutro` #e6eef3): il fondo della pastiglia di un tag con l'icona; il testo resta nel colore pieno del segnale.

### Named Rules
**La Regola del Segnale Unico.** Ogni colore del marchio ha un significato e uno solo. Il rosso non decora, il verde non è "brand": se un elemento è verde, qualcosa è fatto o presente. In segreteria il rosso dice solo «manca» o «non si torna indietro». Nella settimana è rosso solo il SENZA APPELLO; istruttore? e sala? sono grigi, perché sono buchi del corso e il rosso lo hanno in CORSI. Le lezioni passate con l'appello fatto si fanno da parte (fondo trasparente, bordo tenue). In DA FARE il numero è rosso solo per ciò che è già un guaio (appelli, certificati mancanti, quote); giallo (`giallo-testo`) per ciò che aspetta una risposta o scade presto, come i numeri del menu; le stampe stanno in una riga neutra in fondo.

**La Regola dei Colori dei Corsi.** Un corso si colora fra Blu, Viola (#8b5cc4, fuori dal marchio, scelto apposta per non essere un segnale), Giallo e Verde. Mai Rosso (`supabase/26-colori-corsi.sql`).

**La Regola della Tinta del Corso.** Il colore di un corso arriva come `--tinta` e vive solo su un bordo spesso (sinistra 6–8px, o in alto 4–6px). Mai come fondo pieno.

**La Regola del Testo sul Colore.** Sopra verde, giallo e blu pieno il testo è `su-colore` (#0d2a3d). Sopra il rosso è bianco (#ffffff): il nero si ferma a 4,1:1, il bianco arriva a 4,5:1.

## Typography

**Display Font:** Saira Condensed (con 'Helvetica Neue', Arial)
**Body Font:** Barlow (con 'Helvetica Neue', Helvetica, Arial)

**Character:** Una condensata sportiva, da tabellone, inclinata di 9° come il lettering del marchio, accanto a una grottesca morbida e leggibile per nomi e frasi. I font sono serviti in locale da `public/fonts` (licenza OFL), nessuna richiesta a Google.

### Hierarchy
- **Display** (700, 56px, 1): l'ora del tablet di sala; il conteggio dell'appello a 46px (40px nella testa corta dell'istruttore, 22px sulla riga sola dell'appello sul telefono). Numeri tabellari.
- **Headline** (700, 34–40px, 1): titolo di sezione della segreteria, nome della sala sul tablet, lezione aperta (38px).
- **Titolo di gruppo** (700, 26px, 1, riga 2px `riga` sopra): un gruppo di riquadri dentro una sezione lunga (i gruppi di IMPOSTAZIONI), la scheda di un iscritto.
- **Title** (700, 19–22px, 1.05): nome della lezione, ora, nome sul tablet (22px), tasti.
- **Body** (Barlow 500, 17px, 1.4): nomi nell'appello, campi, testo dei moduli.
- **Body small** (Barlow 400, 13–15px, 1.35–1.5): note, dettagli, frasi sotto i titoli, in `testo-spento`.
- **Label** (Saira 700, 11–16px, 0.12–0.24em, maiuscolo): titoletti di sezione con la riga, etichette dei campi, bollini, fasi.
- **Valore di un campo in sola lettura** (`.sg-valore`, scheda iscritto): Barlow 500 16px, `testo` (`testo-spento` se manca, con «—»). Sta sotto la sua etichetta, che è più piccola e spenta: i due non si confondono.

### Named Rules
**La Regola dell'Obliquo.** L'obliquo 9° (`.ob`, `font-style: oblique 9deg`) è per i tasti e il marchio. Non per il testo corrente.

**La Regola dei Numeri Tabellari.** Orari, conteggi e prezzi usano `.num`/`.cond` con `tabular-nums`: le cifre non ballano quando cambiano.

**La Regola del Maiuscolo Spaziato.** Le etichette sono maiuscole e spaziate largo (0.12–0.24em); i nomi delle persone mai. Eccezione: le voci del menu di segreteria stanno a 0.1em da 768px, perché nessuna vada a capo accanto al suo numero.

## Layout

Telefono prima: una colonna con 20px di margine laterale, la testata col marchio a sinistra e le schede che vanno a capo sotto. Da 640px il contenuto si centra in una colonna di 720px; da 768px le iscrizioni vanno in due colonne; da 960px (`LARGO` in `lib/largo.ts`) calendario e appello si affiancano (`minmax(380px, 460px)` + resto), ciascuno col suo scorrimento, e l'appello diventa una griglia `auto-fill minmax(260px, 1fr)`.

La segreteria è un'app da scrivania: menu fisso di 240px a sinistra, corpo con 36px di margine e 18px tra i blocchi, tabelle larghe; sotto i 1000px le colonne si impilano. Il tablet di sala usa 32px di margine (16px sotto i 900px), griglie a tessere `minmax(190px, 1fr)` e due colonne `1fr 380px` in orizzontale.

Ritmo: gap 4px tra caselle sorelle (giorni, schede), 6–8px tra righe d'elenco, 10–14px dentro le card, 18–28px tra sezioni. Le altezze rispettano `dvh` e le safe area (`--safe-t`, `--safe-b`).

**La Regola del Dito di Fretta.** Nessun bersaglio sotto 44px; le righe dell'appello stanno a 56px, i tasti del tablet a 60–96px. Le misure non sono estetica.

L'eccezione, decisa dall'utente il 2026-11-13: sotto i 960px l'appello dell'istruttore va a tutto schermo, senza testata né barra delle pagine, con le righe a 48px (6px fra l'una e l'altra), la testa a 90px col conto su una riga sola e senza TUTTI PRESENTI, e la frase sui non segnati dentro CHIUDI come seconda riga (Inter 12px 600 minuscolo, l'unico testo di un tasto che non è maiuscolo). Così si vedono circa dieci nomi invece di quattro.

## Elevation & Depth

Piatto per scelta. La profondità è tonale (`nero-palestra` → `superficie` → `superficie-alta`) e di contorno (bordo 2px `riga`, che diventa `testo` quando l'elemento è selezionato o un pannello è in primo piano). Le ombre esistono solo per ciò che galleggia davvero sopra il contenuto.

### Shadow Vocabulary
- **Pannello flottante** (`box-shadow: 0 16px 50px rgba(0, 0, 0, 0.45)`): le playlist del tablet aperte sopra il piede.
- **Fascia di conferma** (`box-shadow: 0 -12px 40px rgba(0, 0, 0, 0.6)`): la fascia in basso del tablet dopo un tocco.
- **Lettore in angolo** (`box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35)`): il player YouTube rimpicciolito.
- **Velo** (`rgba(0, 0, 0, 0.6)`): sotto cassetti e dialoghi della segreteria.

### Named Rules
**La Regola del Bordo che si Accende.** Selezione e fuoco si mostrano col bordo che passa a `testo` (o al colore dello stato), mai con un'ombra.

## Shapes

Squadrato. Raggio zero su tasti, card, campi, schede, chip, dialoghi e cassetti. I contorni sono pieni da 2px (3px su tessere e chip del tablet, che si guardano da lontano); tratteggiati quando indicano qualcosa da aggiungere, da firmare, o un dato letto e non scritto. La tinta di un corso è una barra spessa sul lato sinistro o in alto. L'unica eccezione al raggio zero è il **timbro kanji** degli istruttori (3–6px, bordo rosso), i piccoli raggi 2–4px delle barre nelle statistiche e della barretta di 30 GIORNI nell'elenco ISCRITTI, i pallini di 8px dei segni di stato dell'elenco, e le pastiglie tinte del look sito (i tag con l'icona e il titolare nella colonna FAMIGLIA di ISCRITTI, raggio 999px).

## Components

### Buttons
Decisi e da palestra: maiuscolo, obliquo, spaziato largo.
- **Shape:** squadrato (0px), alto 56px sul telefono (`.btn`), 48px in segreteria (`.sg-btn`), 60–88px sul tablet (`.tb-btn`).
- **Primario:** fondo Rosso Ingranaggio, testo `su-rosso` (bianco), Saira 700 19px, 0.16em, obliquo 9°, padding 0 22px.
- **Primario in segreteria** (`.sg-btn-pieno`): nel look del sito fondo `giallo`, testo `su-colore`, uno solo per testata o riquadro; si legge come tasto principale senza usare il rosso. `.sg-btn-rosso` (testo bianco) è solo per ciò che non si annulla. Le azioni «crea» (Nuovo iscritto, Nuovo movimento) portano l'icona aggiungi, mai un «+» scritto a mano.
- **Testata di pagina in segreteria** (`Testa` in `comune.tsx`, `.sg-testa`): titolo e frase sotto a sinistra, le azioni a destra in `.sg-testa-azioni`, allineate in alto, tasti alti 44px; sotto i 1000px le azioni vanno sotto il titolo, mai fra il titolo e la frase. Un rimando a un'altra pagina non è un tasto: è un `sg-link` nella frase sotto (in PRESENZE, «Statistiche del mese»), che lì resta testo in linea.
- **Link e intestazioni ordinabili** (`.sg-link`, `.sg-ordina`): alti 44px da sé (`inline-flex`), senza area di tocco allargata a parte.
- **Scheda di un movimento** (`MovimentoAperto` in `Contabilita.tsx`): in testa una riga 14px `testo-spento` (origine · cassa · data, col lucchetto che spiega cosa non si cambia), sotto l'importo `.sg-movimento-cifra` 44px (40px sul telefono) col segno Entrata/Uscita. La persona sta in `.sg-movimento-persona`, bordo 2px `blu`, con le iniziali in un cerchio 44px bianco su `blu` (`.sg-iniziali`, `aria-hidden`: è l'unica forma tonda, perché è una persona e non un tasto), il nome 20px, «Apri scheda →» e il ⋯ di `MenuAzioni` (Cambia persona, Scollega); Da assegnare va dentro la card. Il piede `.sg-movimento-piede`, sotto un filetto 2px `line-soft`: «Annulla movimento» (`sg-link sg-pericolo`) a sinistra, Salva a destra e solo quando c'è qualcosa da salvare; sul telefono Salva va in cima, 24px sopra l'annulla.
- **Vai:** fondo Verde Ingranaggio, per confermare una presenza o un invio.
- **Linea / Ghost:** bordo 2px `riga`, testo `tasto`; al passaggio bordo `testo-spento` e testo `testo` (120ms).
- **Tratteggiato:** bordo 2px tratteggiato `tratteggio`, largo quanto la colonna, per "aggiungi".
- **Disabilitato** (in segreteria): blocco `superficie-alta` senza bordo, testo `testo-spento`, `not-allowed` — non somiglia né al tasto pieno né a quello a linea; accanto, il motivo («Scrivi il titolo»). Altrove opacità 0.4.
- **Fuoco:** contorno 2px `testo` con 2px di distanza.

### Icon Button
Quadrato 44px con bordo 2px `riga` e segno in `tasto`; quando contiene una parola si allarga (`.icon-btn.testo`).

### Icone
Un elenco solo (`ICONE` di `src/lib/icone.ts`, `Icona` di `Icons.tsx`, libreria `Icona.dc.html`): a linea, 24×24, punte tonde, `currentColor`, tratto 1,75 (2,5 sul tablet, che si guarda da lontano). Il timer le prende dallo stesso elenco. L'icona sta prima della parola e non la sostituisce (`aria-hidden`); un tasto con la sola icona ha il suo nome per chi legge lo schermo.
- **Tasti di segreteria:** solo le azioni ricorrenti (salva, annulla, aggiungi, cerca, elimina, scarica, stampa, copia, importa, modifica, chiudi) prendono l'icona da sole (`iconaAzione`); le altre restano in parola.
- **Testate delle tabelle:** ▲ ▼ ↕ sono le icone crescente, decrescente, ordina a 14px (`iconaVerso`); in ISCRITTI, MOVIMENTI e PRESENZE ISTRUTTORI una colonna può avere l'icona davanti alla parola.
- **Tag nel look sito:** con l'icona il tag diventa una pastiglia tinta (`--tinta-*`), senza bordo. Il CSS non aggiunge più segni davanti alla parola dei tag (✕ … ✓ tolti il 2026-11-11): lo stato lo dicono bordo, colore e parola.

### Chips & Schede
- **Chip** (`.sg-chip`): 44px, bordo 2px, Saira 13px 0.12em; premuto: bordo `testo` e fondo `superficie-alta`. Variante piena: fondo `testo`, testo `nero-palestra`.
- **La famiglia** (`.famiglia-chip`, modulo a passi): con più persone, sotto l'avanzamento dopo PER, in ogni passo tranne l'ultimo, una pastiglia per persona (`Chip`: un `.sg-chip` col nome in maiuscolo, a capo). Quella che si sta scrivendo è accesa; le altre portano un `.sg-tag` giallo col numero delle cose che mancano. Chi si iscrive da solo non la vede nei passi. Il foglio (`.foglio`) sale dal fondo sotto il velo, largo al massimo 520px, solo quando c'è da scegliere: **CHI AGGIUNGI?** (IO, PAOLO o UN ALTRO ADULTO) o **CHI FIRMA PER LUI?** fra chi può firmare, poi AGGIUNGI e ANNULLA a tutta larghezza. Con più persone il totale sopra la barra è quello della famiglia: una cifra per persona e lo sconto a parte («Luca 155 € + Paola 350 € − sconto famiglia 60 €»).
- **Segmenti** (`Segmenti`, `.sg-segmenti`): una scelta fra poche che si escludono (periodo, vista) in un pezzo solo, bordo 2px `testo`, voci alte 44px separate da un filo 1px `line`, la scelta piena di `blu`, senza segno davanti (`aria-pressed`). Più di quattro voci o più di una parola l'una: è un `FiltroMenu`.
- **FiltroMenu** (`FiltroMenu`, `.sg-filtro-menu`): un filtro fra tante scelte come «Nome Valore ▾» alto 44px, sopra un `<select>` nativo trasparente (l'elenco aperto è del browser). Acceso: fondo `surface-2` (`line` nel look sito), valore 700 e una ✕ da 44px che lo toglie.
- **Stampato** (`CasellaStampato`, `.sg-stampato` in `Contabilita.tsx`; in libreria `RigaMovimentoCompatta` con `stampato`): in MOVIMENTI l'ultima colonna, 88px dopo USCITE (sotto i 960px resta in fondo a destra, riga `44px 1fr 72px`). Casella 24px in un bersaglio 44×44, sotto «chi · gg/mm» in 11px `dim`; spenta sugli annullati. MOSTRA ha «Da stampare · N»: lì la riga appena spuntata resta in vista finché non si cambia filtro. Sulla selezione SEGNA COME STAMPATI è pieno sotto «Da stampare», a linea altrove.
- **FiltroCasse** (`.sg-filtro-menu.sg-casse`, in `Contabilita.tsx`): il filtro CASSE di MOVIMENTI a scelta multipla; chiuso è un `FiltroMenu`, aperto un elenco con una casella per cassa sotto il tasto, fuori dal riquadro (niente `overflow:hidden`).
- **Riquadro dell'elenco** (`.sg-elenco`): filtri, riga di stato, testata e righe in un riquadro solo; fuori restano titolo, azioni della pagina (nella testata) e numeri. La riga di stato (`.sg-elenco-stato`, fondo `bg`, `role="status"`) dice quanti e quali filtri, con una **pillola** per filtro acceso (`.sg-pillola`: alta 44px, bordo 1.5px `testo`, testo coi puntini se non ci sta, ✕ da 44px) e «Togli i filtri».
- **Icone di VOCE e CASSA** (`iconaVoce`, `iconaCassa`, `ICONE_CONTI`): accompagnano la parola, non la sostituiscono; una voce o una cassa senza icona sua resta senza.
- Nel look sito Segmenti, FiltroMenu e pillole prendono il bordo `riga-campo` e il raggio 6px; la scelta è `blu` pieno con testo bianco.
- Nel look sito la segreteria è più leggera: titolo di pagina 28px (24px sul telefono), dritto; tasti a linea e tratteggiati, chip, campi, scelte, Segmenti e FiltroMenu con il bordo da 1px; i numeri di COSA MANCA, DA FARE e OGGI 28px 600. COSA MANCA e le cifre di OGGI stanno in un contenitore solo, divise da filetti da 1px `line`. Le righe del Banco non hanno bordo: lo stato è un punto da 8px davanti al titolo (rosso se blocca, `giallo-testo` se presto), titolo Inter 17px 600.
- **Schede** (`.scheda`): linguette in fila, non tasti: Barlow 15px 500 `testo-spento`, senza obliquo né spaziatura, alte 44px, fondo trasparente e bordo sotto di 3px trasparente; attiva: bordo sotto 3px `giallo` (`giallo-testo` nel look del sito), testo `testo` 700. `role="tablist"`, `tab` e `aria-selected`.
- **Schede della scheda iscritto** (`.sg-schede-scheda`): le stesse `.scheda`, quattro (PERSONA, DOCUMENTI, QUOTA E PAGAMENTI, CORSI). Se c'è qualcosa da sistemare la linguetta lo dice a parole: puntino ● e parola Saira 11px 0.1em (DA SISTEMARE, DA PAGARE, IN MODIFICA), `giallo-testo` o `rosso-testo`; sulla linguetta accesa il giallo diventa `testo` (il contrasto). Sotto i 1000px stanno tutte nella larghezza, in colonna, col segno sotto il nome e QUOTA per QUOTA E PAGAMENTI; il lettore schermo legge il nome intero. Il piede della scheda (`.sg-scheda-piede-fisso`: MODIFICA, DISATTIVA, UNISCI…) è sticky in fondo, fondo `superficie`.
- **Schede della scheda del personale** (`.sg-schede-scheda.sg-schede-personale`, `src/lib/schedePersonale.ts`, libreria `SchedePersonale.dc.html`): le stesse `.scheda`, in ordine DATI (solo a chi insegna), PRESENZE (solo a chi sta in sala), ACCESSO, PERSONA, ognuna con la sua icona a tratto; sotto i 1000px alte 61px tutte, perché «● IN MODIFICA» (`giallo-testo`, solo su PERSONA e solo se si guarda un'altra scheda) sta sotto il nome. Il piede non c'è più: TOGLI L'ACCESSO ed ELIMINA stanno nel menù «Altro ▾» (`MenuAzioni`) in testata. `Riga` con `icona` (18px, gap 8px, `ICONE_SEZIONE_PERSONALE`) apre ogni sezione.
- **Tab della pagina dell'iscritto** (`AreaIscritti.tsx`, libreria `SchedeArea.dc.html`): le stesse `.sg-schede-scheda`, tre (LEZIONI, IN REGOLA, NUCLEO) o due per chi non è titolare, sempre a tutta larghezza, nel look sito. Su IN REGOLA il segno ● DA SISTEMARE (`giallo-testo` o `rosso-testo`, il peggiore) se certificato o quota non vanno; il lettore schermo lo legge nel nome.
- **Chip persona** (`.mia-chip-tasto`, libreria `ChipPersona.dc.html`): nel nucleo, in cima alla pagina dell'iscritto, una per persona (TU, poi i nomi). Alta 44px, nome Saira 14px 700 0.08em e sotto lo stato Saira 11px 700 0.04em: IN REGOLA in `dim`, ● DA SISTEMARE in `giallo-testo` o `rosso-testo` (il peggiore); accesa: fondo `superficie-alta`, bordo `testo`, e il giallo diventa `testo` (il contrasto). Il lettore schermo legge «nome, stato».
- **Riga avviso** (`.riga-avviso`, libreria `RigaAvviso.dc.html`): sotto il nome, l'avviso più urgente in una riga che è un tasto: alta almeno 44px, barra a sinistra di 5px `giallo` (o `rosso` per un guaio), testo 14px, a destra «IN REGOLA ›» Saira 12px 700 0.1em `dim`. Porta al tab IN REGOLA e lì non c'è; con più avvisi aggiunge «(+N)».
- **Sollecito su WhatsApp** (`.sg-sollecito`, `Sollecito.tsx`): sotto i timbri della scheda iscritto, solo se quota o certificato sono da sistemare. È un `.sg-riquadro` con la barra inset di 4px `giallo-testo` a sinistra (una cosa da fare, non un guaio), gap 10px: SOLLECITO SU WHATSAPP (`.sg-etichetta`), i motivi in frasi intere 16px 600 col loro tono (`rosso-testo` o `giallo-testo`), il messaggio su fondo `bg` 14px `testo-secondario` (raggio 6px nel look sito), poi **Apri WhatsApp** pieno (un link `wa.me` in un'altra scheda) con accanto «A … · telefono» 14px `testo-secondario`, che sotto i 600px va sotto e il tasto a tutta larghezza. Il numero che sembra fisso: una frase `giallo-testo`. Senza telefono, o scritto male, niente tasto: la frase in `rosso-testo` e **Vai a PERSONA** a linea. In fondo «Sollecitato l'ultima volta il … alle … da …» 14px `testo-spento`.
- **Elenchi di PRESENZE** (`.sg-elenco`, `RigaElenco` in `Presenze.tsx`): ogni sezione (CHI SI STA PERDENDO, APPELLI MANCANTI, PROVE, REGISTRO DEL MESE) è un elenco bianco col titoletto e il conto in testa (`.sg-elenco-testa`); PROVE e il registro sono `<details>` chiusi, col segno ⌄/⌃ a destra. APPELLI MANCANTI con qualcosa dentro ha il bordo sinistro 4px `rosso`. Una riga (`.sg-riga-elenco`) è alta almeno 56px, padding 6px 16px, filo 1px `riga-tenue` sopra, fondo `fondo` al passaggio: a sinistra il titolo 15px 600 e sotto 13px `testo-spento` (tagliati con «…»), poi lo stato (`SegnoStato`) o la cifra 15px 700 tabellare, e la › `testo-spento`. Tutta la riga apre (il tasto la copre con un `::after`); un `tel:` dentro resta sopra e si tocca da solo. Il fuoco segna tutta la riga (3px `testo`).
- **Elenco ISCRITTI** (`.sg-riga-iscritti`, `Iscritti.tsx`; le parole le decide `statoPerElenco` in `src/lib/segreteria.ts`): colonne NOME · FAMIGLIA · CERTIFICATO · QUOTA · CORSI · CONTATTO · 30 GIORNI (· WHATSAPP col sollecito), righe alte uguali. FAMIGLIA dice il cognome del titolare su tutte le righe del nucleo (`nomeFamiglia`, il nome intero nel title): sul titolare una pastiglia `surface-2` con la casa 14px e il cognome 700 (`.sg-famiglia-pastiglia`, padding 2px 8px), sui familiari la casa e il cognome sottolineato `blu`, che apre la scheda del titolare (`.sg-famiglia-titolare`); sotto i 1200px la famiglia va sotto il nome. Ogni cella di stato mostra solo i guai: un pallino di 8px del colore dello stato (`rosso-testo`, `giallo-testo`) e la parola 14px 500 dello stesso colore (`.sg-segno-elenco`, `SegnoStato` di `comune.tsx`: lo stesso segno in CONTABILITÀ, col verde per il fatto, e in PRESENZE). Il file di certificato di prima è «Da archiviare» in giallo nella colonna CERTIFICATO; a posto, un ✓ `verde-testo` 18px col nome «In regola» per chi legge lo schermo; una nota grigia («Non serve», «Archiviato») in `testo-spento`. CORSI mostra i primi due e «+N» (il title li ha tutti; col filtro Corsi scaduti tutti). Davanti al contatto l'icona del telefono o della busta. Sotto 30 GIORNI il numero «x/y» e una barretta alta 5px, larga al massimo 56px, raggio 3px, piena in proporzione, gialla se viene poco. Sui chip dei filtri il conto « · N», che segue ricerca e corso. Fra 768 e 1000px CORSI e CONTATTO non ci sono. Sotto i 768px quattro colonne (NOME, CERTIFICATO, QUOTA, 30 GG) e le testate di CERTIFICATO e QUOTA sono icone (foglio con la croce, euro) con l'area di tocco allargata; certificato e quota si leggono a parole sotto il nome (`.sg-stato-telefono`), i nomi dei corsi solo nella scheda.
- **Sollecito nell'elenco** (`.sg-cella-sollecito`, `CellaSollecito` in `Sollecito.tsx`): solo coi filtri del sollecito (Senza certificato valido, Certificato in scadenza, Compiono 6 anni, Da pagare, Non in regola; mai nelle viste di Pagato nel vecchio programma e Possibili doppioni) l'elenco ISCRITTI ha in fondo la colonna WHATSAPP (`.sg-etichetta`, 150px). Nella cella il tasto **WhatsApp** a linea alto 44px (in un elenco i tasti sono tanti: il giallo pieno resta uno per schermata), che apre `wa.me` e segna il sollecito senza aprire la scheda; sotto il perché, 13px: Sembra un fisso `giallo-testo`, Manca il telefono e Telefono da correggere `rosso-testo`, Solo la tessera `testo-spento`, Quota pagata nel vecchio programma: da segnare `giallo-testo`; poi «Sollecitato il 14/10 da …» o «oggi alle …» 12px `testo-spento`. Sotto i 768px la cella va sotto la riga, su tutta la larghezza, col tasto largo e 8px sotto. Dopo il tasto l'Avviso con **Annulla** (un quarto d'ora); con la colonna sta a sinistra, sopra i nomi, per non coprire il tasto della riga dopo.
- **La scheda di una gara** (`SchedaGara` in `Gare.tsx`, finestra al centro): in testa una striscia di quattro numeri (`.sg-gara-numeri`, `NumeroGara`: etichetta 11px 0.14em `sec`, cifra 20px 700; ATLETI, CERTIFICATO A POSTO «x su n», DA INCASSARE (X A TESTA) `rosso-testo`, INCASSATO `verde-testo`; gli ultimi due solo con una quota e a gara non annullata), poi il `Riquadro` stretto `guaio` con i nomi di chi non ha il certificato valido (barra rossa di 4px a sinistra: vale per ogni `Riquadro` guaio). Ogni atleta è una riga a due piani (`.sg-gara-atleta`): a sinistra nome, «anno · corso», tag del certificato e nota; a destra la quota con Incassa e il tasto ✕ quadrato 44px (`aria-label` «Togli … dalla gara»), che c'è solo se l'atleta non ha pagato. Niente colonne con testata: i tasti non sbordano mai. I tasti della gara stanno nel piede sticky (`.sg-gara-piede`, bordo sopra): Aggiungi atleti è il pieno, a destra; sotto i 700px il piede è una griglia a due colonne con Aggiungi atleti in cima.
- **Scelte del modulo di iscrizione** (`.modulo-corso`): bordo 2px `riga`, quadratino da 22px a sinistra; scelta = bordo `testo`, fondo `superficie-alta`, quadratino con ✓ (più risposte) o ● (una sola) in `testo`. Non è verde: scegliere non è fatto. È verde solo il file caricato, e nel vestiario la scheda di un capo con la taglia scelta: lì scegliere mette il capo nell'ordine, come un file caricato. Sotto il nome di un corso, età e orari del listino in Barlow 13px `testo-spento` (`testo-secondario` sul tasto scelto, per il contrasto); con la data di nascita, sotto i corsi della sua età vengono i gruppi SENZA FASCIA D'ETÀ e ALTRI CORSI, ciascuno dopo la sua etichetta; se si sceglie un corso fuori età, sotto l'ultimo gruppo un avviso in `giallo-testo` lo nomina. Il **COMUNE dal CAP** (modulo a passi): un comune solo si scrive nel campo, con sotto la nota in `giallo-testo` («Dal CAP …»); fino a sei comuni, sotto il campo la frase 14px e i comuni come scelte `una` affiancate (`SceltaCorsi`); più di sei, una tendina `.campo` con l'etichetta «IL CAP … È DI N COMUNI». Nella scheda iscritto della segreteria (DATI ANAGRAFICI) è lo stesso, coi componenti della segreteria: nota del `Campo`, comuni come `.sg-chip`, tendina `.sg-campo`. Per chi si aggiunge in famiglia l'elenco comincia con **ALLA STESSA ORA DI** e il nome della prima persona, etichetta in `giallo-testo` (`.modulo-etichetta-stessa-ora`); poi SUBITO PRIMA O DOPO e NEGLI STESSI GIORNI, poi GLI ALTRI CORSI PER LA SUA ETÀ (staccati come gli altri gruppi, `.modulo-altri`), SENZA FASCIA D'ETÀ, ALTRI CORSI. Nei gruppi in cima, sotto il nome di ogni corso, l'età del listino e poi l'orario del calendario a pezzi (`TestoAPezzi`): i giorni che vanno con la prima persona, e l'ora di una fascia che ne ha almeno uno, in `.orario-evidenza` (700, `testo`), il resto `testo-spento`. L'evidenza è solo per gli occhi: il testo letto è l'orario intero.
- **Avanzamento** (`.avanza`, modulo a passi): sopra, una riga con RICHIESTA DI ISCRIZIONE in Saira 12px 0.18em `testo-spento` e, in prova, il bollino PROVA a destra (`.passo-intesta`), con accanto, nei passi che si possono riempire, **RIEMPI** (`.passo-riempi`: alto 44px, bordo 2px tratteggiato e testo `giallo-testo`, Saira 14px 0.14em, senza fondo). Poi tre tappe affiancate (CHI, IL CORSO, PAGA E MANDA), gap 10px, larghe quanto i loro passi: un segmento per passo alto 6px e gap 3px (fatti `verde`, quello di adesso `testo`, gli altri `riga`) e sotto il nome in Saira 12px 0.14em: `testo` la tappa di adesso, `verde-testo` con ✓ quella finita, `testo-spento` le altre. Sotto, il nome del passo, corto e senza articolo, in Saira 24px 700 0.12em `testo`. Il numero a schermo non c'è; per chi legge lo schermo dice «Passo N di N: nome». In famiglia, sotto, la riga **PER** (Saira 13px 0.16em `testo-spento`) e le pastiglie, con un filo 2px `riga-tenue` sotto (`.passo-per`). In fondo al passo, nel flusso e non sticky, sopra la barra: «Hai bisogno di aiuto? Chiama o scrivi.» (14px `testo-secondario`) e i tasti CHIAMA e SCRIVI (WhatsApp), con un filo 2px `riga-tenue` sopra (`.passo-aiuto`).
- **Barra del passo** (`.barra-passo`): resta in fondo allo schermo (sticky), con bordo sopra 2px `riga` e fondo del tema. Sopra i tasti: cosa manca in una riga sola, alta 44px a prescindere da quante voci sono (titolo «MANCANO N» in `rosso-testo`, il tasto «VAI A: prima voce» con bordo 2px `rosso`, e ▾ con bordo `riga-campo` che apre l'elenco; ogni voce è un tasto alto 44px che porta al campo, l'elenco scorre dentro la barra fino a 30dvh; Saira 13px 0.12em) oppure, se non manca niente, la nota con ✓ `verde-testo`. Sotto: INDIETRO largo 110px e AVANTI che prende il resto, principale, o `vai` verde all'ultimo passo, che manda. Quando INDIETRO chiede (due tocchi), la domanda prende tutta la riga e AVANTI scende sotto. Nei passi del corso e dei documenti, sopra la barra sta sempre il **totale**: dentro la barra, nella colonna del modulo, senza fondo, con un filo 2px `riga` sotto; a sinistra TOTALE (o TOTALE FAMIGLIA, con più persone) in Saira 12px 0.18em `testo-spento` e sotto cosa lo compone in una riga (13px `testo-spento`, si taglia con «…»), a destra la cifra in Saira 34px 700 `testo`. Sta solo al passo del corso, dove ogni scelta la cambia; a PAGAMENTO il conto è il contenuto del passo; senza corso scelto non c'è.
- **FAMIGLIA** (modulo a passi, il passo prima di PAGAMENTO): la domanda «Iscrivi anche qualcuno della tua famiglia?» (o «qualcun altro della famiglia?» per un bambino) in `.passo-titolo`; il riquadro dello sconto (`.famiglia-sconto`: `.card` col bordo 2px `verde`, fondo `superficie`), «−20%» in Saira 30px 700 `verde-testo`, SCONTO FAMIGLIA in Saira 13px 0.16em `verde-testo` e la frase in Barlow 14px; poi due carte (`Riquadro`), una per un bambino e una per un adulto: il titolo in Saira 22px 700 0.04em (`.famiglia-carta-titolo`), la frase in `testo`, fino a tre righe di corsi proposti (`.famiglia-carta-ora`): a sinistra l'etichetta STESSO CORSO, STESSA ORA, SUBITO PRIMA, SUBITO DOPO o STESSI GIORNI col bordo 2px `riga` (Saira 11px 0.16em, `testo-secondario`), accanto il corso in Barlow 14px 600 `testo` e l'orario 13px `testo-spento` a pezzi (`TestoAPezzi`), coi giorni che vanno col tuo orario e l'ora della loro fascia in `.orario-evidenza` (700, `testo`); sopra le righe, solo se almeno una ha l’orario, «In **grassetto** i giorni che vanno col tuo orario.» (`.famiglia-carta-legenda`, Barlow 13px `testo-secondario`, «grassetto» 700 `testo`); quanto si risparmia col primo corso in Barlow 13px 600 `verde-testo` e il tasto tratteggiato (`.btn-dashed`) a tutta riga, «+ AGGIUNGI UN FIGLIO / UN BAMBINO / UN ADULTO». Senza corsi da proporre la carta resta, senza le righe e senza il risparmio. A sei persone al posto delle carte sta il riquadro SIETE IN SEI col tasto CHIAMA. Con più persone, sotto, NEL MODULO e una riga per persona (`Riepilogo`). Nella barra la nota «Nessuno da aggiungere? Vai avanti.» e AVANTI, che da soli (adulto) si chiama AVANTI, SOLO IO. Al passo del corso di chi si è aggiunto, in cima, **ALLA STESSA ORA DI** e il nome della prima persona, etichetta in `giallo-testo` (`.modulo-etichetta-stessa-ora`), col corso già spuntato se è uno solo; poi SUBITO PRIMA O DOPO e NEGLI STESSI GIORNI, ogni corso con l'orario a pezzi come nella carta.
- **PAGAMENTO** (modulo a passi, penultimo passo): una frase `testo` («Un pagamento solo per tutti.» con più persone), l'etichetta IL CONTO (o IL CONTO DELLA FAMIGLIA) e un `Riquadro` stretto con le righe di `.stima` (sconto in `verde`), il totale, la frase «Paga questo totale…», l'IBAN `.iban`, la causale e i tasti COPIA IBAN, COPIA CAUSALE, PAGA CON SATISPAY; sotto, LA RICEVUTA · FACOLTATIVA con un `CaricaFile` solo per tutti e, se il totale è cambiato dopo averla caricata, l'avviso in `giallo-testo`.
- **IL PAGAMENTO del modulo pubblico** (`IlPagamento` in `ModuloIscrizione.tsx`, tema sito; dal nucleo dell'area iscritti resta QUANTO COSTA): QUANTO PAGHI, un `Riquadro` stretto con le righe di `.stima` e il totale, e PAGHI CON, due scelte `una` (Satispay, Bonifico; «In segreteria» non c'è) con la riga sotto il nome, nessuna già scelta, una sotto l'altra sotto i 560px (`.scelta-pago`). Satispay c'è solo nei casi semplici, un corso della sua età con una riga di prezzo nel listino della segreteria: se no la scelta non compare e una frase 14px `testo-spento` dice perché («Niente Satispay per ora: …»). Con Satispay sotto c'è «Paghi in fondo al modulo, prima di mandare la richiesta: 450,00 € con Satispay.» e si paga nella sezione **PAGA**, in fondo, dopo ALTRO (vedi sotto); col bonifico IBAN `.iban`, causale, COPIA IBAN e COPIA CAUSALE e la ricevuta (`CaricaFile`), obbligatoria. La sezione compare dopo aver scelto un corso. Gli importi scritti nelle frasi hanno lo spazio che non va a capo prima di «€».
- **PAGA del modulo pubblico** (in fondo a `ModuloIscrizione.tsx`, con Satispay; tutto quello che si vede lo decide `statoRiquadroPaga` in `src/lib/satispay.ts`): un `Riquadro` stretto dentro `.paga-riquadro`, col bordo 2px `blu` (da pagare), `verde-testo` (pagato), `giallo-testo` (non è andato), `rosso-testo` (non vale più); dentro la cifra `.paga-cifra` (Saira 34px 800, `testo`, `verde-testo` solo da pagato, coi centesimi), la riga «Quota associativa e annuale <corso>.» e la frase, 15px (`Dettaglio` `testo`, `fatto` «✓ Pagati con Satispay alle 15.12. Ora manda la richiesta.», `avviso` che comincia con «! », `guaio`). Sotto, al posto del tasto giallo di oggi, il tasto principale a tutta riga: **PAGA 450,00 € CON SATISPAY** è un link già pronto (si apre al tocco, mai da solo dopo un'attesa), poi **MANDA LA RICHIESTA**; **RIPROVA CON SATISPAY** se non è andato, **CHIAMA LA SEGRETERIA** (`tel:`) se il pagamento non vale più; mentre si prepara, PREPARO IL PAGAMENTO… spento. Finché il resto del modulo non è a posto il tasto non c'è e sotto una riga 14px dice cosa manca («Prima di pagare: …»); sotto il tasto le note 14px («Se chiudi Satispay senza confermare…», «Oppure torna a «Paghi con» e scegli il bonifico.»).
- **PAGA con la carta** (`CampiCarta.tsx`, sotto il riquadro PAGA quando in PAGHI CON c'è Carta): il tasto principale **PAGA 450,00 € CON LA CARTA** apre i campi (al loro posto, e il fuoco va ai campi; ANNULLA lo riporta al tasto). Sopra, solo se il telefono li sa usare, **Paga con Apple Pay** e **Paga con Google Pay** (`.tasto-wallet`: alti 52px, raggio 10px, fondo `black` e testo `su-rosso` (bianco), come chiedono Apple e Google, col bordo 2px `riga-campo` che lo stacca dal fondo scuro; 17px 600), poi «oppure scrivi i dati della carta» 14px `testo-spento` tra due fili `riga`. I quattro campi (NUMERO DELLA CARTA, SCADENZA, CODICE DI SICUREZZA, NOME SULLA CARTA) hanno le nostre etichette `.modulo-etichetta`; dentro li disegna il circuito nei suoi riquadri, coi colori del tema letti al momento (bordo 2px `riga-campo`, `testo` sul fuoco, 17px). Sotto, il tasto principale PAGA 450,00 € (CONFERMO IL PAGAMENTO… mentre lavora, RIPROVA A CONFERMARE se la rete è caduta dopo la conferma), due note 14px e ANNULLA.
- **Ritorno da Satispay** (`RitornoDalPagamento` di `PagamentoOnline.tsx`, a `iscrizioni/?satispay=`): `TitoloEsito` e frasi `.esito-testo`: PAGAMENTO RICEVUTO in `verde` («Torna alla scheda dove hai compilato il modulo e premi MANDA LA RICHIESTA.»), PAGAMENTO IN ATTESA, IL PAGAMENTO NON È ANDATO e PAGAMENTO NON TROVATO in `giallo-testo`, RICHIESTA ARRIVATA · PAGATO se la richiesta l'ha già preso. Nessun tasto prima della richiesta (porterebbe a un modulo nuovo, e si pagherebbe di nuovo); TORNA ALLE ISCRIZIONI solo a richiesta arrivata.
- **Pagamento online** (`PagamentoOnline`, il flusso di prima, a `iscrizioni/?pagamento=`): `TitoloEsito` e frasi `.esito-testo` secondo com'è andato: RICHIESTA ARRIVATA in `giallo-testo` (manca il pagamento, con PAGA 450 € CON SATISPAY), RICHIESTA ARRIVATA · PAGATO in `verde` (quanto, quando, per chi, e TORNA ALLE ISCRIZIONI), IL PAGAMENTO NON È ANDATO in `giallo-testo` (RIPROVA CON SATISPAY). Senza pagamento il titolo è PAGAMENTO.
- **QUANTO COSTA nel modulo di oggi** (`QuantoCosta` di `ModuloIscrizione.tsx`): sotto COME PAGHI, da UNA PERSONA IN PIÙ (la pagina pubblica ha IL PAGAMENTO); `Riquadro` stretto con le righe di `.stima`, il totale, l'IBAN `.iban`, la causale e COPIA IBAN, COPIA CAUSALE, PAGA CON SATISPAY. Senza nome la causale non c'è: al suo posto «Scrivi nome e cognome per la causale.» in `giallo-testo`, e niente COPIA CAUSALE. Dalla pagina pubblica la RICEVUTA DEL PAGAMENTO non ha parola accanto (è obbligatoria); da UNA PERSONA IN PIÙ resta PUOI PAGARE IN SEGRETERIA.
- **Riepilogo** (`.riepilogo`): riquadro `.card` con una riga per cosa, alta almeno 56px, divise da 2px `riga-tenue`. A sinistra il segno, Saira 22px: ✓ `verde-testo` (fatto), – `giallo-testo` (manca una cosa facoltativa), ! `rosso-testo` (non va), oppure il numero della riga («E ADESSO»). Titolo Barlow 600, sotto il dettaglio 13px `testo-spento`. A destra il tasto (MODIFICA, CARICA) alto 44px, bordo 2px `riga`, Saira 13px 0.14em.
- **Bollini** (`.prova-marchio`, `.sg-bollino`, `.sg-tag`, `.sg-segno-regola`): 12px maiuscolo spaziato (11px `.prova-marchio` e `.sg-bollino`, DATI DI PROVA: devono stare nel piede del menu), bordo 2px giallo o fondo pieno; 13px nella testata di un filo delle segnalazioni. `.sg-tag` ha anche il verde (`data-tipo='fatto'`, fondo `verde`, testo `su-colore`) per una cosa a posto: PUBBLICATA nell'elenco delle pagine del SITO. In RICHIESTE ONLINE il pagamento Satispay di una richiesta è un `.sg-tag` con la parola: «Pagata» (`fatto`), «Satispay in attesa» (`aspetta`), «Da restituire» (`manca`, pagata e rifiutata); nella scheda della richiesta la stessa cosa in una frase `.sg-sotto[data-tono]` (`fatto` `verde-testo`, `aspetta` `giallo-testo`, `guaio` `rosso-testo`), come in NUOVA RICEVUTA quando c'è un Satispay da mettere dentro. Nella scheda iscritto, QUOTA pagata con Satispay e senza ricevuta porta il bollino «Senza ricevuta».
- **Fai anche la ricevuta**: nella conferma di REGISTRA IL PAGAMENTO la stessa casella di sopra (`SpuntaDomanda`), già spuntata; qui cambia anche il tasto del sì (`SpuntaDomanda.si`): «Sì, fai la ricevuta» / «Sì, registra senza ricevuta». Tornati al modulo da una ricevuta non fatta parte tolta (`spuntata`). Chi vede CONTABILITÀ legge nel riepilogo «Entra in CONTABILITÀ: <cassa> · <voce>»; da PAGAMENTI, senza la scheda della persona, la casella non c'è.
- **Fanne la ricevuta** (storico della scheda iscritto, `RigaDelloStorico` in `Ricevute.tsx`): ogni pagamento SENZA RICEVUTA ha il `.sg-chip` «Fanne la ricevuta» sulla riga, spinto a destra (`margin-left: auto`: sul telefono va a capo allineato come ANNULLA PAGAMENTO, che resta su una riga sua sotto). Il pagamento diventato ricevuta è barrato come un annullato, ma il suo `.sg-tag` è verde (`fatto`, «✓ Diventato ricevuta n. 145/2026») e sta su una riga sua sotto la voce, così non spezza il testo. In cima a FAI LA RICEVUTA due `.sg-riquadro` normali, mai rossi (Segnale Unico): aperta dal pagamento, «DAL PAGAMENTO A MANO DEL …» con importo coi centesimi, modo e voce; generica, «SENZA RICEVUTA: SONO GLI STESSI SOLDI?» con la frase in `.sg-sotto[data-tono='aspetta']` (`giallo-testo`: avvisa, non ferma) e una riga `.sg-voce-elenco.sg-pagamento` per pagamento, col suo chip.
- **La ricevuta per email**: sotto la domanda di FAI LA RICEVUTA, una casella già spuntata in un riquadro (`.sg-conferma-spunta`, bordo 2px `line`, la casella è `.modulo-privacy`) con la frase che cambia con la spunta sotto (`.sg-conferma-spunta-nota`, 14px `dim`, allineata al testo della casella). Nello storico dei pagamenti lo stato della mail è una riga `.sg-sotto[data-tono]` sotto quella della ricevuta: «✓ Mandata il … a … · 2 volte» `fatto`, «… Non mandata: la mail non è partita» `aspetta`, il resto grigio. MANDA PER EMAIL / MANDA DI NUOVO è un `.sg-chip` su una riga sua sopra ANNULLA RICEVUTA, mai affiancati: sul telefono un dito sbagliato annullerebbe. In PAGAMENTI › IL PAGAMENTO la riga EMAIL (solo data ed esito, mai l'indirizzo) c'è da subito con «—» mentre carica, così le righe sotto non saltano. Indirizzi lunghi: `overflow-wrap: anywhere` nella casella, nella domanda e nell'avviso, che non spinge fuori CHIUDI.
- **Etichetta attività** (`.attivita-et`): cosa si fa in una lezione, accanto all'orario. Saira 700 12px (15px sul tablet, che si legge da due metri), maiuscolo, 0.1em, bordo 2px `riga`, testo `testo-secondario`; al massimo due righe, poi «…», col nome intero nel `title`. Vuota non c'è: né etichetta né spazio. L'orario non va mai a capo: a stringersi è l'etichetta.

### Cards / Containers
- **Corner Style:** 0px.
- **Background:** `superficie`, su fondo `nero-palestra`.
- **Border:** 2px `riga`; i toni cambiano il bordo (giallo per prova, rosso per guaio) o aggiungono una barra sinistra di 4px.
- **Fatto e messo da parte** (lezione passata, segnalazione chiusa): fondo trasparente, bordo `riga-tenue`, titolo `testo-secondario`.
- **Messaggi di un filo:** quelli degli altri hanno una barra sinistra di 4px `testo-spento` e un rientro; quelli della segreteria no.
- **Internal Padding:** 14px (telefono), 20–28px (segreteria e tablet).
- **Numero** (`.sg-numero`, in fila in `.sg-numeri`): il conto in cima a una sezione di segreteria (PRESENZE, STATISTICHE, VESTIARIO). Fondo `superficie`, bordo 2px `riga`, padding 16px 18px; etichetta Saira 12px 0.2em `testo-spento`, cifra Saira 44px 700, riga sotto 13px `testo-spento`. **Allarme** (da saldare, assenze): bordo `rosso` ed etichetta `rosso-testo`. Quattro per riga; VESTIARIO ne ha cinque (`data-cinque`), due per riga sotto i 1000px.
- **Barra per salvare** (`.sg-listino-salva`, LISTINO e VESTIARIO): c'è solo con una bozza diversa da quella salvata, sticky in fondo; fondo `superficie`, bordo 2px `giallo`, padding 12px 16px. A sinistra la frase in 14px `testo-secondario` (cosa cambia, «fino a SALVA resta com'era»), o cosa non va in `rosso-testo` con SALVA spento; poi BUTTA I CAMBI (linea, chiede) e SALVA (pieno).
- **Spiegazione a richiesta (`.sg-spiega`):** la spiegazione lunga di un riquadro, chiusa in un `<details>`. Il tasto «COME FUNZIONA?» è un'etichetta Saira 700 13px, 0.12em, in `testo-secondario`, alta 44px, con `+` / `−` davanti che dice se è aperta; aperta passa a `testo`. Fuoco: contorno 2px `testo`. Numeri, stati e avvisi non ci vanno mai dentro.

### Inputs / Fields
- **Style:** bordo 2px `riga`, fondo `superficie` (in segreteria `nero-palestra`), alto 52px (44px in segreteria, 56px sul tablet), Barlow 17px.
- **Focus:** il bordo passa a `testo`, nessun alone.
- **Errore:** bordo ed etichetta rossi, nota sotto in `testo` (il rosso sullo scuro non arriva a 4,5:1), che dice cosa fare («togli 5 caratteri»); avviso in `giallo-testo`. **Sola lettura:** bordo tratteggiato, testo spento, fondo trasparente.

### Navigation
- **Testata** (telefono/tablet verticale): marchio a ingranaggi e nome obliquo a sinistra, schede sotto; da 960px stessa riga e bordo inferiore `riga-tenue`.
- **Menu di segreteria:** colonna di 240px su `menu` (200px fra 768 e 1000px). Sotto ODS CORSI il titolo in parole, Inter 13px 500 (Gestione, Segreteria o Amministrazione). Le voci stanno in gruppi senza titolo né filetto, a 12px l'uno dall'altro (il titolo resta nell'`aria-label` del gruppo); ogni voce è alta almeno 44px. La voce aperta ha fondo `menu-aperta`, testo bianco 700 e l'icona `giallo` (mai rossa: il rosso è per ciò che manca). I numeri delle voci sono cifre `giallo` 14px 700 a destra, senza bollino. Da 768px il menu sta in uno schermo: marchio e ricerca fermi in cima, le voci scorrono da sole, e in fondo il piede fisso su `menu-piede`, fino ai bordi: Aiuto e Impostazioni in una riga (a 200px Impostazioni va sotto), poi nome e ruolo con Esci, in prova il bollino DATI DI PROVA e Riparti dall'orario vero, poi la versione. Sul telefono Aiuto e Impostazioni stanno nella barra in cima. I tasti Copia link non stanno nel menu: sono nella testa di RICHIESTE ONLINE e di VESTIARIO (`CopiaLink`, in `comune.tsx`).
- **Il Banco (aspetto alternativo della segreteria, da IMPOSTAZIONI):** niente colonna di menu; la testata (`.bn-barra`) ha tre fasce. In alto, su `menu`: marchio, ricerca (`CercaIscritto`), DATI DI PROVA, LINK ▾, ?, tema, chi è entrato. Sotto, su `superficie`, i cinque luoghi (OGGI, PERSONE, CORSI, SOLDI, PALESTRA): Saira 19px 0.12em, alti 52px, il corrente con 4px di `testo` sotto (mai rosso, come la voce del menu). Sotto ancora, su `superficie-alta`, le voci del luogo: tasti da 44px con bordo `riga`, la corrente piena di `testo`. I numeri sono bollini gialli con la parola nell'`aria-label`. OGGI è il tabellone sale × ore (`.bn-blocco`: bordo sinistro 8px del colore del corso, stato in parole: ✓ FATTO, ADESSO, ✕ APPELLO NON FATTO; la riga dell'ora è gialla) più la coda DA FARE AL BANCO (`.bn-riga`: bordo sinistro rosso per ciò che è già un guaio, giallo per ciò che aspetta). Sotto i 1100px la coda viene prima del tabellone.

### Firma a schermo intero
`TavolaFirma` si apre da FIRMA A SCHERMO INTERO o da un tocco sul riquadro (`FirmaSchermoIntero.dc.html`). Copre tutto (`position: fixed`, altezza = `visualViewport.height` in `--altezza-firma`, con `100dvh` di riserva: su iOS Safari con le barre in vista `100dvh` non basta; safe area) e sta ferma: `touch-action: none`, `overscroll-behavior: none`, pagina sotto `inert`, tasto indietro disattivato. In cima ANNULLA, il nome (in verticale solo il nome, su una riga con i puntini; in orizzontale «LA FIRMA DI nome») e FATTO (rosso solo con una firma vera, se no `surface-2` con testo `dim`, 4,6:1 scuro e 4,8:1 chiaro); in mezzo il riquadro tratteggiato con la riga a un quarto dal fondo.
- **Verticale**: sotto il riquadro CANCELLA E RIFAI. Tasti da 48px. L'avviso di rotazione sta dentro il riquadro, come in orizzontale (un solo elemento, sempre montato). Dentro il riquadro, in cima (non copre la riga), un riquadro con bordo e testo `giallo-testo`, non cliccabile, con un telefono SVG a linea che si gira: «GIRA IL TELEFONO IN ORIZZONTALE: FIRMI MEGLIO». Sparisce al primo dito, a telefono già girato e se c'è l'avviso di rotazione (`invitoGirare`).
- **Orizzontale**: una sola barra compatta da 56px, tasti da 44px (ANNULLA · nome · CANCELLA E RIFAI · FATTO), niente piede, riquadro a 8px dai bordi: prende l'80% e oltre dell'altezza visibile (346 su 420, 256 su 330). L'avviso «Hai girato il telefono: firma di nuovo» sta dentro il riquadro, sopra la riga e l'invito, e sparisce alla prima penna.

Nel modulo FIRMA A SCHERMO INTERO è a tutta larghezza, 56px, rosso a firma vuota e linea («RIFAI …») a firma fatta, con sotto «In orizzontale firmi meglio: gira il telefono quando apri la firma.». Girando il telefono la bozza si cancella e un avviso giallo lo dice.

### Riga dell'ordine di vestiario
- **Telefono** (la pagina degli ordini, i passi del modulo): una persona alla volta. PER CHI È (nome e cognome di chi indossa i capi), poi IL TIPO: un tasto per tipo con bordo 2px `riga-campo` come le scelte del modulo, nome e sotto «3 capi · dai 6 €» in 13px `testo-spento`; un tocco porta alla pagina del tipo, senza AVANTI (la barra ha solo il totale e INDIETRO). La pagina del tipo ha in cima la **tabella delle taglie** larga quanto lo schermo, alta 200px, senza bordi ai lati; poi una **scheda per capo** (`.vestiario-scheda`, un `.card` con padding 14px): la foto alta 220px su `superficie-alta`, intera (`contain`), col tasto ⤢ da 44px in basso a destra; nome Barlow 600 e prezzo Saira 26px; la nota in `testo-spento`; TAGLIA e QUANTI affiancati (QUANTI a «—» finché non c'è la taglia). Con la taglia scelta la scheda ha il bordo `verde` e in fondo «N × prezzo» col conto sopra un filo 2px `riga`. Un capo senza foto non ha segnaposto: la scheda comincia dal nome. Una foto che non si carica lascia il nome del capo, che è anche il testo alternativo. La **foto aperta** copre lo schermo su fondo del tema: in cima il nome e CHIUDI ✕ (48px), sotto «Allarga con due dita» (lo zoom del telefono resta acceso); anche il tasto indietro la chiude. TI SERVE ALTRO? mostra cosa c'è per quella persona, i tipi come tasti a tutta riga («JUDOGI · 2 SCELTI»), + PER UN'ALTRA PERSONA tratteggiato e NO, HO FINITO nella barra. IL RIEPILOGO di CHI ORDINA è raggruppato per persona: l'etichetta PER e sotto il nome in Barlow 600 17px `testo`, poi una scheda per capo con TAGLIA e QUANTI da cambiare lì, «Togli» sottolineato (44×44px almeno) e il conto. Il totale resta nella barra in fondo in ogni passo, dal primo capo.
- **Segreteria** (ordine aperto e NUOVO ORDINE, `.sg-righe-vestiario`): una riga di campi `.sg-campo` sotto la testata della tabella (PER CHI, CAPO, TAGLIA, QUANTI, PREZZO), griglia 1fr 1.7fr 84px 68px 64px 44px, gap 10px, filetto 1px `superficie-alta`; prezzo Saira 16px 700 a destra, «Togli» `.sg-link` solo con più di una riga; una taglia fuori catalogo ha il bordo `rosso`, e la frase («Manca: la taglia della riga 2») sta sotto le righe. Sotto i 1000px la testata sparisce, le etichette dei campi si vedono e la riga va su due colonne.
- **Foto e tabelle in CATALOGO E CHIUSURA** (`.sg-carica-foto`): miniatura 96px (`contain`, su `superficie-alta`; vuota tratteggiata con NESSUNA FOTO o NESSUNA TABELLA), etichetta, una frase in `testo-secondario` (il nome del file nuovo «· va sulla pagina con SALVA», «Tolta: il file si cancella con SALVA»), CARICA FOTO / CARICA LA TABELLA / SOSTITUISCI `.sg-btn-linea` e «Togli la foto»; per i capi, in 600 `giallo-testo`, «Solo il capo, niente persone: la foto è pubblica». Una foto appena scelta ha il bollino giallo NUOVA sulla miniatura. La barra di SALVA dice per nome cosa SALVA cancellerà.
- **Elenco degli ordini** (`.sg-riga-vestiario`): come la tabella degli iscritti; lo stato è un `.sg-segno-regola` con la parola (DA SALDARE rosso, SALDATO verde, ANNULLATO spento). L'annullato ha il testo `testo-spento` ma non è trasparente: si legge ancora. Sotto il nome, 12px `testo-spento`, quando e da dove è arrivato («Arrivato il 9 ottobre, 16:10 · dal link»); accanto, il bollino giallo STESSO TELEFONO se un altro ordine della raccolta ha lo stesso numero (giallo: è da guardare, non un guaio). Sotto il totale, 12px 600 `rosso-testo`, quel che manca a chi ha pagato una parte («mancano 7 €»). Non c'è un «da rendere»: corretto al ribasso, un ordine saldato resta saldato; TOGLI IL SEGNO si offre solo se il totale sale.
- **Il pagamento di un ordine:** SEGNA SALDATO è un'etichetta con tre tasti verdi, uno per modo (BONIFICO, SATISPAY, CONTANTI): si segna com'è arrivato, senza un passo in più. Saldato, il riquadro ha il bordo `verde` e dice «Saldato con bonifico il 5 ottobre»; con una parte pagata, sopra, «Pagati 63 € · mancano 7 €» in Saira 15px. Dal banco, SALVA, GIÀ SALDATO ha accanto la tendina del modo («in contanti» di partenza).

### Riga dell'appello (firma del sistema)
Riga piena larga 56px: segno grande a sinistra (Saira 22px), nome Barlow 17px. Tre stati senza leggere: presente = bordo e segno verdi; assente = bordo e segno rossi, nome barrato e spento; non segnato = bordo `riga`.

Nel look sito (`AppelloScreen.tsx` dell'istruttore, telefono; libreria `RigaAppello`, `TestaAppelloCorta`, `CercaAppello`, `BarraChiudiAppello`, `FoglioAppello`):

- **La riga:** tessera bianca senza bordo, raggio 6px, alta 56px; lo stato è una barra inset di 8px a sinistra (`verde` presente, `rosso` assente) e un quadrato pieno da 26px col segno bianco (✓ su `verde-testo`, che col bianco passa il contrasto; ✕ su `rosso`). Il non segnato è un quadratino vuoto da 22px col bordo `blu`: pieno contro vuoto si distingue anche senza colore, al sole della palestra.
- **La testa corta:** alta almeno 140px (va a capo, non taglia: con un titolo lungo arriva a circa 188px). Prima riga: indietro, titolo 20px con kanji e «giorno data ora · attività» sotto, timer, ⋯, tutti 44px. Seconda: il conto Inter 800 40px «/ iscritti» con «+N PROVA» accanto, lo stato e la coda «N NON ANCORA INVIATE» (alta anche vuota); a destra TUTTI PRESENTI giallo da 176×56px, sempre allo stesso posto, con sotto per chi vale. L'attività e AZZERA non stanno in testa: stanno nel menu ⋯.
- **La ricerca:** 44px senza etichetta, bordo `riga`, lente e segnaposto «Cerca tra N iscritti»; sotto, «N su M iscritti · k in prova» o cosa fare se non trova nessuno.
- **La barra CHIUDI:** ferma in fondo, bianca col filo in alto, una frase di 13px su cosa succede chiudendo e due tasti da 52px: + PROVA a linea `blu` da 112px (non va a capo) e CHIUDI L'APPELLO pieno inchiostro, mai rosso. Diventa il giallo della schermata solo a tutto segnato, non se sono tutti assenti; il secondo tocco ha la frase in `rosso-testo` 700 e «SÌ, CHIUDI · N ASSENTI», che sul telefono va su due righe.
- **Il rimedio a tutti assenti (solo telefono, dove TUTTI PRESENTI non sta in testa):** con tutti gli iscritti assenti, sopra l'elenco una striscia bianca col filo sinistro `rosso` da 4px, «✕ Sono tutti assenti» in `rosso-testo` 14px 700 e il giallo TUTTI PRESENTI da 44px (Big Shoulders 16px). Al secondo tocco di CHIUDI con nessuno segnato il giallo TUTTI PRESENTI (150px, 17px) prende il posto di + PROVA, e la seconda riga di CHIUDI dice «Tutti assenti? Tocca di nuovo». Libreria `RimediaAssenti` e `BarraChiudiAppello` (`rimedia`).
- **Il foglio ⋯:** sale dal basso su un velo scuro, raggio 12px in alto, maniglia; dentro il cambio di attività e AZZERA L'APPELLO a linea `rosso-testo` col secondo tocco (pieno `rosso`). Spento è il blocco `superficie-alta` con testo `testo-spento`, opacità 1. Il velo e Esc lo chiudono, e il fuoco torna su ⋯.

### Lezione e Striscia dei giorni
La lezione è una riga con barra sinistra 6px nella tinta del corso, ora e nome in Saira, conteggio a destra che diventa verde a appello fatto. La striscia dei giorni è una griglia di 7 caselle alte 62px: oggi ha il numero giallo, il giorno scelto bordo `testo` e fondo `superficie-alta`, i puntini blu contano le lezioni.

### Tessere del tablet
- **Appello veloce** (`.tb-veloce`): sotto la lezione aperta i nomi stanno a tre colonne, righe alte 60px, bordo 2px, Barlow 22px (sono nomi di persona: niente Saira maiuscola; «Giacomo Maria R.» con la spunta sta in una riga a 1280px e in verticale a 800px); segnato = bordo e testo verdi su `superficie-alta`, con la spunta. Le tessere delle altre schermate (`.tb-tessera` da sola) restano da 84px con bordo 3px.
- **Lezione aperta** (`.tb-aperta-lezione`): la card è un tasto che apre l'appello intero (aria-label «Apri l'appello: corso»), con AREA ISTRUTTORE (`.tb-btn-linea`) a destra, in ogni card se le aperte sono due. Senza lezione aperta AREA ISTRUTTORE sta in basso a sinistra. Il vecchio tasto verde da 88px non c'è più.
- **Gruppi della giornata** (`.tb-gruppo`): a destra PRECEDENTI, IN CORSO, PIÙ TARDI, titolo da 15px; in IN CORSO le lezioni seguono l'ordine delle card a sinistra, la più recente in cima.
- **Testata:** il tasto Accensione (esci dal tablet) è da 60px con icona da 28px, solo dentro `.tb-testata`; la testata sta su una riga a 1280px e in verticale. Il tablet di sala, col timer incorporato (`TimerSala`, tema `sito`), ha il look del sito come le altre aree: sempre chiaro, blu e giallo, e il tasto del tema non c'è.
- **Piede:** `.tb-btn-quadro` è un tasto da 60px quadrato con la sola icona (la nota della musica).
- **Tasti nel look sito** (`.tb-btn`, sempre in sala): dritti, raggio 6px, Big Shoulders 800, 0.06em, con le misure di sempre (60px, grande 64px/20px). `.tb-btn-verde` è il giallo con l'inchiostro, uno per schermata (TUTTI PRESENTI, COLLEGA IL TABLET; col pannello PROVE aperto il giallo è il suo e TUTTI PRESENTI passa a `.tb-btn-linea`); `.tb-btn-linea` ha il bordo `blu` (aperto: `testo` su `superficie-alta`, come prima); `.tb-btn-rosso` (SÌ, ESCI) è a linea, bordo e testo `rosso-testo`, perché uscire non è grave. Spento è il blocco `superficie-alta` senza bordo, testo `testo-spento`, opacità 1. La tastiera del PIN (`.tb-tasto`) e i chip restano come sono.

### Segno compleanno
`.segno-compleanno` (`SegnoCompleanno.tsx`): torta e parola COMPLEANNO, Saira 700 maiuscola, mai l'età né la data. Sta sotto il nome nelle tessere del tablet (15px nell'appello intero, solo la torta nell'appello veloce, dove la tessera è larga ~100px e la parola si taglierebbe) e a destra nella riga dell'appello del telefono (11px). Per l'istruttore sta su una riga sua sotto il nome, nella tessera aperta e nell'intestazione dell'appello: nella colonna stretta del tablet accanto al nome si taglierebbe. Fuori dal look sito è giallo pieno con testo nero; nel look sito (sala e istruttori) fondo bianco, testo `--giallo-testo` e filo di 1.5px, come `.sg-bollino`. È un'eccezione dichiarata alla Regola del Segnale Unico: il giallo qui non è un avviso ma una festa, e non si tocca.

### Musica del telefono
- **Barra della musica** (`.musica-telefono`, in fondo alla pagina TIMER dell'app istruttori, sticky sopra la barra delle pagine): la barra del tablet (`MusicaSala`) su due righe, larga al massimo 560px. Sopra il brano e il volume − N + a 44px; sotto ⏮ ▶ ⏭ ☰ ✕ a 52px, con ▶ che prende il resto. Ferma dopo un ricaricamento, ▶ è verde pieno e la riga sotto dice «Tocca ▶ per farla partire» (non con un errore). Spenta, resta solo **ACCENDI LA MUSICA** (`.musica-accendi`, 52px). Con YouTube (`data-forma='video-accanto'`) il riquadro del video (200×200, `surface-2` con bordo 2px `line`) entra nella barra, a destra, e i comandi gli stanno accanto in colonna: il brano, ▶ largo, ⏮ ⏭, ☰ ✕, a 44px; niente volume. Il timer sopra resta in una colonna: dentro l'app un riquadro più stretto di 560px conta come verticale anche se è più largo che alto (`perLaSala`). Il pannello ☰ sale dal basso a tutta larghezza, titolo LA MUSICA.
- **Barra piccola** (`.musica-mini`): fuori dal TIMER, sopra la barra delle pagine (sullo schermo largo in fondo al corpo), alta 56px su `surface`: la nota, il titolo, **MUSICA** o **MUSICA IN PAUSA** scritto, e un solo tasto ⏸/▶ da 44px. Il resto riporta al TIMER. La striscia dell'allenamento sta in alto: le due non si toccano. Con YouTube che suona o in pausa (`videoNellaBarraPiccola`) il video 200×200 entra nella barra, a destra, e la barra si alza a 228px in flusso (`.musica-mini[data-video]`): nota e titolo sopra, ⏸ largo sotto. Il video non galleggia sopra la pagina e non copre niente: si accorcia la pagina.
- **IMPOSTAZIONI** accanto al titolo TIMER (`.icon-btn.testo`, 44px): apre le impostazioni del timer (Spotify, i file) senza la barra delle schede del timer; aperte, diventa ‹ TIMER (e ‹ APPELLO sparisce). Non c'è con un allenamento aperto. Sotto i 380px resta solo l'ingranaggio.

### Timbro kanji
Il carattere dell'istruttore in un quadrato con bordo rosso e raggio 3px, in un serif giapponese di sistema; tre misure (22, 32, 56px).

### Timbri della scheda
In cima alla scheda di un iscritto (`.sg-timbro`), da non confondere col timbro kanji: rettangoli squadrati che sono tasti e portano alla loro sezione. Bordo 2px del tono dello stato con barra sinistra 4px, fondo `nero-palestra`; titoletto Label 12px in `testo-spento`, parola Title 22px nel `-testo` del tono (verde a posto, giallo da guardare, rosso manca), righe Saira 14px a 0.12em in `testo-secondario`; una riga che è un avviso a sé (DA STAMPARE) ha il suo riquadro giallo. Le parole sono quelle della colonna IN REGOLA, dalla stessa funzione (`timbriScheda`). **Piccolo** (il documento, che non serve per entrare): colonna più stretta, parola 19px, righe 12px spente. **Spento** (scheda disattivata): bordo `riga`, testo `testo-spento`, stesse parole; sopra, un avviso a bordo tratteggiato `testo` con DISATTIVATA in Saira e la frase in Barlow 15px, mai rosso perché si annulla. Al passaggio il bordo passa a `testo`. Sotto i 1000px stanno due per due: una colonna sola spingerebbe le schede sotto lo scorrimento.

### IL SITO in STATISTICHE
L'ultimo riquadro di STATISTICHE (`StatisticheSito.tsx`, `.sg-sito-*`), nel look del sito come gli altri: tessera bianca con la testa di `Riga`. Le **frasi** che informano (si conta dal, il corso che non conta, i tocchi stimati) stanno in una **fascia azzurra** (`fondo`, raggio 6px, padding 10px 14px, 14px) **senza segno**: non sono guai; in prova la fascia ha la barra `giallo-testo` a sinistra e «… Prova». Il **guaio** è il `Guaio` di `comune.tsx` **col titolo** (NON LETTO, il titolo 16px 700, la frase che dice cosa fare), sul `fondo` con la barra `rosso` di 4px a sinistra, dentro il riquadro: gli altri riquadri restano. Le **barre** (pagine, provenienze) sono quelle di PRESENZE con il **nome su due righe** (nome 15px 600, sotto l'indirizzo 12px `testo-spento`) e il numero a destra; sul telefono il nome e il numero sopra, la barra sotto; «Diretto o non si sa» a parte sotto un filo. La **tabella mese per mese** è `.sg-stat-tabella` con la riga **TOTALE** (filo 2px sopra, grassetto) e la nota del mese («dal 20», «fino a oggi») sotto il nome; fino a 1200px va sotto le colonne, sul telefono col mese corto (OTT 2026) e celle strette. «Aggiorna» è un tasto a linea: il giallo non serve, la pagina non ha un tasto principale.

### L'editor delle pagine del sito
Il pannello SITO apre ogni pagina in Puck (`EditorPuck.tsx`) **col suo aspetto**, non col look del sito: sempre chiaro, coi tasti `Button` di Puck (Pubblica è il `primary`). I campi nostri dentro il suo pannello (`.sito-puck-campo`, `.sito-puck-nota`) prendono le sue variabili (`--puck-color-*`): alti 44px, raggio 4px, bordo `grey-09`; l'avviso in `yellow-04`, il troppo e la riga del perché in `red-04`. I valori di Puck che usiamo (`@puckeditor/core` 0.23): testo `black` #000000, testo secondario `grey-04` #5a5a5a, bordi `grey-09` #dcdcdc, fondo `white` #ffffff, tasto primario `azure-04` #0158ad, avviso `yellow-04` #645a00, troppo `red-04` #ac1f35. I tasti sono alti 44px (`--puck-button-medium-space-y: 12px`); sotto i 458px i nostri campi passano a 16px come i suoi. La pagina al centro, nell'iframe, ha il CSS vero del sito (`CSS_SITO`): una parte ISTRUTTORE si vede come la tessera del sito, e l'avviso sotto una parte che interrompe gli istruttori è una riga 14px 600 col «!» davanti, nel colore del testo.

### Riga del compenso
Una riga di COMPENSI (`Compensi.tsx`, `.sg-compenso-riga`; in libreria `RigaCompenso`): cognome e nome (15px 600), il compenso (15px 700, «—» se manca una tariffa o ci sono presenze da decidere), «N lezioni · N ore», il segno dello stato (`.sg-segno-regola`, stretto attorno alla parola, mai a tutta colonna) con sotto il perché in 13px `sec`, e i tasti. Stati: PRESENZE DA CONFERMARE, SENZA TARIFFA, MANCANO I DATI (rossi, col collegamento dove si sistemano), RICEVUTA DA FARE (neutro: MODIFICA IL COMPENSO a linea, PREPARA LA RICEVUTA pieno), FATTA · DA PAGARE (giallo, con il segno giallo DA RIPORTARE FIRMATA finché la spunta è vuota, e SEGNA PAGATO **a linea** per chi cura anche la contabilità), PAGATA (verde, senza ANNULLA: la data e «prima si annulla il pagamento in CONTABILITÀ» stanno nella frase sotto), NON TORNA PIÙ (rosso, solo ANNULLA E RIFAI: non si paga). I tasti stanno in una colonna a destra (`flex: 0 1 280px`) e vanno a capo lì dentro. I quattro numeri sono TECNICI, DA FARE, FERMI, DA PAGARE; i filtri Tutti, Da fare, Da pagare, Da riportare firmate. Con la ricevuta: la spunta **Firmata** da 24px, RISTAMPA a linea, e ANNULLA rosso **su una riga sua**, mai accanto a RISTAMPA. «▸ Per corso» apre una griglia corso / ore / tariffa / importo; la tariffa che manca è il segno rosso SENZA TARIFFA. Sotto i 480px la riga si impila (nome e importo in alto, il resto a tutta larghezza) e dei quattro numeri restano DA FARE, FERMI e DA PAGARE.

**Manca la firma.** Chi era previsto a una lezione tenuta in due e non ha firmato, mentre un altro previsto sì, ha accanto allo stato il segno giallo MANCA LA FIRMA · N LEZIONI: non cambia lo stato e non ferma la ricevuta. I segni nella riga vanno a capo dentro (`white-space: normal`), mai fuori dalla colonna. Sotto la riga un `<details>` come «Per corso», con l'etichetta MANCA LA FIRMA DI NOME · N LEZIONI (12px 700 `sec`, maiuscolo): chiuso, aperto da sé per chi ha solo lezioni senza firma e col filtro «Manca la firma» (il quinto). Dentro, una lezione per riga (`.sg-senza-firma`, griglia `1fr 130px 1fr auto`, filetto `line-soft` sopra, almeno 52px): corso, «mer 7/10 · 17:00», «ha firmato Nome» in `sec`, C’ERA a linea e «Non c’era» `sg-link` alto 44px. Sotto i 480px due colonne: a sinistra il corso (600) e sotto giorno e chi ha firmato in 13px `sec`, a destra i due tasti. Chi ha solo lezioni senza firma ha lo stato neutro NIENTE DA PAGARE, PER ORA, importo «—» e nessun tasto. Nella scheda del corso in CORSI, con più istruttori, sotto la frase degli istruttori la spunta da 24px (bersaglio 44px, larga quanto il testo) «Si alternano: a lezione basta uno», 15px 600, con sotto la nota 13px `dim`.

### Il compenso nella scheda
Nella scheda di chi insegna, sotto PRESENZE: il numero COMPENSO (in euro, «—» con il perché se è fermo) e un riquadro con lo stesso segno e gli stessi tasti della riga, bordo `line-soft`, **rosso** quando lo stato è fermo. Sotto, PRESO DA NOI NEL <anno> (le pagate di quell'anno, per data di pagamento) e LE ALTRE RICEVUTE in una riga ciascuna («da pagare» o «pagata il …», firmata o no); un'annullata non ha RISTAMPA.

### Segna pagato
Il pannello di COMPENSI (`PannelloPaga` in `Compensi.tsx`), senza velo, sotto l'elenco: bordo 2px `text`, larghezza massima 820px, padding 22px 24px. All'apertura la pagina scorre fin lì e il fuoco va sul titolo («Segna pagato · Cognome Nome», `sg-riquadro-titolo`). Le ricevute fatte e non pagate del tecnico, già spuntate (spunte da 24px su righe da 44px), DATA DEL PAGAMENTO (oggi di Roma, mai nel futuro), CASSA in due chip (Conto Corrente per primo), il riepilogo di quello che si scrive in CONTABILITÀ (Tipo, Cassa, Voce, Importo, Descrizione) in un riquadro `line-soft`, il perché in rosso sopra i tasti se non si può, LASCIA STARE a linea e SEGNA PAGATO <totale> pieno.

### Nastro della prova
In cima quando i dati sono di prova (`NastroProva` di `ds.tsx`, `.nastro-prova`): area iscritti, sala e pagina Iscrizioni. Saira 12px 700 a 0.18em, `su-colore` su `giallo`, centrato, padding 4px. Con la prova scelta da chi usa l'app (resta accesa su quel telefono) c'è **ESCI DALLA PROVA** (`.nastro-prova-esci`): sottolineato, alto 44px per il dito (il nastro cresce con lui), senza «·» davanti così a capo resta pulito, contorno di fuoco `su-colore`.

## Do's and Don'ts

### Do:
- **Do** usare i token di `:root` (`--bg`, `--surface`, `--line`, `--rosso`…) e mai esadecimali sciolti: il look del sito li ridefinisce.
- **Do** dare a ogni stato un bordo colorato e un segno grande, così si legge da lontano.
- **Do** tenere i bersagli ad almeno 44px, 56px per le righe che si toccano in piedi, 60px+ sul tablet.
- **Do** scrivere tasti ed etichette in maiuscolo Saira Condensed, tasti obliqui 9°.
- **Do** usare `su-colore` (#121212) per il testo sopra verde, giallo e blu pieno; `su-rosso` (bianco) sopra il rosso.
- **Do** usare `--giallo-testo`, `--verde-testo` e `--rosso-testo` per giallo, verde e rosso scritti, mai `--giallo`, `--verde` o `--rosso` puri come testo piccolo.

### Don't:
- **Don't** arrotondare angoli: raggio 0 ovunque, salvo il timbro kanji.
- **Don't** usare ombre per dare profondità a card o tasti; solo per ciò che galleggia (playlist, fascia, lettore).
- **Don't** usare gradienti o fondi pieni nella tinta del corso: la tinta vive su una barra di bordo.
- **Don't** usare un colore del marchio per decorare: rosso è mancanza o errore, verde è fatto, giallo è avviso.
- **Don't** dare il rosso a un corso, alla voce attiva del menu o a un tasto che si può annullare.
- **Don't** caricare font da servizi esterni: i caratteri stanno in `public/fonts`.
- **Don't** mettere il maiuscolo spaziato sui nomi delle persone.
