// Wallet logic for Firebase only
import { db, admin } from '../lib/db.js';

const ADMIN_CUT = 0.12;

export async function updateWallet(creatorId, amount) {
  // Admin cut
  const creatorAmount = amount * (1 - ADMIN_CUT);
  const ref = db.collection('wallets').doc(creatorId);
  await db.runTransaction(async (t) => {
    const doc = await t.get(ref);
    const prev = doc.exists ? doc.data().balance : 0;
    t.set(ref, { balance: prev + creatorAmount }, { merge: true });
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
