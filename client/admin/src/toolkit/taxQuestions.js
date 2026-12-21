// The tax questionnaire the store owner fills in. Answers are saved as the
// "us-tax-profile" settings section and are for reference only; checkout reads
// "sales-tax-settings". A question with no `options` or `type` is a text box.

import productTaxTypes from "../../../../server/src/config/productTaxTypes.json";

const YES_NO = ["Yes", "No", "Not sure"];
const LICENSE = ["Active", "Applied, waiting", "Do not have it", "Not sure"];

export const PRODUCT_TYPES = productTaxTypes;

export const PRODUCT_FIELDS = [
  ["sold", "Do you sell this?", YES_NO],
  ["salesTax", "Is sales tax charged?", YES_NO],
  ["excise", "Who pays the tobacco or vape tax?", ["Supplier already paid it", "We pay it ourselves", "No such tax applies", "Not sure"]],
  ["rate", "Tax rate, if you know it", null],
];

export const SECTIONS = [
  {
    title: "Business details",
    questions: [
      ["legalName", "Legal business name", { hint: "As shown on the business registration." }],
      ["entityType", "Business type", { options: ["LLC", "Corporation", "Sole proprietor", "Partnership", "Not sure"] }],
      ["ein", "Federal tax ID (EIN)", { hint: "Optional. Never enter a Social Security number here." }],
      ["originAddress", "Store address", { hint: "Street, city, state and ZIP." }],
      ["businessRole", "How does the business operate?", { options: ["Retail only", "Retail and wholesale", "Importer or distributor", "Manufacturer", "Not sure"] }],
      ["accountant", "Accountant's name, phone and email"],
    ],
  },
  {
    title: "Sales tax registration",
    questions: [
      ["vendorLicenseStatus", "Ohio vendor's license (sales tax permit)", { options: LICENSE }],
      ["vendorLicenseNumber", "Ohio vendor's license number"],
      ["filingFrequency", "How often are sales tax returns filed?", { options: ["Monthly", "Quarterly", "Twice a year", "Not filing yet", "Not sure"] }],
      ["filing", "Who files the returns?", { hint: "Name of the person or company." }],
      ["registeredStates", "Other states where you are registered for sales tax", { hint: "Write None if only Ohio." }],
      ["exemptSales", "Do you sell to resellers or tax-exempt customers?", { options: YES_NO }],
    ],
  },
  {
    title: "Tobacco and vape licenses",
    questions: [
      ["tobaccoLicense", "License to sell tobacco and vapes at the store", { options: LICENSE }],
      ["tobaccoLicenseNumber", "License number and who issued it"],
      ["tobaccoLicenseExpiry", "License expiry date", { type: "date" }],
      ["distributorLicense", "Ohio tobacco or vapor distributor license", { options: [...LICENSE, "Not needed, confirmed by accountant"] }],
      ["supplierInvoices", "Do supplier invoices show that Ohio tobacco or vapor tax was paid?", { options: ["Yes, all of them", "Some of them", "No", "Not sure"], hint: "Buying from a supplier is not proof by itself. Keep the invoices." }],
      ["outOfStateSuppliers", "Do you buy stock from outside Ohio or import it?", { options: YES_NO, hint: "The store may then have to pay the tax itself." }],
      ["suppliers", "Main suppliers", { hint: "Company names and states.", type: "long" }],
    ],
  },
  {
    title: "CBD, Delta-8 and THC",
    description: "Ohio restricted intoxicating hemp products in March 2026, and federal rules were also changing. Get legal advice before listing any.",
    questions: [
      ["hempReviewed", "Has a lawyer confirmed these products can be sold?", { options: ["Yes", "No", "We do not sell them", "Not sure"] }],
      ["hempNotes", "What did they advise?", { type: "long" }],
    ],
  },
  {
    title: "Shipping to customers",
    description: "The store is pickup only today. Federal law (the PACT Act) has registration, reporting, age-check and delivery rules for shipping products such as vapes, and states add their own.",
    questions: [
      ["shippingPlan", "Do you plan to ship orders?", { options: ["No, pickup only", "Ohio only", "Other states too", "Not sure"] }],
      ["restrictedDestinations", "Which states do you want to ship to?", { type: "long" }],
      ["pactRegistered", "Registered with ATF and the states under the PACT Act?", { options: ["Yes", "No", "Not shipping", "Not sure"] }],
      ["nexusReviewed", "Has the accountant checked which other states' taxes you would owe?", { options: ["Yes", "No", "Not shipping", "Not sure"] }],
      ["ageVerificationProvider", "Age-verification company", { hint: "Write None if not chosen yet." }],
      ["shippingPartner", "Delivery company that accepts these products with adult signature", { hint: "Write None if not chosen yet." }],
    ],
  },
  {
    title: "Card payments",
    description: "Many card processors treat smoke shops as high risk and can close accounts that did not declare their products.",
    questions: [
      ["processorApproved", "Has a card processor approved your products in writing?", { options: ["Yes", "No", "Cash only for now", "Not sure"] }],
      ["processorName", "Processor name and contact"],
    ],
  },
  {
    title: "Tax calendar and records",
    questions: [
      ["nextDueDate", "Next sales tax return due", { type: "date", hint: "A return is usually due even for a period with no sales." }],
      ["taxAccountAccess", "Who can log in to the state tax account?", { hint: "Names only. Never write passwords here." }],
      ["resaleCertificate", "Do suppliers have your resale certificate?", { options: ["Yes, all of them", "Some of them", "No", "Not sure"], hint: "It lets the store buy stock for resale without paying sales tax." }],
      ["exemptionCertificates", "Do you keep a certificate for every tax-free customer?", { options: ["Yes", "No", "We have no tax-free customers", "Not sure"] }],
      ["refundTax", "Is sales tax given back on refunds and cancellations?", { options: YES_NO }],
      ["salesByState", "Yearly sales outside Ohio, by state", { type: "long", hint: "Many states require tax collection above a limit, often $100,000 a year. Write None if pickup only." }],
      ["catStatus", "Ohio Commercial Activity Tax (CAT)", { options: ["Registered", "Not needed, confirmed by accountant", "Not checked yet", "Not sure"], hint: "A separate tax on larger businesses' total sales." }],
      ["useTax", "Is tax paid on supplies bought without sales tax?", { options: ["Yes", "No", "We have no such purchases", "Not sure"], hint: "For example, equipment ordered online from another state." }],
      ["form1099k", "Who handles the 1099-K form from the card processor?", { hint: "It reports card sales for income tax. Write None if cash only." }],
      ["recordKeeping", "Where are invoices and tax records kept, and for how long?", { type: "long" }],
    ],
  },
  {
    title: "Sign-off",
    questions: [
      ["reviewedBy", "Answers checked by", { hint: "Name of the accountant or tax adviser." }],
      ["reviewedOn", "Date checked", { type: "date" }],
      ["clientNotes", "Anything else, or questions for us", { type: "long" }],
    ],
  },
];

export const QUESTION_KEYS = SECTIONS.flatMap((section) => section.questions.map(([key]) => key));

export function productAnswered(answer = {}) {
  return answer.sold === "No" || Boolean(answer.sold && answer.salesTax && answer.excise);
}

/** Question and answer rows, to email to an accountant. */
export function answerRows(profile) {
  const products = PRODUCT_TYPES.flatMap(([key, name]) =>
    PRODUCT_FIELDS.map(([field, label]) => ({ section: name, question: label, answer: profile.products?.[key]?.[field] || "" }))
  );
  const answers = SECTIONS.flatMap((section) =>
    section.questions.map(([key, label]) => ({ section: section.title, question: label, answer: profile[key] || "" }))
  );
  return [...products, ...answers];
}
