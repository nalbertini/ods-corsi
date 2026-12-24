# Percorsi critici

Cosa deve funzionare sempre, e cosa lo protegge. Lo tiene `garante-qualita`
(`.claude/agents/garante-qualita.md`). Un percorso è critico se, cadendo, si
perde o si sbaglia un dato, o la segreteria non riesce a lavorare.

**Prove** = script `prova:*` (app) e file di `supabase/prova/` (database, qui
solo col nome). Cosa controlla ogni prova lo dice la prova stessa.
**Collaudo** = va passato anche a mano con `collaudatore` quando cambia.

Ultimo audit completo: 2026-10-07, tutte le prove verdi. Le regole che nessuna
prova tiene stanno in «Scoperti», in fondo.

| Percorso | Chi | Se cade | Prove | Collaudo |
| --- | --- | --- | --- | --- |
| Quota associativa con Satispay dall'area iscritti | iscritto, titolare del nucleo, segreteria | importo diverso dal listino, quota pagata due volte o per un altro | `prova:quota-satispay`, `prova:pagato-in-segreteria`, `prova:edge`, `scripts/prova-iscritto-supabase.mjs`, `quota-satispay.sql`, `pagato-in-segreteria.sql` | sì |
| Corso con Satispay dall'area iscritti | iscritto, titolare del nucleo, segreteria | importo sbagliato, corso pagato due volte o per un altro | `prova:corso-satispay`, `prova:pagato-in-segreteria`, `prova:edge`, `scripts/prova-iscritto-supabase.mjs`, `corso-satispay.sql`, `pagato-in-segreteria.sql`, `corso-gia-pagato.sql` | sì |
| Saldo della quota con Satispay dall'area iscritti | iscritto, titolare del nucleo, segreteria | resto calcolato male o pagato due volte, nucleo sbagliato | `prova:saldo-satispay`, `prova:satispay`, `prova:pagato-in-segreteria`, `prova:edge`, `saldo-satispay.sql`, `pagato-in-segreteria.sql` | sì |
| Come paga nell'iscrizione online (bonifico o contanti, ricevuta facoltativa) | genitore, segreteria | scelta persa o letta male, quota attesa dove non c'è, modulo che non si chiude | `prova:come-paga`, `prova:iscrizione-passi`, `prova:richieste`, `prova:satispay`, `prova:iscrizione-pagina`, `come-paga.sql` | sì |
| Iscrizione a passi (famiglia, minori, sconto, corsi senza prezzo) | genitore, segreteria | iscrizione persa o quota sbagliata | `prova:iscrizione-passi`, `prova:come-paga`, `prova:campi`, `prova:listino`, `prova:moduli`, `prova:fogli-moduli`, `prova:richieste`, `prova:ricevuta`, `prova:avvisi-segreteria`, `prova:finestre`, `prova:aggiornamento`, `iscrizioni.sql`, `listino.sql`, `orari-aperti.sql`, `rls.sql` | sì |
| Aspetto del modulo di iscrizione | genitore | modulo illeggibile o col colore del sito sbagliato | `prova:iscrizione-sito`, `prova:look`, `prova:campi`, `prova:iscrizione-pagina`, `prova:tema`, `prova:iscrizione-passi` | sì |
| Modulo di iscrizione da tastiera e a 320px | genitore, segreteria | chi usa la tastiera non riesce a iscriversi | `prova:accessibilita-iscrizione` | sì |
| Pagina pubblica `/iscrizioni/` | genitore, segreteria | richiesta mai inviata, prezzo diverso dal listino | `prova:iscrizione-pagina`, `prova:iscrizione-sito`, `prova:iscrizione-passi` | sì |
| Richieste e coda di approvazione | segreteria | richiesta persa, scheda di un iscritto presa da chi ne scrive il nome nel modulo | `prova:richieste`, `prova:come-paga`, `prova:segreteria`, `prova:coda`, `prova:certificati`, `prova:iscritti`, `prova:scheda-finestra`, `prova:iscrizione-pagina`, `prova:menu` (Copia link), `iscrizioni.sql`, `accogli-senza-presa-account.sql` | sì |
| Da dove arrivano le richieste (`?da=`) | genitore, segreteria | richiesta fermata da un'etichetta, conteggi sbagliati | `prova:richieste`, `prova:provenienza`, `prova:sito-genera`, `prova:sito-statistiche`, `provenienza-richieste.sql` | sì |
| Appello e presenze (anche senza rete) | istruttore, sala | presenze perse, coda illeggibile, presenze di un altro account mandate o buttate | `prova:istruttori-look`, `prova:appello-browser`, `prova:timer-istruttori`, `prova:coda`, `prova:finestra`, `prova:errore`, `prova:appello-cerca`, `prova:appello-ordine`, `prova:tablet`, `prova:colleghi`, `prova:segreteria`, `prova:testi`, `prova:etichette-lezione`, `prova:appello-liste`, `prova:frequenza`, `prova:cosa-manca`, `prova:presenze-csv`, `prova:segreteria-ordine`, `prova:turni`, `doppio-turno.sql`, `presenze-istruttori.sql`, `istruttori-dalle-lezioni.sql`, `tablet-conto-prove.sql`, `tablet.sql`, `presenze-finestra.sql`, `pin-nella-finestra.sql`, `istruttore-collega.sql`, `accessi-piu-stretti.sql`, `rls.sql` | sì |
| Chiusura della palestra (lezioni annullate per un periodo, e tolte) | segreteria | presenze o appelli persi, lezione rimessa com'era sbagliata | `prova:chiusure`, `prova:cosa-manca`, `prova:segreteria`, `chiusure.sql` | sì, da fare |
| Segno COMPLEANNO su tablet e appello | tablet di sala, istruttore | data di nascita di un minore esposta | `prova:compleanni`, `prova:tablet`, `108-compleanni.sql` | sì |
| Ore degli istruttori | segreteria | compenso sbagliato | `prova:ore`, `prova:schede-personale`, `prova:timer-istruttori`, `prova:colleghi`, `prova:segreteria`, `presenze-istruttori.sql`, `presenze-finestra.sql`, `pin-nella-finestra.sql`, `istruttore-collega.sql` | no |
| Compensi dei tecnici (tariffe, lettere, ricevute, pagamento) | segreteria, tecnici | compenso sbagliato, pagato due volte, IBAN visto da chi non deve | `prova:compensi`, `prova:tariffe`, `prova:schede-personale`, `prova:segreteria`, `prova:iscritti`, `prova:lettere`, `prova:pericolo`, `prova:fogli-moduli`, `prova:compensi-pagati`, `prova:contabilita`, `prova:bilancio`, `prova:movimenti-persona`, `prova:mcp`, `prova:colleghi`, `ricevute-compensi.sql`, `tariffe-tecnici.sql`, `anagrafiche.sql`, `lettere-incarico.sql`, `compensi-pagati.sql`, `compensi-dal-bonifico.sql`, `contabilita.sql`, `chiusura-cassa.sql`, `movimenti-persona.sql`, `manca-la-firma.sql`, `istruttore-collega.sql`, `presenze-istruttori.sql` | sì |
| Ricevuta di compenso extra | segreteria, amministrazione, tecnici | ricevuta extra persa, cambiata dopo il pagamento | `prova:compensi-extra`, `scripts/prova-compensi-extra.mjs`, `compensi-extra.sql` | sì, da fare |
| Certificati medici | segreteria, iscritto | certificato perso o visibile a chi non deve | `prova:certificati`, `prova:dafare`, `prova:iscritti`, `prova:schede-iscritto`, `prova:segreteria`, `prova:segreteria-comune`, `prova:mcp`, `prova:gare`, `certificati.sql` | sì |
| Certificato mandato dall'iscritto | iscritto, segreteria | certificato di un altro, file sanitario visibile, segreteria che non lo sa | `prova:certificato-iscritto`, `prova:iscritti`, `prova:dafare`, `prova:iscritto-supabase`, `prova:segreteria`, `prova:avvisi-segreteria`, `certificato-iscritto.sql`, `109-privilegi-e-certificati.sql`, `movimenti-persona.sql`, `110-tetto-certificato-messaggio.sql`, `avviso-certificato.sql`, `certificato-link.sql` | sì |
| Certificato portato dopo (termine per portarlo) | genitore, segreteria, istruttore | chi è nel termine visto in regola o rosso; termine perso; date al tablet | `prova:certificato-dopo`, `prova:iscrizione-passi`, `prova:banco`, `prova:dafare`, `prova:cosa-manca`, `prova:schede-iscritto`, `prova:certificato-iscritto`, `prova:gare`, `certificato-dopo.sql` | sì |
| Certificato dal link, senza password | genitore, segreteria | link che apre il dato di un altro, file visibile, link che vale dopo la conferma | `prova:certificato-link`, `prova:edge-certificato`, `certificato-link.sql` | sì |
| Solleciti del certificato per email | genitore, segreteria | mail a chi l'ha già portato, mail doppie, dati sanitari, sollecito perso | `prova:solleciti-certificato`, `prova:avvisi-segreteria`, `solleciti-certificato.sql` | sì |
| Striscia COSA MANCA | segreteria | un «a posto» falso | `prova:dafare`, `prova:cosa-manca`, `prova:certificati`, `prova:segreteria`, `prova:conteggi-dovuti`, `prova:look` | sì |
| Chi deve pagare, in tutte le schermate | segreteria | numeri diversi, chi deve non chiamato, elenco incompleto che pare intero | `prova:conteggi-dovuti`, `prova:righe-dovute`, `prova:dafare`, `prova:cosa-manca`, `prova:iscritti`, `prova:filtri-iscritti`, `prova:banco`, `prova:persone-incomplete` | sì |
| Storico dei pagamenti | segreteria | pagamento che non compare o conta due volte | `prova:schede-iscritto`, `prova:pagamenti`, `prova:segreteria`, `pagamenti-diretti.sql`, `ricevuta-pagamento-perso.sql` | sì |
| Ricevuta da un pagamento a mano | segreteria, amministrazione | incasso contato due volte o perso | `prova:pagamenti`, `prova:satispay`, `pagamento-una-volta.sql`, `pagamento-diventa-ricevuta.sql`, `ricevuta-pagamento-perso.sql` | sì |
| Contanti di un giorno di cassa chiusa | segreteria, amministrazione | chiusura rotta senza che nessuno lo sappia | `prova:contabilita`, `prova:pagamenti`, `ricevuta-cassa-chiusa.sql` | sì |
| Ricevute e pagamenti | segreteria, amministrazione | quota o ricevuta sbagliata, ricevuta doppia | `prova:ricevuta`, `prova:segreteria`, `prova:pagamenti`, `prova:satispay`, `prova:righe-dovute`, `ricevute.sql`, `satispay.sql` | sì |
| Bonifico collegato assegnato a quota e corsi | amministrazione, segreteria | bonifico contato due volte o fermo, quota sopra il listino, soldi persi | `prova:assegna-movimento`, `prova:assegna-da-soli`, `prova:pagamenti`, `prova:ricevuta`, `prova:pagato-prima`, `prova:schede-iscritto`, `assegna-movimento.sql`, `pagato-vecchio-programma.sql`, `vestiario-dal-bonifico.sql` | sì |
| Più corsi (tetto 660 €) e Judo agonisti, che paga ogni corso | amministrazione, segreteria, iscritto | tetto superato, corso da pagare o da controllare, doppio pagamento | `prova:assegna-movimento`, `prova:banco`, `prova:corsi-da-pagare`, `prova:corso-satispay`, `prova:da-sistemare`, `prova:dafare`, `prova:proiezione`, `prova:scheda`, `prova:schede-iscritto`, `prova:sollecito`, `piu-corsi.sql` | sì |
| Corsi da pagare | segreteria | corso scaduto che non si vede, sollecito a chi ha pagato | `prova:dafare`, `prova:corsi-da-pagare`, `prova:righe-dovute`, `prova:conteggi-dovuti`, `prova:cosa-manca`, `prova:filtri-iscritti`, `prova:scheda`, `prova:sollecito`, `prova:scadenza-corsi`, `prova:tessere`, `corso-archiviato-il.sql` | sì |
| Annuale a rate (la quota non è una rata) | segreteria, amministrazione | quota come rata, annuale scaduto non visto, versamento doppio, resto sbagliato | `prova:ricevuta`, `prova:corsi-da-pagare`, `prova:righe-dovute`, `annuale-tre-rate.sql` | sì |
| Ricevuta per email alla famiglia | segreteria, amministrazione, famiglie | ricevuta all'indirizzo sbagliato o annullata che parte | `prova:ricevute-email`, `prova:edge`, `prova:cornice-mail`, `prova:avvisi-segreteria`, `ricevute-email.sql` | sì |
| Documenti sulla carta intestata | segreteria, amministrazione, genitore | cifra coperta, voci perse fra le pagine | `prova:carta`, `prova:ricevuta`, `prova:compensi`, `prova:bilancio`, `prova:chiusura-pdf`, `prova:ore` | sì |
| Satispay dal modulo di iscrizione | genitore, segreteria, amministrazione | importo diverso dal listino, pagato perso o doppio | `prova:edge-limite`, `limite-frequenza.sql`, `prova:satispay`, `prova:edge`, `satispay.sql` | sì |
| Satispay: prima paghi, poi mandi | genitore, segreteria, amministrazione | soldi presi e richiesta che non arriva | `prova:edge-limite`, `limite-frequenza.sql`, `prova:satispay`, `satispay.sql` | sì |
| Carta dal modulo di iscrizione (PayPal) | genitore, segreteria, amministrazione | soldi senza richiesta, pagato due volte, importo sbagliato, dati della carta | `prova:edge-limite`, `limite-frequenza.sql`, `prova:pagamento-carta`, `prova:paypal-cattura`, `prova:satispay`, `prova:csp`, `prova:contabilita`, `carta.sql`, `satispay.sql`, `contabilita.sql` | sì |
| Limite alle chiamate di pagamento senza accesso | genitore, segreteria, amministrazione | provider chiamato a raffica, o chi paga fermato dal limite | `prova:edge-limite`, `limite-frequenza.sql`, `prova:satispay`, `prova:paypal-cattura` | no |
| Satispay: chi ha pagato, l'incasso è il versamento | amministrazione, segreteria | incasso contato due volte, pagamento non riconosciuto che nessuno vede | `prova:satispay-scarico`, `prova:suggerimento-movimento`, `prova:importazioni`, `prova:importa-banca`, `prova:avvisi-segreteria`, `prova:contabilita`, `prova:pagamenti`, `prova:segreteria`, `satispay-scarico.sql`, `importazioni.sql`, `116-satispay-separato.sql`, `avvisi-scarico-satispay.sql`, `chiusura-cassa.sql`, `contabilita.sql`, `update-con-where.sql` | sì |
| Tessere | segreteria | non tesserato che frequenta, tessera alla persona sbagliata | `prova:tessere`, `prova:cosa-manca`, `prova:indirizzi`, `prova:filtri-iscritti`, `prova:menu`, `tessere.sql` | sì |
| Ordini di vestiario | genitore, segreteria | ordine perso, totale sbagliato | `prova:vestiario`, `prova:menu` (Copia link), `vestiario.sql`, `rls.sql` | sì |
| Gare: chi ci va, certificato | segreteria, istruttore, iscritto | certificato scaduto alla gara visto come valido; atleta sbagliato | `prova:gare`, `gare.sql` | sì, da fare |
| Gare: quota a voci e incasso | segreteria, amministrazione | quota sbagliata, incasso due volte, pagato che cambia con le voci | `prova:gare`, `gare.sql` | sì, da fare |
| Gare: chi le vede | segreteria, istruttore, iscritto, titolare del nucleo | gara o atleti visti da chi non deve, figlio di un altro nucleo | `prova:gare`, `gare.sql` | sì, da fare |
| Firma e informativa | iscritto | consenso non valido | `prova:firma`, `prova:firma-tratti`, `prova:informativa`, `prova:moduli`, `prova:fogli-moduli`, `informativa-mesi.sql` | sì |
| Importazione persone da CSV | segreteria | persona persa, duplicata o scritta male | `prova:importa` | no |
| Anagrafiche, nuclei, doppioni | segreteria | persone duplicate o unite male | `prova:iscritti`, `prova:filtri-iscritti`, `prova:cerca-persone`, `prova:email-unica`, `prova:segreteria`, `prova:ricevute-email`, `prova:importa`, `prova:tariffe` (data di nascita), `anagrafiche.sql`, `non-doppioni.sql`, `unisci-doppioni.sql`, `cerca-persone.sql`, `email-unica.sql`, `iscrizioni.sql` (lo stesso nome scritto in un altro modo) | no |
| Nucleo familiare | segreteria | figlio nel nucleo di un altro, titolare minorenne | `prova:nucleo`, `nucleo.sql` | sì |
| Genitore non iscritto, titolare del nucleo dei figli | segreteria, genitore | genitore contato come iscritto o come quota da pagare; figlio senza titolare | `prova:nucleo`, `prova:filtri-iscritti`, `prova:cosa-manca`, `prova:sollecito`, `prova:conteggi-dovuti`, `genitore-non-iscritto.sql`, `nucleo.sql` | sì |
| Area degli iscritti sul database | iscritto, titolare di un nucleo, segreteria | un iscritto che vede un altro | `prova:iscritto-supabase`, `iscritto.sql`, `certificato-iscritto.sql`, `segreteria.sql` | no |
| Entra con Google (iscritti) | iscritto, personale | entrare con l'account di un altro | `prova:iscritto-supabase` | sì |
| Entra con Google (istruttori e segreteria) | istruttore, segreteria | Google estraneo collegato in silenzio | `prova:accesso-google` | no, da fare con un account vero |
| Pagina dell'iscritto a tab | iscritto, titolare di un nucleo | segno di regola falso, nucleo visto da chi non deve | `prova:area-tab`, `prova:iscrizione-sito` | sì |
| Presenza segnalata dall'iscritto | iscritto, istruttore, segreteria | segnalazione persa o fuori regola che passa | `prova:iscritti`, `prova:area-tab`, `prova:istruttori-look`, `prova:tocco`, `iscritto.sql` | sì |
| Ricerca universale di segreteria | segreteria | persona non trovata, scheda sbagliata, «in regola» falso | `prova:ricerca`, `prova:indirizzi`, `prova:a11y-segreteria`, `prova:menu` | sì |
| Accesso e ruoli (PIN, RLS) | tutti | dati visti da chi non deve | `prova:segreteria`, `prova:ruoli`, `prova:banco`, `prova:edge`, `rls.sql`, `109-privilegi-e-certificati.sql`, `segreteria.sql`, `elimina-istruttore.sql`, `email-unica.sql` | sì |
| Scheda del personale (schede e «Altro») | segreteria | accesso tolto o persona eliminata per sbaglio, dati visti da chi non deve | `prova:schede-personale`, `prova:ruoli`, `prova:segreteria`, `prova:pericolo`, `prova:edge`, `disattiva-chiude-iscrizioni.sql`, `elimina-istruttore.sql` | sì |
| Ruolo «amministrazione» | amministrazione, segreteria | persone viste da chi tiene solo i conti | `prova:menu`, `prova:ruoli`, `prova:pagamenti`, `prova:segreteria`, `amministrazione.sql`, `rls.sql`, `elimina-istruttore.sql` | sì |
| Contabilità (movimenti, chiusure, voci, prima nota) | amministrazione | residuo che non torna, giorno chiuso riscritto | `prova:contabilita`, `prova:filtri-movimenti`, `prova:indirizzi`, `prova:banco`, `prova:avvisi-segreteria`, `prova:segreteria`, `prova:chiusura-pdf`, `prova:importa-prima-nota`, `prova:pericolo`, `chiusura-cassa.sql`, `contabilita.sql`, `rls.sql`, `importa-prima-nota.sql`, `cambia-voce.sql`, `movimenti-stampati.sql`, `prova:gare` | sì |
| Importa dalla banca | amministrazione | movimento perso o scritto due volte, voce o persona sbagliata | `prova:importa-banca`, `prova:assegna-da-soli`, `prova:importazioni`, `prova:abbina-movimenti`, `importa-banca.sql`, `importa-prima-nota.sql`, `importazioni.sql`, `abbina-movimenti.sql`, `cambia-voce.sql` | sì |
| Import della banca: bonifico con la sua ricevuta libera | amministrazione | incasso contato due volte, ricevuta di un'altra famiglia | `prova:importa-banca`, `assegna-movimento.sql` | sì |
| Quadratura del Conto Corrente con l'estratto BancoPosta | amministrazione (scrive e verifica), segreteria (non la vede) | saldo sbagliato, mese «verificato» che non torna, saldo visto da chi non deve | `prova:quadratura`, `prova:importa-banca`, `quadratura-banca.sql` | sì, da fare |
| Importazioni: Satispay e banca sullo stesso movimento a mano | amministrazione | stesso incasso contato due volte, o perso | `prova:importazioni`, `prova:satispay-scarico`, `prova:importa-banca`, `importazioni.sql`, `satispay-scarico.sql`, `importa-banca.sql` | sì |
| Bonifico o POS già in una ricevuta (anche a rate) o in un pagamento | amministrazione | incasso contato due volte, o import fermo sulla riga | `prova:importa-banca`, `prova:quadratura`, `prova:importazioni`, `importazioni.sql` | sì, da fare |
| Ricevuta in Bonifico abbinata al bonifico (familiare, Da classificare col nome) | amministrazione | incasso contato due volte, ricevuta di un'altra famiglia | `prova:assegna-movimento`, `assegna-movimento.sql` | sì |
| Voci da classificare in IMPORTAZIONI | amministrazione | voce persa dalla lista, totale sbagliato | `prova:importazioni`, `prova:suggerimento-movimento` | sì, da fare |
| Movimenti dello storico collegati alla persona | amministrazione (scrive), segreteria (vede lo storico della scheda) | movimento sulla persona sbagliata | `prova:movimenti-persona`, `prova:assegna-da-soli`, `prova:segreteria`, `prova:contabilita`, `prova:schede-iscritto`, `quote-persona.sql`, `movimenti-persona.sql` | sì |
| Quote e corsi scritti a mano hanno la persona | amministrazione (scrive), segreteria (vede la scheda) | quota che non si ritrova nella scheda | `prova:contabilita`, `prova:movimenti-persona`, `prova:segreteria`, `prova:suggerimento-movimento`, `quote-persona.sql`, `cambia-voce.sql`, `movimenti-persona.sql` | sì |
| Movimento da classificare: voce (anche dall'importo) e persona proposte | amministrazione (conferma), segreteria | persona o voce sbagliata scritta con un clic | `prova:suggerimento-movimento`, `prova:abbina-movimenti`, `prova:importa-banca`, `abbina-movimenti.sql` | sì, da fare |
| Filtro «Pagato nel vecchio programma» | segreteria | segnato pagato per un incasso non suo | `prova:pagato-prima`, `prova:filtri-iscritti`, `pagato-vecchio-programma.sql` | sì |
| Bilancio di un anno | amministrazione | movimento contato in due anni o in nessuno | `prova:bilancio` | sì |
| Proiezione di BILANCIO (incassi a trimestre e costi fissi) | segreteria (legge le quote), amministrazione | incasso o costo atteso sbagliato, quota letta a chi non deve | `prova:proiezione`, `prova:bilancio`, `prova:contabilita` | sì, da fare |
| Segno «costo fisso» sulle voci | amministrazione | costo che torna ogni mese non contato, o segnato su un'entrata | `voci-fisse.sql` | sì, da fare |
| Fatture dalla chat con Claude | amministrazione | movimento doppio o mai scritto, dati personali verso Claude | `prova:mcp`, `movimenti-dalla-chat.sql`, `contabilita.sql` | sì |
| Conti letti dalla chat con Claude | amministrazione | totale diverso da BILANCIO, nomi verso Claude | `prova:mcp`, `prova:bilancio`, `prova:contabilita`, `prova:segreteria`, `claude-dalla-porta.sql` | sì |
| Segreteria dalla chat con Claude (spenta) | segreteria | dati di un minore verso Claude | `prova:mcp`, `prova:frequenza`, `prova:segreteria`, `prova:certificati`, `75-chat-segreteria.sql`, `finto-supabase.sql` | sì, quando si accende |
| Il token di Claude solo dalla sua porta | tutti | token che legge persone o certificati | `prova:mcp`, `claude-dalla-porta.sql`, `rls.sql`, `contabilita.sql` | sì |
| Elenco ISCRITTI | segreteria | pagamento letto male, minore da adulto, famiglia fuori filtro | `prova:iscritti`, `prova:filtri-iscritti`, `prova:pagato-prima`, `prova:segreteria-ordine`, `prova:persone-incomplete` | sì |
| Tab ISCRITTI nella scheda del corso | segreteria | iscritto mancante, «a posto» falso | `prova:iscritti-corso`, `prova:indirizzi` | sì |
| Calendario e date dei corsi | segreteria, tablet | lezione che non compare | `prova:indirizzi`, `prova:calendario`, `prova:segreteria`, `calendario*.sql`, `date-corsi.sql` | no |
| Prove (modalità prova) e statistiche | segreteria | numeri sbagliati | `prova:prove`, `prova:segreteria`, `prova:filtri-iscritti`, `prove.sql`, `prove-per-nome.sql`, `statistiche.sql` | no |
| Segnalazioni | tutti | problema segnalato che sparisce | `prova:segreteria`, `segnalazioni.sql`, `attivita.sql` | no |
| Backup del database | utente | niente da ripristinare, copia senza certificati, caduta che nessuno vede | `scripts/prova-backup.mjs`, `prova:impostazioni` | no |
| Esporta i dati di una persona | segreteria | file incompleto o con i dati di un altro | `prova:scheda-iscritto`, `prova:segreteria`, `prova:richieste`, `prova:compensi`, `prova:lettere` | sì |
| Modifiche non salvate | segreteria, amministrazione | modifica persa senza avviso | `prova:scheda-finestra` | sì |
| Messaggi d'errore (niente testo grezzo delle API) | tutti | testo in inglese o codice a video, nostro messaggio perso | `prova:guaio`, `prova:segreteria`, `prova:richieste`, `prova:iscritto-supabase`, `prova:certificato-iscritto`, `prova:iscrizione-passi` | sì |
| Musica, timer, tablet di sala | istruttore, sala | lezione senza timer o musica | `prova:musica`, `prova:timer-istruttori`, `prova:mieitimer`, `prova:segreteria`, `prova:musica-file`, `prova:tablet`, `prova:scaletta`, `prova:strumenti`, `prova:anteprima`, `prova:discipline`, `musica.sql`, `categorie-esercizi.sql`, `discipline.sql`, `timer.sql`, `timer-lezioni.sql`, `tablet.sql` | sì |
| Il Banco | segreteria | un guaio che non si vede | `prova:banco`, `prova:ruoli`, `prova:conteggi-dovuti`, `prova:look` | sì |
| Scheda dell'iscritto a quattro schede | segreteria | un guaio nascosto su una scheda chiusa | `prova:scheda-iscritto`, `prova:schede-iscritto`, `prova:scheda`, `prova:scadenza-corsi` | sì |
| DA SISTEMARE nella scheda dell'iscritto | segreteria | ricevuta senza CF, minore come adulto, «in regola» falso, totale sbagliato | `prova:da-sistemare`, `prova:scheda-persona`, `prova:segreteria`, `prova:ricevuta` | sì |
| Stato di quota e corsi, Segna/Togli nella scheda iscritto | segreteria | importo sbagliato sul timbro, quota segnata o tolta per errore | `prova:scheda`, `prova:schede-iscritto`, `prova:scheda-iscritto`, `prova:segreteria`, `prova:corsi-da-pagare` | sì |
| Aspetto della segreteria e dell'amministrazione | segreteria, amministrazione | colori illeggibili, aspetto diverso dal sito | `prova:look`, `prova:menu`, `prova:banco`, `prova:sito-aspetto`, `prova:testi`, `prova:etichette-lezione`, `prova:segreteria`, `prova:richieste`, `prova:ricevuta`, `prova:pagamenti`, `prova:tessere`, `prova:certificati`, `prova:sito`, `prova:tema`, `prova:icone`, `scripts/prova-look.mjs` | sì |
| Aspetto dell'area istruttori | istruttore | stato dell'appello letto male | `prova:istruttori-look`, `prova:look`, `prova:coda`, `prova:appello-cerca`, `prova:timer-istruttori`, `prova:icone` | sì |
| Aspetto dei tasti del tablet di sala | sala, istruttore | un tasto che si legge come un altro | `prova:look`, `prova:tablet`, `prova:coda`, `prova:musica`, `prova:icone` | sì |
| Aspetto dell'area iscritti | genitore, iscritto | tasto illeggibile o spento che sembra acceso | `prova:look`, `prova:icone` | sì |
| Tasti che tolgono in segreteria | segreteria, amministrazione | dati tolti senza conferma | `prova:pericolo`, `prova:scheda-iscritto`, `prova:ricevuta`, `prova:pagamenti`, `prova:certificati`, `prova:vestiario`, `prova:tessere`, `prova:contabilita`, `prova:segreteria`, `disattiva-chiude-iscrizioni.sql` | sì |
| Sito pubblico: solo quello che è pubblicato | visitatore del sito, segreteria | bozza in pubblico, link `javascript:` | `prova:sito`, `prova:edge`, `prova:sito-titoli`, `prova:sito-accedi`, `prova:sito-genera`, `prova:sito-immagini`, `prova:sito-immagini-misure`, `prova:sito-pubblica`, `prova:sito-social`, `prova:sito-aspetto`, `prova:sito-tessere`, `prova:sito-collage`, `prova:sito-scala`, `prova:sito-home-nuova`, `prova:sito-home-aspetto`, `prova:sito-corsi-nuova`, `prova:sito-home`, `prova:sito-corso-nuovo`, `prova:sito-corso`, `prova:sito-pezzi`, `prova:sito-orario`, `prova:sito-contatti`, `prova:sito-istruttori`, `prova:sito-fasce`, `prova:sito-foto`, `sito.sql`, `rls.sql`, `sito-immagini.sql`, `sito-pezzi.sql`, `sito-punti.sql` | sì |
| Chi siamo del sito | visitatore del sito, segreteria | paragrafo perso, regole su un'altra pagina | `prova:sito-chi-siamo-nuova`, `prova:sito-chi-siamo`, `prova:sito-genera`, `prova:sito-home-nuova` | sì |
| Orario delle pagine corso del sito | visitatore del sito, genitore che sta per iscriversi, segreteria | orario sbagliato o vecchio sul sito | `prova:sito-orario`, `sito-orario.sql` | sì |
| Invito «Iscriviti» in fondo alle pagine | visitatore del sito, segreteria che scrive le pagine | pulsante che non porta al modulo | `prova:sito-genera`, `prova:sito-pezzi`, `prova:sito-aspetto`, `prova:sito-contatti` | sì |
| Parti PULSANTI e DOMANDE dell'editor | visitatore del sito, genitore, segreteria che scrive le pagine | pulsante che porta altrove, HTML nel sito | `prova:sito-pezzi`, `prova:sito-orario` | sì |
| Pagina Istruttori del sito | visitatore del sito, segreteria che scrive la pagina Istruttori | ordine delle tessere diverso dall'editor | `prova:sito-istruttori`, `prova:sito-pezzi` | sì |
| Un editor solo per le pagine del sito | segreteria che scrive e pubblica le pagine, visitatore del sito | pagina che non si pubblica, parte persa | `prova:sito-pezzi`, `prova:iscrizione-sito`, `prova:testi` | sì |
| Barra «Prova a 5 € / Chiama» sul telefono | visitatore del sito dal telefono | tasto che non si trova o copre il menu | `prova:sito-home-nuova` | sì |
| Recensioni della Home nuova | visitatore del sito, segreteria | recensione persa o senza firma | `prova:sito-home-nuova`, `prova:sito-home-aspetto` | sì |
| Pagina «Orari» del sito | visitatore del sito, segreteria | orari sbagliati, dati riservati ad `anon` | `prova:sito-orari`, `orari-sito.sql`, `rls.sql` | sì |
| Contatore delle visite del sito | visitatore del sito, segreteria | codice iniettato, pubblicazione ferma | `prova:sito-statistiche`, `prova:sito-pubblica` | no |
| IL SITO in STATISTICHE | segreteria | chiave esposta, numeri sbagliati | `prova:statistiche-sito` | no |
| DAL SITO ALLE RICHIESTE in STATISTICHE | segreteria | numero sbagliato in silenzio | `prova:fila-sito` | no |
| Avvisi per email alla segreteria | segreteria | richiesta o pagamento che non si vede arrivare | `prova:avvisi-segreteria`, `prova:cornice-mail`, `prova:ricevute-email`, `avvisi-segreteria.sql`, `avviso-certificato.sql` | sì |
| COME SI PAGA in REGOLE | segreteria, chi si iscrive, iscritto | metodo spento ancora offerto o aggirato, pagamento fatto che sparisce | `prova:metodi-pagamento`, `prova:come-paga`, `prova:impostazioni`, `prova:edge`, `metodi-pagamento.sql`, `metodo-spento-nel-database.sql`, `come-paga.sql` | sì, da fare |
| Verbali delle riunioni (PDF firmato, firma, rettifica) | segreteria, direttivo | firmato senza PDF o data sbagliata, cambiato, numero doppio, dati a chi non deve | `prova:verbali`, `verbali.sql` | sì, da fare |
| Sollecito su WhatsApp | segreteria, famiglia | importo sbagliato chiesto, messaggio al minore | `prova:scheda-iscritto`, `prova:sollecito`, `prova:filtri-iscritti`, `solleciti.sql`, `prova:certificato-link`, `certificato-link.sql` | sì |

## Scoperti

Regole che si possono rompere senza che una prova cada. Si toglie la riga
quando arriva la prova.

- Backup: la prova di ripristino (`ripristina.sh`) non confronta i certificati
  nella copia con `schede_iscritti.certificato_file`: una copia senza passa.
- Backup: senza `SUPABASE_DB_URL` backup e ripristino restano verdi con un
  avviso solo nel log, e `avviso-backup.yml` non parte.
- Backup: `avviso-backup.yml` è provato solo con un `gh` finto: una run che non
  parte affatto non apre nessuna issue.
- Quadratura: `revoke` su `saldo_banca_chi_verifica()` (123) senza prova: nessun
  controllo che anon e authenticated non abbiano EXECUTE (DA FARE).
- COMPENSI (`Compensi.tsx`): il doppio clic su «C'era», «Non c'era» e «Segna
  firmata» è bloccato per tutto l'elenco. Senza prova (serve il browser): a mano.
- Edge Function `paypal`: hanno una prova la cattura (`prova:paypal-cattura`) e il
  limite di `prepara` e `stato_pagamento` (`prova:edge-limite`). Non ce l'hanno le
  righe che `prepara` scrive nel database né la rilettura dello stato da PayPal.
- Carta: la richiesta del browser non contiene campi della carta
  (`CampiCarta.tsx`, `ModuloIscrizione.tsx`): nessuna prova. Il database non ha
  colonne per la carta, ma è l'unica metà coperta.
- Modulo a passi, cablaggio nel `.tsx` (`IscrizioneAPassi.tsx`): quale campo
  mostra «Manca» e la barra dopo AVANTI. Le regole sono provate
  (`prova:iscrizione-passi`, sezione 49); il collegamento no. Solo collaudo a mano.
- `prova-csp.mjs`: il filtro «paypal|google|apple» è largo, un host che lo
  contiene passa. Va stretto agli host esatti.
- `update-con-where.sql`: il controllo cerca un WHERE dopo l'UPDATE, nello
  stesso `;`. Un UPDATE senza WHERE con una sottoquery che ha il suo WHERE
  (`set x = (select … where …)`) passa (DA FARE).
- Edge Function `satispay` (quota, corso, saldo) e quella delle ricevute per
  email: nessuna prova.
- Saldo Satispay: `least`/`greatest`, `ricevuta_id is null`, `utente_id`, le
  date `dal`/`al` si possono togliere senza che una prova cada.
- Chiave del bonifico assegnato: la chiave per apertura sta in `AssegnaMovimento.tsx`
  (`useRef`); se si rifà a ogni render, il tentativo ripetuto scrive due volte.
  Nessuna prova: solo collaudo a mano (rete caduta, riprova).
- «Si assegnano da soli»: un bonifico scritto con la risposta persa non entra nel lotto,
  e «Togli questo lotto» non lo toglie: si annulla dal movimento. Solo collaudo a mano.
- `CollegaPersona.tsx`: «Togli questo lotto» toglie prima le assegnazioni del giro, poi i
  collegamenti (135 non cambia persona a un movimento assegnato). Solo collaudo a mano.
- I conteggi del riepilogo in `ImportaBanca.tsx` e il riquadro «Si assegnano da soli» in
  `AssegnaMovimento.tsx`: nessuna prova, solo collaudo a mano.
- «Chi ha pagato e per cosa?» (`ChiEPerCosa.tsx`), da import, MOVIMENTI e movimento: le
  regole sono provate (`chiEPerCosa`, `righeDaCampi`, `scriviChiEPerCosa`, `ricevutaPerChi`);
  la finestra e i tre punti d'ingresso solo a mano.
- Le persone suggerite dal testo in quella finestra aperta da MOVIMENTI: `prova:contabilita`,
  caso 38 (la finestra le riceve, lette per il movimento aperto).
- All'import della banca, chi è nel testo di un bonifico SEPA (nome intero o genitore): `abbinaTesto` e
  `cercaNelTesto` (`prova:abbina-movimenti`) e `supabase/prova/abbina-movimenti.sql`, 5.
- Chi ha nome e cognome nel testo, anche di un bonifico Da classificare: `personeNelTesto`
  (`prova:movimenti-persona`, 12) e `supabase/prova/movimenti-persona.sql`, 21.
- La testata di quella finestra, chi ha pagato e la causale senza codici: `causaleInBreve`,
  in `prova:movimenti-persona`. Il conto del piede, «Cambia» e il fuoco solo a mano.
- Il ruolo sotto il nome di due omonimi, in quella finestra e nel pagamento fatto a mano: la regola
  è provata (`ruoloDaMostrare`, `cerca_pagatori` del 158); la resa nei `.tsx` solo a mano.
- «Aggiungi una voce dal listino» nella stessa finestra: le voci e l'importo proposto sono provati
  (`vociDaAggiungere`, `importoProposto`); il link, il menu e «Togli» solo a mano.
- La chiave della finestra è una per apertura (`useRef` in `ChiEPerCosa.tsx`): provato che
  `scriviChiEPerCosa` la passa, non che il componente la tenga. Solo collaudo a mano.
- Compensi: `tenuti` in `anagraficaDi` (IBAN e province),
  `lettereDellaScheda` con `sostituitaIl`, il tetto di 100.000 € in
  `paga_compensi`, `bastaUno` in `segreteriaSupabase.ts`.
- «Vince il più recente» in `unisci_persone` e `segreteriaProva.ts`.
- Certificati: il lucchetto del tetto con due invii insieme;
  `chiCertificatiRicevuti`.
- Corsi da pagare: la lettura di `vociCorsi` da Supabase.
- Coda del banco: `Oggi.tsx` passa `corsi` e `listino` caricati a parte; se non
  si leggono, i corsi spariscono dalla coda in silenzio. Solo collaudo a mano.
- Coda del banco: nessuna prova che chi ha quota e corso da pagare compaia una
  volta sola, né che «Altri N» conti le persone oltre le tre (DA FARE).
- Nucleo: titolare minorenne scritto con un `update` diretto (trigger
  `persone_nucleo_regole`).
- `riprendiDaGoogle`.
- Elenco ISCRITTI: la colonna CORSI con la scadenza e il suo colore (`Iscritti.tsx`,
  `scadenzaCorsi`) e l'ordinamento per CORSI sono provati nella regola, non nel
  `.tsx`. Solo collaudo a mano.
- Area a tab: `conEsci` e `puo` stanno nel `.tsx`; il segno non guarda i corsi
  scaduti.
- `cosaNonVaSegnalata`: «annullata» e «oltre 30 giorni», lato app.
- Ricerca: Esc di `useDialogo`; un corso disattivato (`c.attivo`) nei
  risultati.
- Edge Function `satispay`: un 42501 di un grant passa il testo grezzo di
  Postgres all'app. Nessuna prova.
- Vestiario: la metà Supabase (`vestiarioDati.ts`).
- Chi ha pagato (IMPORTAZIONI): la tabella, il tasto «Non è questo» e il tasto
  che apre la vista stanno nel `.tsx`; le scelte e i testi hanno le loro prove,
  il clic no. Solo collaudo a mano.
- `banca_segna_coperti`: la stessa chiave con un altro `conId` non si
  aggiorna (`on conflict do nothing`), e nessuna prova lo tiene.
- Listino: `saldoEntro`, e `some` al posto di `every` sull'annuale.
- Punti delle foto del sito, lato Supabase (`segreteriaSupabase.ts`): `salvaPuntoSito`,
  `sitoPunti` e il delete del punto in `cancellaImmagineSito` (il suo errore non si
  legge) non hanno prova: le prove toccano solo la modalità prova.
- Punti delle foto del sito: il pannello «DOVE STANNO LE PERSONE» e «DOVE SI USA»
  (`ImmaginiSito.tsx`) stanno nel `.tsx`; solo collaudo a mano, con pagine che
  usano la foto.
- Anteprima «SCHEDA DEL CORSO»: la regola `inUnaScheda` (che chiede a `impagina`
  del sito) ha prova, il collegamento nel `.tsx` no: solo collaudo a mano.
- Avvisi: 50 richieste finte spengono gli avvisi (scelta dell'utente).
- Striscia: `useDaFare` e la regola degli appelli («cominciata» o «finita»).
- Elenco ISCRITTI: la frase col conto dei minorenni e dei senza data, e il
  segno MINORENNE sulla riga, stanno nel `.tsx`; nessuna prova.
- Da classificare: BILANCIO conta anche le voci senza voce (`voce` null) e
  IMPORTAZIONI no; nessuna prova dice quale conteggio è giusto (DA FARE).
- Suggerimento da classificare: uno storico (`origineImport` «prima-nota:»)
  senza voce proposta riceve i candidati; nessuna prova lo ferma (DA FARE).
- Suggerimento da classificare: il nome già presente nel cognome («Maria M.»
  con «Maria Maria») non è provato (DA FARE).
- Suggerimento da classificare: persona proposta ma nessuna voce (voce
  della regola spenta): `confermaDi` deve dare `null`; dopo la voce dall'importo
  nessuna prova lo asserisce (DA FARE).
- Suggerimento da classificare: `Contabilita.tsx` non propone finché il
  listino non è caricato (`listino === null`); nessuna prova (DA FARE).
- Suggerimento da classificare: «scrive solo alla conferma» sta in
  `Contabilita.tsx`; nessuna prova, solo collaudo a mano.
- Destinatario di un'uscita dalla banca: `testoConDestinatario` non tiene il tetto di 300 caratteri della nota, e `Contabilita.tsx` taglia con `.slice(0, 300)`: la scritta della banca può sparire in silenzio (DA FARE, caso nella prova 100).
- Destinatario di un'uscita dalla banca: il riquadro «MANCANO DEI DATI» e il salvataggio stanno in `Contabilita.tsx`; nessuna prova, solo collaudo a mano.
- Suggerimento da classificare: oltre otto candidati il nono manca, e «più
  candidati» non lo dice; il tetto è provato (`abbina-movimenti.sql`,
  `prova:abbina-movimenti`), il messaggio no.
- Suggerimento da classificare: il caricamento in `Contabilita.tsx` (listino
  assente → solo importo escluso; nessun abbinato → ricerca per nome) sta nel
  `.tsx`; nessuna prova, solo collaudo a mano.
- Importa dalla banca: le righe di `ImportaBanca.tsx` (filtri, gruppi, «Conferma», «Nuovo», CHI HA PAGATO?)
  e il giro di `cambiaVoceMovimenti` dopo l'importazione: solo collaudo a mano. Le regole hanno le loro prove.
- Importa dalla banca, la persona proposta (nome intero, una scheda sola) entra senza conferma: c'è la prova.
- Suggerimento da classificare: `ImportaBanca.tsx` (al massimo trenta
  richieste; «Conferma» del gruppo collega i preselezionati) sta nel `.tsx`:
  solo collaudo a mano.
- Suggerimento da classificare: la traduzione verso il database
  (`codiceFiscaleLetto` → `codice_fiscale_letto`, `gia_iscritto` →
  `giaIscritto`) sta in `segreteriaSupabase.ts`; le due metà sono provate, il
  passaggio no.
- Genitore non iscritto: «N persone attive» in testata all'elenco lo salta
  (`attiveOra`, nel `.tsx`); nessuna prova.
- Scheda del personale: la conferma di «Togli l’accesso» e il tasto Elimina
  (`accesso` ed `elimina` in `Scheda`, `Personale.tsx`) stanno nel `.tsx`; le
  voci del menù vengono da `vociAltro` e la prova le tiene, la conferma no.
- Gare: la lista della segreteria con un id gara due volte (warning React di
  chiave doppia): causa non trovata; nessuna prova.
- Gare: il nome può arrivare a 200 caratteri, il database ne accetta 120: il
  salvataggio cade con il testo grezzo del database.
- Gare: voci, importi sopra 100.000 € e date fuori dal 2000–2100 non li ferma
  l'app prima del database: nessuna prova.
- Gare: «LE MIE GARE» passa a `leMieGare` solo la scheda dell'iscritto, non
  quella dei figli del nucleo (CRITERI 19 e `iscritto_puo_vedere` dicono altro):
  da verificare, nessuna prova.
- Gare: l'elenco PDF (`elencoGaraPdf.ts`) non ha prova: né le colonne, né che
  non esca nessun dato del genitore.
- Gare: l'incasso dà una riga sola «Gare» col totale in ricevuta: nessuna prova
  (`prova:gare` guarda solo la voce del pagamento).
- Gare: la striscia della scheda (DA INCASSARE nascosto se annullata o senza
  quota) sta nel `.tsx`; `contiGara` per una annullata conta lo stesso i
  «da pagare». Nessuna prova.
- Gare: «non ancora disponibile» finché `117-gare.sql` non è lanciato: nessuna
  prova.
- Gare: `gareDellaSettimana` è provata, il collegamento in `Settimana.tsx` no.
- Pagati di stagione (`Ricevute.tsx`): «un bonifico da assegnare non conta» sta nel `.tsx`, che passa solo i pagamenti a mano. Nessuna prova lo tiene (DA FARE: regola in `src/lib`).
- Scheda iscritto: il cablaggio di «Segna/Togli» nel menu Altro (`Iscritti.tsx`) sta nel `.tsx`; le regole sono provate, il collegamento no. Solo collaudo a mano.
- Caselle FIPE e FIJLKAM (`CasellaTessera`, `Iscritti.tsx`): regole provate in lib, collegamento no (grigia, crea/togli). Un RASD non si toglie comunque. Solo collaudo a mano. DA FARE in `prova-tessere.mjs`.
- Caselle FIPE e FIJLKAM: «sul telefono no» (sotto 1200px) è solo CSS in `segreteria.css`, nessuna prova.

- Tasti grandi del tablet: `Tablet.tsx` e `TabletPin.tsx` usano `TRATTO_TABLET`,
  ma `prova:icone` controlla solo la costante. Il tratto a 1,75 passa tutte le
  prove (DA FARE).
- Icona dei tasti di segreteria: `prova:icone` controlla che il nome sia in
  `iconaAzione` e che il tasto passi da `Tasto`, non che l'icona compaia
  (DA FARE).

- Verbali, firma senza data: il database la rifiuta solo col vincolo
  `verbale_firma_intera`, con un messaggio grezzo; il controllo «Scrivi la
  data della firma» non è provato (DA FARE in `verbali.sql`).
- Verbali, «Carica un verbale» (`Verbali.tsx`): mostra DOVE, INIZIO, FINE e
  ordine del giorno, che la regola non chiede; se la firma cade dopo il
  caricamento resta una bozza col PDF. Solo collaudo a mano.
- «C'è già la ricevuta» nella finestra (`ChiEPerCosa.tsx`): la regola (`ricevutaPerChi`, `ricevutaDellaPersona`, `abbinaDaFinestra`) è provata, il riquadro con «Sì, è questa» no. Solo collaudo a mano.
- Bonifico su chi è pagato a mano («È questo bonifico», `ChiEPerCosa.tsx`): le regole (`daChiedereAMano`, `dovutiDelNucleo`, `propostaDopoIlSi`) sono provate, il riquadro no. Solo collaudo a mano.
- Scheda del movimento (`MovimentoAperto`): «Salva» solo con modifiche,
  «Assegna a quota e corsi» solo nella card della persona, nome del ⋯. Le regole sono
  provate in lib; il cablaggio nel `.tsx` no. Solo collaudo a mano.
- Più corsi, ricevuta dal bonifico in `Ricevute.tsx`: le regole (il prezzo è il
  tetto meno gli annuali già messi) sono provate in lib; il passaggio degli
  annuali delle altre assegnazioni nel modulo no. Solo collaudo a mano.
- Voci di DA SISTEMARE (`.sg-dsv`, due righe sotto i 1000px) e i loro tasti
  in `Iscritti.tsx`: nessuna prova li guarda. Solo collaudo a mano.
- Filo fra le caselle di COSA MANCA (`styles.css`, look sito): nessuna prova lo tiene; se cade torna il filo tratteggiato di `segreteria.css`. Solo aspetto.
- Menu sul telefono: la regola che nasconde Aiuto e Impostazioni (`segreteria.css`, sotto 768px) non è provata; se cade tornano nel menu. DA FARE in `prova-menu.mjs`.
- I due Copia link (Richieste, Vestiario): nessuna prova tocca il link che copiano (`LINK_PUBBLICO`, `linkOrdini()`); si prova solo dove stanno. DA FARE.
- Col PIN su una lezione annullata: `segna_con_pin` e `aggiungi_prova_con_pin`
  non la rifiutano come fa `segna_dal_tablet`; nessuna prova lo guarda.
  DA FARE in `pin-nella-finestra.sql`.
- Messaggi d'errore: `MieiTimer.tsx` (i due catch, righe 50 e 70) passa l'errore
  a `fraseGuaio`, ma nessuna prova lo guarda: la logica è in `prova:mieitimer`,
  il collegamento al componente no. Solo collaudo a mano.
- Messaggi d'errore: `prova:guaio` non guarda `src/lib` né le lib del timer, e
  non vede un errore mostrato senza `.message` (per esempio `String(e)`) in un
  componente. Solo rilettura.
- Messaggi d'errore: le frasi della password e dell'accesso in `accesso.ts`
  (`perché`, `perchéPassword`, `mandaLinkPassword`, `scegliPassword`) non le
  cita nessuna prova. DA FARE in `prova-accesso-google.mjs`, con un finto client.
- Errore di pagina (appello): il confine in `main.tsx`, `App.tsx`, `TimerSala.tsx` e `TimerBloccato.tsx` non ha prova. Se cade, torna lo schermo bianco. Solo collaudo a mano. DA FARE in `prova-errore.mjs`, con un controllo sui sorgenti.
- Errore di pagina (appello): i tasti RICARICA e PROVA A MANDARLE (`SchermataErrore.tsx`) non hanno prova. Se RICARICA ricarica senza aver mandato, o senza ricontrollare la memoria, nessuna prova cade. DA FARE.
- Errore di pagina (appello): il tetto di 3 secondi di `mandaTutto` non cade se lo si toglie: il server muto di `prova-errore.mjs` non esercita quel caso. DA FARE.
- Appello: gli avvisi della spia (`avvisiCoda`, `avvisoPerChiRientra`) hanno prova come testi. Del collegamento in `Sala.tsx`, `Tablet.tsx`, `Porta.tsx` si prova solo la chiave React (`prova-coda.mjs` 37): il resto a mano.
- Proiezione in BILANCIO: il tasto «Proiezione» (`Bilancio.tsx`) dipende da `conSegreteria`, col default `false` in `Contabilita.tsx`. Nessuna prova dice quando compare. DA FARE in `prova-segreteria.mjs`.
- Proiezione in BILANCIO: `Proiezione.tsx` (tabella e cifre) sta nel `.tsx`; le regole in `src/lib/proiezione.ts` sono provate. Solo collaudo a mano.
- Segno «costo fisso»: `fissaVoce` e la lettura di `fissa` in `voci()` (`segreteriaSupabase.ts`, `segreteriaProva.ts`) non hanno prova. Se la lettura cade, la proiezione va a zero. DA FARE.
- Segno «costo fisso»: `voci-fisse.sql` non prova che `authenticated` non possa scrivere `fissa` con un UPDATE diretto (oggi è negato dai grant di `59-contabilita.sql`). DA FARE.
- Appello, account: «Uscire adesso?» (`testoUscita` in `AvvisoUscita.tsx`) e il segno «presenze di un altro» in `Tablet.tsx` stanno nel `.tsx`: le frasi sono provate, il collegamento no. Solo collaudo a mano.

## Come si aggiorna

- Funzione nuova o percorso nuovo: una riga, nello stesso PR.
- Problema corretto: la prova che lo teneva fuori entra nella colonna Prove, e
  il buco esce da «Scoperti».
- Prova rimossa o rinominata: la riga si corregge.
- Una riga resta una riga: percorso, chi, cosa si rompe, i nomi delle prove.
  Niente date, rami, PR o storia: quelli stanno in `git log`. `npm run -s
  prova:registro` controlla righe corte e prove che esistono.
