const Razorpay = require("razorpay");

let razorpay = null;

function missingConfigError() {
  return new Error("Razorpay is not configured on the server.");
}

function createDisabledClient() {
  return {
    orders: {
      create() {
        throw missingConfigError();
      },
    },
    payments: {
      fetch() {
        throw missingConfigError();
      },
      capture() {
        throw missingConfigError();
      },
    },
  };
}

if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
} else {
  razorpay = createDisabledClient();
}

module.exports = razorpay;
