# Timer ODS

L'app per iPhone e Android col timer della palestra: intervalli (Tabata, HIIT,
EMOM), conto alla rovescia e cronometro. Senza accesso, senza rete, i tempi
scelti restano sul telefono. È separata dal timer del sito (`timer/`), che
resta quello di istruttori e sale.

## Provarla

```bash
npm ci
npx expo run:ios        # serve Xcode
npx expo run:android    # serve l'SDK di Android e un JDK
```

`ios/` e `android/` li genera Expo da `app.json`: non si salvano e non si
cambiano a mano. Se CocoaPods si ferma su `Unicode Normalization`, prima
`export LANG=en_US.UTF-8`.

- `npm run tipi`: il controllo dei tipi.
- `npm run prova:timer-app`, dalla radice: le regole del timer
  (`src/lib/motore.ts`), senza telefono.

## A telefono bloccato

- **iPhone**: l'app resta viva suonando silenzio mentre il timer corre, quindi
  bip e voce arrivano. La musica delle altre app continua e non si abbassa.
- **Android**: il sistema ferma l'app, quindi i cambi di fase sono notifiche
  programmate col loro suono, senza il conto finale. Le programma
  `modules/avvisi`, un pezzo nativo nostro: con expo-notifications suonava solo
  la prima. Al massimo 60 cambi di fase, la fine sempre compresa.
- **Una chiamata**: su iPhone il timer va in pausa e non riparte da solo. Su
  Android continua.

## Prima degli store

Manca: gli account Apple Developer e Google Play della palestra, la firma, la
prova su telefoni veri a schermo bloccato per almeno 30 minuti, i testi e le
schermate delle schede, la pagina della privacy. Quando si potrà scaricare, va
descritta anche in `guida/`.
