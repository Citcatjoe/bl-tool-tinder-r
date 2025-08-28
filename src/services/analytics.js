import { db } from './firebase';
import { doc, updateDoc, increment, getDoc, runTransaction, getFirestore } from 'firebase/firestore';

/**
 * Envoie un événement au dataLayer pour un clic sur un lien global.
 * @param {string} docId - L'ID du document Firestore.
 */
export function dataLayerPushView(tinderDoc) {
  const iframeId = `storytelling_TIN_${tinderDoc}`;
  if (window.blickDataLayer) {
    window.blickDataLayer.push({
      event: 'iframe_impression',
      iframe_name: iframeId,
      iframe_id: 'iframe_impression',
    });
    //console.log(`Event "link global click" pushed for docId: ${docId}`);
    //alert(iframeId);
  } else {
    //console.error('blickDataLayer is not defined');
  }
}



/**
 * Incrémente le compteur de vues dans Firebase pour un document donné de manière atomique.
 * @param {string} docId - L'ID du document Firestore.
 */
export async function incrementCounterViews(docId) {
  const db = getFirestore();
  const ref = doc(db, 'embeds', docId);
  try {
    await runTransaction(db, async (transaction) => {
      const docSnap = await transaction.get(ref);
      if (!docSnap.exists()) return;
      const current = docSnap.data().counterViews || 0;
      transaction.update(ref, { counterViews: current + 1 });
    });
  } catch (e) {
    console.error('Erreur incrémentation counterViews:', e);
  }
}