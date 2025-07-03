// Wallet logic for Firebase only
import { db, admin } from '../lib/db.js';

const ADMIN_CUT = 0.12;

export async function updateWallet(creatorId, amount) {
  // Admin cut
  const creatorAmount = amount * 0.88;
  const adminAmount = amount * 0.12;
  console.log(`[updateWallet] creatorId: ${creatorId}, amount received: ${amount}, creatorAmount: ${creatorAmount}, adminAmount: ${adminAmount}`);
  const ref = db.collection('wallets').doc(creatorId);
  const adminRef = db.collection('wallets').doc('admin');
  await db.runTransaction(async (t) => {
    // Read both docs first
    const [doc, adminDoc] = await Promise.all([t.get(ref), t.get(adminRef)]);
    const prev = doc.exists ? doc.data().balance : 0;
    const adminPrev = adminDoc.exists ? adminDoc.data().balance : 0;
    // Then do all writes
    t.set(ref, { balance: prev + creatorAmount }, { merge: true });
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
