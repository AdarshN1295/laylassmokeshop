process.env.COMMERCE_PHASE='2';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateRuntimeEnv } = require('../src/config/runtimeEnv');
const { paymentMethods } = require('../src/config/paymentMethods');

test('production COD starts without provider secrets; online payments require explicit configuration', () => {
    const previous = { ...process.env };
    try {
        Object.assign(process.env, { NODE_ENV: 'production', DB_HOST: 'localhost', DB_NAME: 'test', DB_USER: 'test', DB_PASSWORD: 'test',
            JWT_SECRET: 'test-only-secret-with-more-than-32-characters', EMAIL_USER: 'test@example.invalid', EMAIL_PASSWORD: 'test',
            STOREFRONT_URL: 'https://staging.example.invalid', ONLINE_PAYMENTS_ENABLED: 'false', COD_ENABLED: 'true' });
        delete process.env.RAZORPAY_KEY_ID;
        delete process.env.RAZORPAY_KEY_SECRET;
        delete process.env.RAZORPAY_WEBHOOK_SECRET;
        assert.equal(validateRuntimeEnv().isProduction, true);
        assert.deepEqual(paymentMethods(), { codEnabled: true, onlineEnabled: false });
        process.env.ONLINE_PAYMENTS_ENABLED = 'true';
        assert.throws(() => validateRuntimeEnv(), /RAZORPAY_KEY_ID/);
        process.env.COD_ENABLED = 'false';
        assert.equal(paymentMethods().codEnabled, false);
    } finally {
        for (const name of Object.keys(process.env)) if (!(name in previous)) delete process.env[name];
        Object.assign(process.env, previous);
    }
});
