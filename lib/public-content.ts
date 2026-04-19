export type PublicContentSection = {
  title: string;
  paragraphs: string[];
  bullets?: string[];
};

type PublicPageContent = {
  title: string;
  description: string;
  intro: string;
  sections: PublicContentSection[];
};

export const howItWorksContent: PublicPageContent = {
  title: "How It Works",
  description:
    "How v-property works as a property listing and enquiry-forwarding platform for Limpopo/Vhembe.",
  intro:
    "v-property is a property listing and enquiry-forwarding platform focused on Limpopo/Vhembe. The platform helps users discover listings and send enquiries to the relevant listing practitioner or responsible contact.",
  sections: [
    {
      title: "Browse local listings",
      paragraphs: [
        "Users can browse property listings within the current Limpopo/Vhembe coverage area and explore available homes, land, and other property categories.",
        "Listing pages are designed to help users review local options and decide whether they want to contact the relevant listing practitioner or responsible contact directly through the platform.",
      ],
    },
    {
      title: "Review listing information",
      paragraphs: [
        "Each listing page may include property details, pricing, photos, location context, a listing reference, and informational freshness cues.",
        "Users should verify pricing, availability, and property details directly with the relevant listing practitioner or responsible contact before relying on a listing.",
      ],
    },
    {
      title: "Send an enquiry",
      paragraphs: [
        "When a user submits an enquiry through a listing page, v-property forwards that enquiry to the relevant listing practitioner or responsible contact associated with the listing.",
        "v-property does not negotiate, conclude, or manage the underlying property transaction on behalf of users.",
      ],
    },
    {
      title: "Platform boundaries",
      paragraphs: [
        "v-property remains portal-only. It helps users discover listings and route enquiries, but it does not step into the role of a transacting intermediary.",
      ],
      bullets: [
        "v-property is not the estate agent, attorney, financial adviser, broker, negotiator, or transaction handler for users.",
        "v-property does not accept mandates in its own name or represent buyers, sellers, landlords, or tenants in negotiations.",
        "v-property does not receive deposits, rent, trust money, or other transaction funds.",
      ],
    },
  ],
};

export const privacyContent: PublicPageContent = {
  title: "Privacy Notice",
  description:
    "How v-property handles website contact details and listing enquiry information.",
  intro:
    "This Privacy Notice explains how v-property handles personal information submitted through the website. v-property is operated by Sikhwari Group (Pty) Ltd and functions as a property listing and enquiry-forwarding platform focused on Limpopo/Vhembe.",
  sections: [
    {
      title: "Information we collect",
      paragraphs: [
        "We may collect the information a user chooses to submit through website contact forms or listing enquiry forms, including name, phone number, optional email address, message content, and the relevant listing reference where applicable.",
        "We may also collect routine technical information needed to operate, secure, and improve the website, such as basic request and device data.",
      ],
    },
    {
      title: "How we use information",
      paragraphs: [
        "We use submitted information to respond to website queries, forward listing enquiries to the relevant listing practitioner or responsible contact, maintain service operations, and support security, audit, and compliance needs.",
        "v-property does not use website enquiry data to act as a negotiator, attorney, financial adviser, or transaction handler for users.",
      ],
    },
    {
      title: "How information may be shared",
      paragraphs: [
        "Listing enquiries may be shared with the relevant listing practitioner or responsible contact so that they can respond to the user directly.",
        "Information may also be shared with service providers supporting the website or where disclosure is required by law, regulation, or a lawful request.",
      ],
    },
    {
      title: "Retention and rights",
      paragraphs: [
        "We retain submitted information for as long as reasonably necessary for operational, security, record-keeping, and legal purposes, after which it may be deleted or de-identified where appropriate.",
        "Subject to applicable law, a user may request access to, correction of, or deletion of personal information, or raise a privacy concern using the contact details provided on this website.",
      ],
    },
    {
      title: "Privacy contact",
      paragraphs: [
        "Information Officer: Fhatuwani Sikhwari.",
        "Privacy and data requests can be sent to info@sikhwarigroup.com or Fhatuwani.Sikhwari@sikhwarigroup.com.",
      ],
    },
  ],
};

export const termsContent: PublicPageContent = {
  title: "Terms of Use",
  description:
    "Terms governing use of the v-property website and enquiry-forwarding platform.",
  intro:
    "These Terms of Use apply to the use of the v-property website. v-property operates as a property listing and enquiry-forwarding platform focused on Limpopo/Vhembe.",
  sections: [
    {
      title: "Website role",
      paragraphs: [
        "The website is provided to help users browse listings and send enquiries to the relevant listing practitioner or responsible contact.",
        "Use of the website does not create an estate agency, brokerage, attorney-client, financial advisory, fiduciary, or similar professional relationship between a user and v-property.",
      ],
    },
    {
      title: "Listing information",
      paragraphs: [
        "Listing content is provided for general informational purposes. Availability, pricing, images, descriptions, and other listing details may change or be withdrawn without notice.",
        "Users should independently verify property details directly with the relevant listing practitioner or responsible contact before making decisions, commitments, or payments.",
      ],
    },
    {
      title: "User conduct",
      paragraphs: [
        "Users must not misuse the website, submit false or harmful information, interfere with its operation, or use automated means in a way that is abusive or unlawful.",
        "Users remain responsible for the accuracy of the information they choose to submit through the website.",
      ],
    },
    {
      title: "Excluded services",
      paragraphs: [
        "v-property does not negotiate on behalf of users, conclude transactions on behalf of users, provide legal advice, provide financial advice, or receive deposits, rent, trust money, or other transaction funds.",
      ],
    },
    {
      title: "Applicable framework",
      paragraphs: [
        "The website is operated from South Africa by Sikhwari Group (Pty) Ltd. These Terms should be read together with the website's Privacy Notice and Website Disclosures / Legal Information page.",
      ],
    },
  ],
};

export const legalContent: PublicPageContent = {
  title: "Website Disclosures / Legal Information",
  description:
    "Public legal and compliance information for the v-property website.",
  intro:
    "This page sets out the main public legal and compliance information for v-property. The website remains portal-only and is focused on listing discovery and enquiry forwarding within Limpopo/Vhembe.",
  sections: [
    {
      title: "Operator details",
      paragraphs: [
        "Operator: Sikhwari Group (Pty) Ltd.",
        "Registration number: 2026/166219/07.",
        "Information Officer: Fhatuwani Sikhwari.",
      ],
      bullets: [
        "Address: Unit 93 Amber Hill, 26 Lemonwood Street, Centurion, Gauteng, 0144, South Africa.",
        "Main public email: info@sikhwarigroup.com.",
        "Additional contacts: Fhatuwani.Sikhwari@sikhwarigroup.com and Tendani.Sikhwari@sikhwarigroup.com.",
        "Telephone: +27829974112.",
      ],
    },
    {
      title: "Service disclosure",
      paragraphs: [
        "v-property is a property listing and enquiry-forwarding platform focused on Limpopo/Vhembe.",
        "v-property operates as a portal / listing / enquiry-forwarding platform only. It is not the estate agent and does not negotiate or conclude property transactions on behalf of users.",
      ],
    },
    {
      title: "What v-property does not do",
      paragraphs: [
        "Nothing on this website should be understood as creating agency representation or a professional advisory relationship with v-property.",
      ],
      bullets: [
        "v-property does not represent buyers, sellers, landlords, or tenants in negotiations.",
        "v-property does not provide legal advice or financial advice.",
        "v-property does not receive deposits, rent, trust money, or other transaction funds.",
      ],
    },
    {
      title: "Area scope",
      paragraphs: [
        "The current public website and listing posture is limited to Limpopo/Vhembe. Coverage, routes, and public content are aligned to that scope during the controlled private beta.",
      ],
    },
  ],
};
