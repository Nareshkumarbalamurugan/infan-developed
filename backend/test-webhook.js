// Test script to simulate webhook with the provided data
import fetch from 'node-fetch';

const webhookData = {
    "data": {
        "order": {
            "order_id": "order_10088192zIv0rdSj1aDaizsodwfuKl6WZN",
            "order_amount": 1,
            "order_currency": "INR",
            "order_tags": null
        },
        "payment": {
            "cf_payment_id": "4071526675",
            "payment_status": "SUCCESS",
            "payment_amount": 1,
            "payment_currency": "INR",
            "payment_message": "00::TRANSACTION HAS BEEN APPROVED",
            "payment_time": "2025-07-02T10:09:46+05:30",
            "bank_reference": "717347737855",
            "auth_id": null,
            "payment_method": {
                "upi": {
                    "channel": null,
                    "upi_id": "8148451139@axl",
                    "upi_payer_ifsc": null,
                    "upi_payer_account_number": null,
                    "upi_instrument": "UPI",
                    "upi_instrument_number": null
                }
            },
            "payment_group": "upi",
            "international_payment": {
                "international": false
            },
            "payment_surcharge": null
        },
        "customer_details": {
            "customer_name": null,
            "customer_id": "nareshkumarbalamurugan_gmail_com",
            "customer_email": "viewer@gmail.com",
            "customer_phone": "9999999999"
        },
        "payment_gateway_details": {
            "gateway_name": "CASHFREE",
            "gateway_order_id": null,
            "gateway_payment_id": null,
            "gateway_status_code": null,
            "gateway_order_reference_id": null,
            "gateway_settlement": "CASHFREE",
            "gateway_reference_name": null
        },
        "payment_offers": null,
        "terminal_details": null
    },
    "event_time": "2025-07-02T10:09:57+05:30",
    "type": "PAYMENT_SUCCESS_WEBHOOK"
};

// Add the order_note with the contentId and creatorId
webhookData.data.order.order_note = JSON.stringify({
    contentId: "HXdBmb655j2GV2594LhM", // The content ID from your contents collection
    contentTitle: "lhdsg",
    creatorId: "nareshkumarbalamurugan@gmail.com", // The actual creator email
    viewerEmail: "viewer@gmail.com"
});

async function testWebhook() {
    try {
        const payload = JSON.stringify(webhookData);

        const response = await fetch('https://infan.onrender.com/api/webhook', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-webhook-signature': 'test-signature', // Add signature header for testing
            },
            body: payload
        });

        console.log('Webhook response status:', response.status);
        const responseText = await response.text();
        console.log('Webhook response:', responseText);
    } catch (error) {
        console.error('Error testing webhook:', error);
    }
}

testWebhook(); 