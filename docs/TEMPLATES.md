# Formato checklist v1

Condividi questo file, non il backup di un sopralluogo: il backup può contenere
nominativi, note e altre informazioni riservate.

```json
{
  "kind": "giroverbale-template",
  "version": 1,
  "name": "Consegna sala civica",
  "summary": "Controllo indicativo prima di riconsegnare le chiavi.",
  "items": [
    {"group": "Chiusura", "label": "Le dotazioni sono state riposte?"},
    {"group": "Chiusura", "label": "Le anomalie sono state segnalate al referente?"}
  ]
}
```

Il nome è obbligatorio (100 caratteri); summary è facoltativo (240).
Servono 1–100 voci con label obbligatoria (360) e group facoltativo (70).
Le voci mantengono l'ordine del file. I testi vengono visualizzati come testo.
In app: **Dati e modelli → Importa checklist JSON**.
