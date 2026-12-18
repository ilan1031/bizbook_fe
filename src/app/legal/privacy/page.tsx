import LegalPage from "../../../components/LegalPage";

const SUPPORT = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "the support address shown in the app";

export const metadata = { title: "Privacy Policy · BizBooks" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="18 December 2026"
      intro="This policy explains what personal data BizBooks (provided by Abielan Tech) collects, why, who sees it and how long it is kept. It follows India's Digital Personal Data Protection Act, 2023. For the business records you enter about your own customers, vendors and employees, you decide what to enter and we process it on your behalf."
      sections={[
        { heading: "What we collect", body: [
          "Account details: your name or company name, email address, mobile number, the password you choose (stored only as a one-way hash), and your acceptance of these terms.",
          "Business records you enter: organisation details (GSTIN, PAN, address), customers, vendors, employees and their contact and bank details, invoices, bills, payments, stock, journals and attached documents.",
          "Security records: the devices and network addresses you sign in from, sign-in times, and an audit trail of changes made in your organisation (who changed what, and when).",
        ] },
        { heading: "Why we use it", body: [
          "To provide BizBooks: signing you in, showing and calculating your books, sending the emails you ask for (invoices, statements, reminders, sign-in codes), keeping the service secure, and meeting legal obligations. We do not sell your data and do not use it for advertising.",
        ] },
        { heading: "Who can see it", body: [
          "You, and the team members you add, within the permissions you give them. Personal and bank details such as phone numbers, PAN, Aadhaar and account numbers are masked by our servers for anyone whose role does not allow them.",
          "Our platform administrator can open an organisation's records for support and safety; each such access is logged.",
          "Service providers that run BizBooks for us: our database host (MongoDB Atlas), file storage (ImageKit), email delivery (Brevo or Resend) and application hosting (Render). They process data only to provide those services.",
          "Authorities, where the law requires it.",
        ] },
        { heading: "Connecting AI assistants", body: [
          "You can let an AI assistant, such as Claude, ChatGPT or Gemini, work with your BizBooks account. This is off unless it has been enabled for your account and you choose to connect an app.",
          "When you connect an app you pick one organisation and whether it may only read or may also create draft documents. To answer your requests, the app receives the information it looks up, for example your business details, customers, vendors, items and documents. That information is then handled by the company that runs the assistant, under its own terms and privacy policy.",
          "We keep the name of the app, when you connected it, when it was last used, and a record of the documents it created. You can disconnect an app at any time in Settings > Connected Apps.",
        ] },
        { heading: "How it is protected", body: [
          "Connections are encrypted. Passwords are hashed. Every sign-in needs an emailed one-time code and an approved device. Access is checked on our servers for every request, files are served only through short-lived private links, and repeated wrong passwords lock the sign-in. No system is perfectly secure; if a breach affects your personal data we will tell you and the authorities as the law requires.",
        ] },
        { heading: "How long we keep it", body: [
          "While your account is active, and afterwards for as long as needed to meet legal, tax and accounting record-keeping duties or to settle disputes. When you ask us to delete your account we delete or anonymise what the law does not require us to keep.",
        ] },
        { heading: "Your rights", body: [
          "You can ask to see the personal data we hold about you, to correct it, to have it erased, to withdraw consent, and to nominate someone to act for you if you cannot. You can also use the export features in BizBooks at any time. To make a request, or to complain, write to our grievance contact below; we aim to reply within 7 days and to resolve within 30 days. If you are not satisfied you may approach the Data Protection Board of India.",
        ] },
        { heading: "Browser storage", body: [
          "BizBooks keeps your sign-in session and some screen preferences in your browser's local storage. It does not use advertising or tracking cookies.",
        ] },
        { heading: "Children", body: [
          "BizBooks is for businesses and is not meant for anyone under 18.",
        ] },
        { heading: "Changes", body: [
          "If we change this policy in a way that matters we will tell you in the app or by email.",
        ] },
        { heading: "Contact", body: [
          `Grievance and privacy requests: ${SUPPORT}. Provider: Abielan Tech, www.abielan.in.`,
        ] },
      ]}
    />
  );
}
