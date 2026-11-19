import LegalPage from "../../../components/LegalPage";

const SUPPORT = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "the support address shown in the app";

export const metadata = { title: "Terms of Service · BizBooks" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="19 November 2026"
      intro="These terms are the agreement between you and Abielan Tech (“we”, “us”), who provide BizBooks, an online accounting and business-management service. By creating an account or using BizBooks you accept them. If you use BizBooks for a company, you confirm you may bind that company."
      sections={[
        { heading: "Your account", body: [
          "New accounts are approved by our administrator before they can be used. Give accurate details and keep your password and sign-in codes to yourself; you are responsible for what is done with your account and for the people you add as team members.",
          "You can sign in only from the devices and networks approved for your account. Tell us at once if you think someone else has access.",
        ] },
        { heading: "What BizBooks is, and is not", body: [
          "BizBooks helps you record sales, purchases, stock, payroll registers and accounts, and prepares reports and files such as GST return drafts and e-invoice or e-way bill files. It is a tool, not an accountant, auditor or tax adviser.",
          "You remain responsible for the accuracy of your records, for filing returns with the authorities, and for checking anything BizBooks prepares before you rely on it or submit it. Payroll figures, tax computations and compliance files are aids that follow the rules as we understand them and may need your professional's review.",
        ] },
        { heading: "Your data", body: [
          "Your business records are yours. You give us permission to store and process them only to run the service for you, as described in the Privacy Policy. You are responsible for having the right to enter other people's information (customers, vendors, employees) into BizBooks.",
          "You can export your records at any time and ask us to delete your account. Records the law requires us or you to keep may be kept for that period.",
        ] },
        { heading: "Acceptable use", body: [
          "Do not use BizBooks to break the law, to record transactions that did not happen, to attack or probe the service or other users, to reach data that is not yours, or to send unwanted messages through its email features. We may suspend an account that does.",
        ] },
        { heading: "Availability", body: [
          "We work to keep BizBooks available, but we do not promise it will be uninterrupted or error-free, and during this early period no uptime commitment applies. Scheduled jobs such as reminders and recurring entries run on our servers and may be delayed. Keep your own copies of anything you cannot do without.",
        ] },
        { heading: "Payments and plans", body: [
          "BizBooks is currently provided without a subscription charge. If we introduce paid plans we will tell you first and you will not be charged without agreeing.",
        ] },
        { heading: "Our rights", body: [
          "BizBooks, its design and its software belong to Abielan Tech and its licensors. You get a personal, non-transferable right to use it while your account is active. Do not copy, resell or reverse-engineer it.",
        ] },
        { heading: "Limits on our responsibility", body: [
          "To the extent the law allows, we are not liable for indirect or consequential loss, lost profit, penalties or interest from late or wrong filings, or loss caused by things outside our control. Our total liability for any claim is limited to the amount you paid us for the service in the 12 months before it, or ₹1,000 if you paid nothing. Nothing here limits liability that cannot be limited by law.",
        ] },
        { heading: "Ending the agreement", body: [
          "You may stop using BizBooks and ask us to close your account at any time. We may suspend or close an account that breaks these terms or puts the service or other users at risk, and will give notice where we reasonably can.",
        ] },
        { heading: "Changes", body: [
          "We may update these terms. If a change matters to you we will tell you in the app or by email before it applies; continuing to use BizBooks after that means you accept it.",
        ] },
        { heading: "Law and contact", body: [
          "These terms are governed by the laws of India, and the courts at our registered location have jurisdiction, subject to any consumer rights you have that cannot be excluded.",
          `Questions about these terms: ${SUPPORT}.`,
        ] },
      ]}
    />
  );
}
