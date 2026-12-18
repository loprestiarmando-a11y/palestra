# MediaPipe Pose (copia locale)

File usati dalla sezione **Analisi video** (`js/video.js`) per trovare i 33 punti del corpo in ogni fotogramma.
Sono salvati qui, dentro il repository, così l'app non dipende da siti esterni e il video non lascia mai il telefono.

| File | Da dove viene |
|---|---|
| `vision_bundle.mjs`, `wasm/*` | pacchetto npm `@mediapipe/tasks-vision` versione **0.10.14** |
| `pose_landmarker_lite.task` | modello ufficiale Google "Pose Landmarker (lite)", float16, versione 1 |

- Autore: Google — progetto https://github.com/google-ai-edge/mediapipe
- Licenza: **Apache 2.0** (https://www.apache.org/licenses/LICENSE-2.0). Uso gratuito anche personale e commerciale.
- I file `wasm/*nosimd*` servono solo ai browser molto vecchi; quelli moderni usano gli altri.

Non modificare questi file a mano. Per aggiornare MediaPipe si scaricano di nuovo tutti insieme, della stessa versione.
