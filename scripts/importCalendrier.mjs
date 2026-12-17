import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const serviceAccountPath = path.join(__dirname, 'serviceAccountKey.json');
const calendrierPath = path.join(__dirname, 'calendrier.json');

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
const entries = JSON.parse(fs.readFileSync(calendrierPath, 'utf8'));

initializeApp({
  credential: cert(serviceAccount),
  databaseURL: 'https://app-le-fleury-default-rtdb.europe-west1.firebasedatabase.app',
});

const db = getFirestore();

async function run() {
  if (!Array.isArray(entries) || entries.length === 0) {
    console.log('Aucune entrée trouvée dans calendrier.json');
    return;
  }

  const chunkSize = 400;
  let totalWritten = 0;

  for (let i = 0; i < entries.length; i += chunkSize) {
    const batch = db.batch();
    const slice = entries.slice(i, i + chunkSize);

    for (const item of slice) {
      if (!item.date || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
        console.warn('Entrée ignorée (date invalide, attendu YYYY-MM-DD) :', item);
        continue;
      }

      const ref = db.collection('calendrier_ouverture').doc(item.date);
      batch.set(
        ref,
        {
          date: item.date,
          ouvert: Boolean(item.ouvert),
          horaires: item.horaires || '',
          note: item.note || '',
        },
        { merge: true }
      );
      totalWritten += 1;
    }

    await batch.commit();
  }

  console.log(`Import terminé : ${totalWritten} document(s) écrits dans calendrier_ouverture.`);
}

run().catch((err) => {
  console.error("Erreur lors de l'import :", err);
  process.exit(1);
});