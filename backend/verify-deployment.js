// Script to verify deployment and test all endpoints
import fetch from 'node-fetch';

async function verifyDeployment() {
    console.log('🔍 Verifying deployment...\n');

    const endpoints = [
        { name: 'Root endpoint', url: 'https://infan.onrender.com/', expected: 'INFAN Demo Backend Running' },
        { name: 'Webhook endpoint', url: 'https://infan.onrender.com/api/webhook', expected: 'Webhook endpoint is working' },
        { name: 'Payment endpoint', url: 'https://infan.onrender.com/api/payment', expected: 'Payment API is working' }
    ];

    for (const endpoint of endpoints) {
        try {
            console.log(`Testing ${endpoint.name}...`);
            const response = await fetch(endpoint.url, {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' }
            });

            const responseText = await response.text();
            const isSuccess = response.ok && responseText.includes(endpoint.expected);

            console.log(`  Status: ${response.status}`);
            console.log(`  Success: ${isSuccess ? '✅' : '❌'}`);
            console.log(`  Response: ${responseText.substring(0, 100)}...`);
            console.log('');

        } catch (error) {
            console.log(`  Error: ${error.message}`);
            console.log('');
        }
    }

    console.log('🎯 Deployment verification complete!');
}

verifyDeployment(); 