
export type PolicyBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "h3"; text: string };

export type PolicySection = {
  heading: string;
  blocks: PolicyBlock[];
};

export type Policy = {
  slug: string;
  title: string;
  description: string;
  effectiveDate?: string;
  intro: string;
  sections: PolicySection[];
  contactHeading: string;
  contactIntro: string;
  closing: string;
};

const p = (text: string): PolicyBlock => ({ type: "p", text });
const ul = (...items: string[]): PolicyBlock => ({ type: "ul", items });
const h3 = (text: string): PolicyBlock => ({ type: "h3", text });

export const TERMS: Policy = {
  slug: "terms",
  title: "Terms & Conditions",
  description:
    "The terms that govern your use of the SBM Fabrics Hub website and your purchases of our fabrics.",
  intro:
    "Welcome to SBM Fabrics Hub. These Terms & Conditions govern your access to and use of our website, products and services. By browsing our website, placing an order or purchasing from us, you agree to these Terms & Conditions. Please read them carefully before completing a purchase.",
  sections: [
    {
      heading: "About SBM Fabrics Hub",
      blocks: [
        p(
          "SBM Fabrics Hub is an online fabric retail and wholesale business specialising in quality Ankara, Aso-Ebi and other carefully selected fabrics.",
        ),
        p(
          "Our commitment is to help men and women wear the quality fabrics they deserve while delivering an enjoyable and reliable shopping experience.",
        ),
      ],
    },
    {
      heading: "Products and Product Descriptions",
      blocks: [
        ul(
          "We make reasonable efforts to ensure that all product descriptions, photographs, colours, prices and other information displayed on our website are accurate.",
          "Fabric colours may appear slightly different due to lighting, photography, screen brightness and device settings.",
          "Actual fabric appearance may therefore vary slightly from what is displayed online.",
          "Product availability is subject to stock levels.",
          "Customers are encouraged to confirm fabric availability, quantity and price before making payment.",
        ),
      ],
    },
    {
      heading: "Orders and Payments",
      blocks: [
        ul(
          "Orders are confirmed only after payment has been received and verified.",
          "Customers must ensure that their selected fabric, quantity, delivery address and contact details are correct before completing payment.",
          "Orders are subject to product availability.",
          "Where an item becomes unavailable after payment, we will contact the customer to discuss an appropriate alternative or refund.",
          "Customers are responsible for ensuring that payments are made only into the official payment accounts provided by SBM Fabrics Hub.",
          "Proof of payment may be requested to facilitate order verification.",
        ),
      ],
    },
    {
      heading: "Pricing and Promotions",
      blocks: [
        ul(
          "All product prices are displayed in Nigerian Naira (₦), unless otherwise stated.",
          "Prices may change without prior notice. However, a confirmed order will be handled according to the agreed purchase price.",
          "Discounts, promotional offers and special sales are subject to their stated terms, conditions and validity periods.",
          "Promotional offers cannot be combined unless expressly stated.",
          "Special promotional terms will be communicated separately where applicable.",
        ),
      ],
    },
    {
      heading: "Retail and Wholesale Purchases",
      blocks: [
        p(
          "SBM Fabrics Hub welcomes both retail and wholesale customers. Wholesale prices, minimum order quantities and applicable discounts will be communicated where relevant. Wholesale orders may be subject to separate payment and fulfilment arrangements agreed upon before purchase.",
        ),
      ],
    },
    {
      heading: "Delivery",
      blocks: [
        p(
          "We deliver to customers within Lagos, other locations across Nigeria, the United Kingdom and the United States. Delivery fees, estimated delivery periods and applicable delivery arrangements will be communicated before an order is completed. Please refer to our Delivery Policy for further information.",
        ),
      ],
    },
    {
      heading: "Returns and Refunds",
      blocks: [
        p(
          "We aim to ensure that every customer receives the correct products in satisfactory condition. Customers who receive incorrect, defective or materially different products from what was ordered should contact us promptly. Returns and refunds are handled in accordance with our Refund & Returns Policy and applicable Nigerian consumer protection laws.",
        ),
      ],
    },
    {
      heading: "Customer Responsibilities",
      blocks: [
        p("By placing an order, customers agree to:"),
        ul(
          "Provide accurate personal, contact and delivery information.",
          "Confirm product details and quantities before payment.",
          "Make payments through authorised payment channels.",
          "Ensure someone is available to receive the delivery.",
          "Communicate respectfully with our customer service team.",
          "Avoid fraudulent transactions or misuse of our website.",
        ),
      ],
    },
    {
      heading: "Website Use",
      blocks: [
        p("Customers must not:"),
        ul(
          "Use our website for fraudulent or unlawful activities.",
          "Attempt to disrupt the website or interfere with its security.",
          "Copy or reproduce our website content, product photographs, branding or business materials for commercial purposes without written permission.",
          "Provide false information when placing orders.",
        ),
      ],
    },
    {
      heading: "Intellectual Property",
      blocks: [
        p(
          "All SBM Fabrics Hub branding, logos, website content, photographs, graphics, designs and other original materials remain the property of SBM Fabrics Hub or their respective rights holders. Unauthorised reproduction, distribution or commercial use is prohibited.",
        ),
      ],
    },
    {
      heading: "Limitation of Liability",
      blocks: [
        p(
          "SBM Fabrics Hub will take reasonable steps to provide accurate product information and fulfil customer orders. Nothing in these Terms & Conditions excludes or limits any consumer rights or legal obligations that cannot lawfully be excluded or limited under applicable Nigerian law.",
        ),
      ],
    },
    {
      heading: "Changes to These Terms",
      blocks: [
        p(
          "We reserve the right to update or amend these Terms & Conditions when necessary. Updated versions will be published on our website with the revised effective date. Customers are encouraged to review this page periodically.",
        ),
      ],
    },
    {
      heading: "Governing Law",
      blocks: [
        p(
          "These Terms & Conditions shall be governed by the laws of the Federal Republic of Nigeria. Any disputes arising from purchases or the use of our website will be handled in accordance with applicable Nigerian laws.",
        ),
      ],
    },
  ],
  contactHeading: "Contact Information",
  contactIntro:
    "For questions, complaints or further clarification concerning these Terms & Conditions, please contact:",
  closing: "Thank you for choosing SBM Fabrics Hub.",
};

export const PRIVACY: Policy = {
  slug: "privacy",
  title: "Privacy Policy",
  description:
    "How SBM Fabrics Hub collects, uses, stores and protects your personal information.",
  effectiveDate: "26 November 2026",
  intro:
    "At SBM Fabrics Hub, we respect your privacy and are committed to protecting your personal information. This Privacy Policy explains how we collect, use, store and protect your personal information when you visit our website, contact us or purchase our products. By using our website and services, you acknowledge that you have read this Privacy Policy.",
  sections: [
    {
      heading: "Information We Collect",
      blocks: [
        p("We may collect the following information when you interact with our business:"),
        h3("Personal Information"),
        ul(
          "Full name.",
          "Phone number.",
          "Email address.",
          "Delivery address.",
          "Billing information, where applicable.",
        ),
        h3("Order Information"),
        ul(
          "Products purchased.",
          "Fabric types and quantities.",
          "Order history.",
          "Payment confirmation and transaction references.",
        ),
        h3("Website Information"),
        ul(
          "IP address.",
          "Browser and device information.",
          "Website activity and browsing preferences.",
          "Cookies and similar tracking technologies, where enabled.",
        ),
        p(
          "We only collect information that is reasonably necessary for our business operations and the purposes explained in this policy.",
        ),
      ],
    },
    {
      heading: "How We Use Your Information",
      blocks: [
        p("We collect and process personal information for the following purposes:"),
        ul(
          "To process and confirm customer orders.",
          "To verify payments.",
          "To arrange product packaging and delivery.",
          "To communicate order updates and delivery information.",
          "To respond to enquiries, complaints and customer feedback.",
          "To improve our website, products and customer experience.",
          "To maintain appropriate business and transaction records.",
          "To prevent fraudulent transactions and protect our business.",
          "To send promotional messages and special offers where permitted by law and in accordance with your preferences.",
        ),
      ],
    },
    {
      heading: "Sharing of Personal Information",
      blocks: [
        p(
          "SBM Fabrics Hub does not sell customers' personal information to third parties. However, we may share relevant information with trusted service providers when necessary to operate our business, including:",
        ),
        ul(
          "Payment processors and financial service providers for transaction verification.",
          "Delivery companies and dispatch riders for order fulfilment.",
          "Website hosting and technical service providers.",
          "Professional advisers or regulatory authorities where legally required.",
        ),
        p(
          "We only share information reasonably necessary for the relevant purpose and take appropriate steps to protect customer information.",
        ),
      ],
    },
    {
      heading: "Payment Security",
      blocks: [
        p(
          "Payments made through our website or authorised payment channels may be processed by third-party payment providers. We do not intend to collect or store customers' full card details or security codes directly. Customers should avoid sharing their card PINs, passwords, one-time passwords (OTPs) or other confidential banking credentials with anyone claiming to represent SBM Fabrics Hub.",
        ),
      ],
    },
    {
      heading: "Cookies and Website Tracking",
      blocks: [
        p("Our website may use cookies and similar technologies to:"),
        ul(
          "Improve website functionality.",
          "Remember customer preferences.",
          "Understand website traffic and usage.",
          "Improve the overall shopping experience.",
        ),
        p(
          "You may manage or disable cookies through your browser settings. Please note that disabling certain cookies may affect some website features. Where required, we will obtain consent before using non-essential cookies.",
        ),
      ],
    },
    {
      heading: "How We Protect Your Information",
      blocks: [
        p(
          "We take reasonable technical and organisational measures to protect customer information against unauthorised access, loss, misuse, alteration or disclosure. Access to personal information is restricted to authorised persons and service providers who need it for legitimate business purposes. Although we take reasonable precautions, no online system or electronic transmission can be guaranteed to be completely secure.",
        ),
      ],
    },
    {
      heading: "How Long We Keep Your Information",
      blocks: [
        p(
          "We retain personal information only for as long as reasonably necessary to fulfil the purposes for which it was collected, including:",
        ),
        ul(
          "Processing and managing customer orders.",
          "Maintaining financial and transaction records.",
          "Resolving complaints and disputes.",
          "Meeting applicable legal and regulatory obligations.",
        ),
        p(
          "When information is no longer required, we will take appropriate steps to securely delete or anonymise it, subject to applicable legal retention requirements.",
        ),
      ],
    },
    {
      heading: "Your Privacy Rights",
      blocks: [
        p("Subject to applicable law, you may have the right to:"),
        ul(
          "Request access to your personal information.",
          "Request correction of inaccurate or incomplete information.",
          "Request deletion of personal information where legally permissible.",
          "Object to certain forms of processing.",
          "Withdraw consent where processing is based on consent.",
          "Request a copy of your personal information where applicable.",
          "Lodge a complaint with the relevant data protection authority.",
        ),
        p("To exercise these rights, please contact us using the details below."),
      ],
    },
    {
      heading: "Marketing Communications",
      blocks: [
        p(
          "We may occasionally share updates about new fabric collections, special promotions, discounts and other business announcements. You may opt out of promotional communications at any time by following the unsubscribe instructions provided or contacting us directly. Opting out of marketing communications will not affect essential messages relating to existing orders or transactions.",
        ),
      ],
    },
    {
      heading: "Third-Party Websites",
      blocks: [
        p(
          "Our website may contain links to third-party websites or services. SBM Fabrics Hub is not responsible for the privacy practices, content or security of external websites. We encourage customers to review the privacy policies of those websites before sharing personal information.",
        ),
      ],
    },
    {
      heading: "Children's Privacy",
      blocks: [
        p(
          "Our website and services are intended for general customers and are not specifically directed at children. We do not knowingly collect personal information from children without appropriate authorisation where required by law.",
        ),
      ],
    },
    {
      heading: "Changes to This Privacy Policy",
      blocks: [
        p(
          "We may update this Privacy Policy periodically to reflect changes in our business operations, website features or applicable legal requirements. Any changes will be published on this page with an updated effective date.",
        ),
      ],
    },
  ],
  contactHeading: "Contact Us",
  contactIntro: "For privacy-related questions, requests or complaints, please contact:",
  closing:
    "We are committed to treating your personal information with care, transparency and respect.",
};

export const DELIVERY: Policy = {
  slug: "delivery-policy",
  title: "Delivery Policy",
  description:
    "How SBM Fabrics Hub processes, packages and delivers your fabric orders, including charges and timelines.",
  intro:
    "At SBM Fabrics Hub, we understand that receiving your fabrics safely and on time is an important part of your shopping experience. We are committed to ensuring that every order is properly processed, packaged and delivered to our customers. This Delivery Policy explains our delivery process, charges, timelines and customer responsibilities.",
  sections: [
    {
      heading: "Delivery Coverage",
      blocks: [p("We currently accept orders from customers within:"), ul("Nigeria", "UK & USA")],
    },
    {
      heading: "Order Processing",
      blocks: [
        ul(
          "All orders are processed after payment has been received and verified.",
          "Customers will receive an order confirmation once payment has been confirmed.",
          "Orders are prepared for dispatch based on product availability and our processing schedule.",
          "Processing and dispatch timelines will be communicated to customers.",
          "Orders placed during promotional campaigns, holidays or peak sales periods may require additional processing time.",
        ),
      ],
    },
    {
      heading: "Delivery Timelines",
      blocks: [
        p(
          "Delivery timelines depend on the customer's location, dispatch arrangements and courier availability. Our estimated delivery periods will be communicated at the point of purchase or order confirmation.",
        ),
        p(
          "Please note that delivery estimates are not guaranteed dates. Delays may occasionally occur due to circumstances beyond our reasonable control, including traffic, weather conditions, public holidays and courier disruptions. Where a significant delay occurs, we will make reasonable efforts to inform affected customers.",
        ),
      ],
    },
    {
      heading: "Delivery Charges",
      blocks: [
        p(
          "Delivery fees are determined by the customer's location, delivery method and applicable courier charges.",
        ),
        ul(
          "Delivery charges will be communicated before order confirmation.",
          "Customers are responsible for applicable delivery fees unless a free delivery promotion applies.",
          "Free delivery offers are subject to the specific conditions and validity periods advertised.",
          "Delivery promotions may have minimum purchase requirements and geographical restrictions.",
        ),
        p(
          "For example, where an offer provides free delivery for qualifying Lagos orders above ₦100,000, the stated promotional conditions will apply.",
        ),
      ],
    },
    {
      heading: "Order Dispatch and Tracking",
      blocks: [
        p(
          "Once an order has been dispatched, customers may receive relevant delivery information, including dispatch confirmation and tracking details where available. Customers are encouraged to remain reachable by phone to facilitate successful delivery.",
        ),
      ],
    },
    {
      heading: "Customer Responsibilities",
      blocks: [
        p("To ensure smooth delivery, customers are expected to:"),
        ul(
          "Provide a complete and accurate delivery address.",
          "Provide an active phone number.",
          "Be available to receive their orders or arrange for an authorised representative to receive them.",
          "Respond promptly to calls from delivery personnel.",
          "Confirm their delivery details before dispatch.",
        ),
        p(
          "SBM Fabrics Hub will not be responsible for delivery difficulties resulting from incorrect or incomplete information supplied by the customer, although we will make reasonable efforts to assist in resolving such issues.",
        ),
      ],
    },
    {
      heading: "Failed Delivery and Redelivery",
      blocks: [
        p(
          "Where delivery cannot be completed because the customer is unavailable, unreachable or has provided incorrect delivery information:",
        ),
        ul(
          "The delivery company may attempt to contact the customer.",
          "An additional delivery attempt may be arranged.",
          "Additional delivery charges may apply where a new dispatch is required.",
        ),
        p(
          "Any applicable additional charge will be communicated to the customer before redelivery is arranged.",
        ),
      ],
    },
    {
      heading: "Inspection Upon Delivery",
      blocks: [
        p(
          "Customers are encouraged to inspect their packages upon receipt. If an order appears damaged, incomplete or different from what was purchased, customers should contact SBM Fabrics Hub promptly and provide photographs or other relevant evidence. This will help us investigate and resolve the issue.",
        ),
      ],
    },
    {
      heading: "Delivery Delays and Lost Packages",
      blocks: [
        p(
          "We work with delivery partners to ensure safe and timely deliveries, but unexpected delays may occur. If an order is significantly delayed or appears to have been lost, please contact our customer service team. We will liaise with the relevant delivery provider and take reasonable steps to resolve the matter. Customers' statutory rights relating to non-delivery remain unaffected by this policy.",
        ),
      ],
    },
    {
      heading: "International Delivery",
      blocks: [
        p(
          "We deliver to customers in the United Kingdom and the United States. International orders are subject to separate shipping charges, customs requirements and delivery timelines, which will be communicated and agreed before payment. Any customs duties or import charges in the destination country are the customer's responsibility. Customers in other countries may contact us to enquire about possible delivery arrangements.",
        ),
      ],
    },
  ],
  contactHeading: "Contact Information",
  contactIntro: "For delivery enquiries, tracking assistance or complaints, please contact:",
  closing:
    "Thank you for shopping with SBM Fabrics Hub. We appreciate your trust and look forward to delivering quality fabrics to you.",
};

export const REFUNDS: Policy = {
  slug: "refund-policy",
  title: "Refund & Returns Policy",
  description:
    "When and how you can return, exchange or get a refund for fabrics bought from SBM Fabrics Hub.",
  effectiveDate: "26 November 2026",
  intro:
    "At SBM Fabrics Hub, customer satisfaction is important to us. We take care to ensure that the fabrics ordered by our customers are properly selected, checked and packaged before dispatch. However, we understand that issues may occasionally arise. This policy explains the circumstances under which returns, exchanges and refunds may be requested.",
  sections: [
    {
      heading: "Eligibility for Returns",
      blocks: [
        p("Customers may request a return where:"),
        ul(
          "The fabric delivered is different from the fabric ordered.",
          "The quantity delivered is incorrect.",
          "The fabric arrives damaged or defective.",
          "The product has a material defect that was not disclosed before purchase.",
          "The product received is materially different from its description or agreed specifications.",
        ),
        p(
          "All return requests will be reviewed fairly and in accordance with applicable Nigerian consumer protection laws.",
        ),
      ],
    },
    {
      heading: "Conditions for Returns",
      blocks: [
        p("Where a return is requested, customers should:"),
        ul(
          "Notify SBM Fabrics Hub as soon as reasonably possible after receiving the order.",
          "Provide their order number or proof of purchase.",
          "Explain the reason for the return.",
          "Provide clear photographs or videos where the complaint involves damage, defects or an incorrect product.",
          "Keep the fabric in its original condition pending instructions from our customer service team.",
        ),
        p(
          "Where a return is based on a change of mind, the fabric should remain unused, unwashed, unaltered and uncut, with its original packaging where available. Such requests will be assessed in line with applicable consumer rights and the circumstances of the purchase.",
        ),
      ],
    },
    {
      heading: "Non-Returnable Circumstances",
      blocks: [
        p(
          "Subject to customers' statutory rights, we may decline discretionary returns in circumstances such as:",
        ),
        ul(
          "Fabrics that have been cut, altered, washed or used after delivery.",
          "Damage caused by improper handling or storage after delivery.",
          "Products returned without prior communication or sufficient proof of purchase.",
          "Minor colour variations resulting from screen settings, lighting or photography, where the product otherwise matches its description.",
        ),
        p(
          "These conditions do not remove a customer's legal right to an appropriate remedy where goods are defective, incorrectly supplied or otherwise subject to mandatory return or refund rights under applicable law.",
        ),
      ],
    },
    {
      heading: "Refund Eligibility",
      blocks: [
        p("A refund may be provided where:"),
        ul(
          "An incorrect product has been delivered, and an appropriate replacement is unavailable or unsuitable.",
          "A product is confirmed to be defective or materially different from the agreed description, and a refund is the appropriate remedy.",
          "An order cannot be fulfilled after payment because the product is unavailable.",
          "An order is cancelled in circumstances where a refund is required under applicable law or the agreed terms of purchase.",
          "Another circumstance arises in which a refund is required by law.",
        ),
        p(
          "Where appropriate, we may offer a replacement, exchange or refund, taking into account the customer's rights and the circumstances of the complaint.",
        ),
      ],
    },
    {
      heading: "Refund Process",
      blocks: [
        p("To request a refund, customers should contact our customer service team with:"),
        ul(
          "Full name.",
          "Order number.",
          "Date of purchase.",
          "Description of the issue.",
          "Proof of payment.",
          "Relevant photographs or videos, where applicable.",
        ),
        p(
          "Once a complaint has been received, our team will review the information and communicate the next steps. Where a refund is approved, it will generally be processed through the original payment method or another mutually agreed payment arrangement. Refund processing times may depend on the payment provider or financial institution. We will communicate the expected processing period to the customer.",
        ),
      ],
    },
    {
      heading: "Exchanges and Replacements",
      blocks: [
        p(
          "Where an incorrect or defective fabric has been delivered, we will assess the complaint and determine an appropriate resolution. Depending on product availability and the customer's circumstances, this may include:",
        ),
        ul(
          "Replacement with the correct product.",
          "Exchange for an agreed alternative.",
          "A refund where appropriate.",
        ),
        p(
          "Any replacement or exchange arrangement will be communicated and agreed upon with the customer.",
        ),
      ],
    },
    {
      heading: "Return Delivery Costs",
      blocks: [
        p(
          "Where a return is necessary because SBM Fabrics Hub supplied an incorrect, defective or materially misdescribed product, we will make reasonable arrangements to cover the necessary return costs. Where a discretionary return is accepted for reasons unrelated to an error or defect on our part, the customer may be responsible for the return delivery cost, where lawful and agreed in advance.",
        ),
      ],
    },
    {
      heading: "Promotional and Discounted Purchases",
      blocks: [
        p(
          "Products purchased during promotional campaigns, clearance sales or special discount periods remain subject to this Refund & Returns Policy. A promotional or discounted price does not automatically remove a customer's statutory consumer rights. Any special return or exchange conditions applicable to a particular promotion will be clearly communicated before purchase and will not override rights protected by law.",
        ),
      ],
    },
    {
      heading: "Order Cancellation",
      blocks: [
        p(
          "Customers who wish to cancel an order should contact us as soon as possible. Cancellation requests made before dispatch will be reviewed based on the order's processing status and applicable legal requirements. Orders already dispatched may be subject to the return procedures outlined in this policy. Nothing in this section limits any cancellation or refund rights available to customers under applicable law.",
        ),
      ],
    },
    {
      heading: "Important Notice About Fabric Purchases",
      blocks: [
        p("We encourage customers to carefully confirm the following before making payment:"),
        ul(
          "Fabric design and pattern.",
          "Fabric type and description.",
          "Required yardage.",
          "Quantity.",
          "Product price.",
          "Availability.",
        ),
        p(
          "Our customer service team will be available to assist with product enquiries before an order is confirmed.",
        ),
      ],
    },
    {
      heading: "Consumer Rights",
      blocks: [
        p(
          "This policy is intended to operate in accordance with the Federal Competition and Consumer Protection Act 2018 and other applicable Nigerian laws. Where any provision of this policy conflicts with a mandatory legal consumer protection requirement, the applicable legal requirement will prevail.",
        ),
      ],
    },
  ],
  contactHeading: "Contact Us",
  contactIntro: "For return, exchange or refund enquiries, please contact:",
  closing:
    "We appreciate your understanding and continued support. Thank you for choosing SBM Fabrics Hub.",
};

export const POLICIES = [TERMS, PRIVACY, DELIVERY, REFUNDS];
