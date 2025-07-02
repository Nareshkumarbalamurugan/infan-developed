// Manual unlock script for testing
import { db } from './src/lib/db.js';
import admin from 'firebase-admin';

async function createManualUnlock() {
    try {
        // Create a manual unlock record
        const unlockData = {
            viewerId: "viewer@gmail.com", // The viewer's email
            contentId: "HXdBmb655j2GV2594LhM", // The content ID from your contents collection
            unlockedAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        console.log('Creating manual unlock:', unlockData);

        const docRef = await db.collection('unlocks').add(unlockData);
        console.log('Manual unlock created successfully with ID:', docRef.id);

        // Also create a payment record
        const paymentData = {
            viewerId: "viewer@gmail.com",
            creatorId: "nareshkumarbalamurugan@gmail.com",
            contentId: "HXdBmb655j2GV2594LhM",
            amount: 1,
            paymentId: "manual_test",
            orderId: "manual_test",
            paymentStatus: "SUCCESS",
            paymentMethod: "manual",
            paymentTime: admin.firestore.FieldValue.serverTimestamp(),
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        console.log('Creating manual payment record:', paymentData);

        const paymentRef = await db.collection('payments').add(paymentData);
        console.log('Manual payment record created successfully with ID:', paymentRef.id);

    } catch (error) {
        console.error('Error creating manual unlock:', error);
    }
}

createManualUnlock(); 