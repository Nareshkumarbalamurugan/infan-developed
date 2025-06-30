// Wallet logic for Firebase only
import { db, admin } from '../lib/db.js';

const ADMIN_CUT = 0.12;

export async function updateWallet(creatorId, amount) {
  // Admin cut
  const creatorAmount = amount * 0.88;
  const adminAmount = amount * 0.12;
  const ref = db.collection('wallets').doc(creatorId);
  const adminRef = db.collection('wallets').doc('admin');
  await db.runTransaction(async (t) => {
    const doc = await t.get(ref);
    const prev = doc.exists ? doc.data().balance : 0;
    t.set(ref, { balance: prev + creatorAmount }, { merge: true });
    // Admin wallet
    const adminDoc = await t.get(adminRef);
    const adminPrev = adminDoc.exists ? adminDoc.data().balance : 0;
    t.set(adminRef, { balance: adminPrev + adminAmount }, { merge: true });
  });
}

export async function getWallet(creatorId) {
  const doc = await db.collection('wallets').doc(creatorId).get();
  return doc.exists ? doc.data().balance : 0;
}

export async function deductWallet(creatorId, amount) {
  const ref = db.collection('wallets').doc(creatorId);
  await db.runTransaction(async (t) => {
    const doc = await t.get(ref);
    const prev = doc.exists ? doc.data().balance : 0;
    if (prev < amount) throw new Error('Insufficient balance');
    t.set(ref, { balance: prev - amount }, { merge: true });
  });
}
