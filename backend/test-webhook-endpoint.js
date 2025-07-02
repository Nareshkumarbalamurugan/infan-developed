// Test script to check if webhook endpoint is reachable
import fetch from 'node-fetch';

async function testWebhookEndpoint() {
    try {
        console.log('Testing webhook endpoint...');

        const response = await fetch('https://infan.onrender.com/api/webhook', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            }
        });

        console.log('Response status:', response.status);
        console.log('Response headers:', Object.fromEntries(response.headers.entries()));
        const responseText = await response.text();
        console.log('Response body length:', responseText.length);
        console.log('Response body (first 500 chars):', responseText.substring(0, 500));

        if (response.ok) {
            if (responseText.includes('Webhook endpoint is working')) {
                console.log('✅ Webhook endpoint is working correctly!');
            } else if (responseText.includes('<!DOCTYPE html>')) {
                console.log('❌ Webhook endpoint is returning HTML instead of JSON - middleware issue!');
            } else {
                console.log('⚠️  Webhook endpoint responded but with unexpected content');
            }
        } else {
            console.log('❌ Webhook endpoint returned an error');
        }
    } catch (error) {
        console.error('❌ Error testing webhook endpoint:', error.message);
    }
}

testWebhookEndpoint(); 