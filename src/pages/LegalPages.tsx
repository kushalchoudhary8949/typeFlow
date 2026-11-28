import { Link } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { useApp } from '../context/AppContext';

export function PrivacyPolicyPage() {
  const { contactEmail, openCookieModal } = useApp();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <SeoHead
        title="Privacy Policy – HorseTyping"
        description="HorseTyping Privacy Policy explaining information collected, local storage, optional account data, Google AdSense advertising cookies, and user rights."
        canonicalPath="/privacy-policy"
      />
      <Breadcrumbs items={[{ label: 'Privacy Policy' }]} />

      <h1 className="text-3xl font-bold text-[#d1d0c5]">Privacy Policy</h1>
      <p className="mt-2 text-xs text-[#9ea0a6]">Last updated: November 2026</p>

      <div className="mt-6 space-y-7 text-sm leading-7 text-[#d1d0c5]/90">
        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">1. Overview</h2>
          <p className="mt-2">
            HorseTyping respects your privacy and aims to be transparent about what data is stored in your browser, what data is transmitted when you use optional features, and how advertising partners such as Google AdSense operate once enabled.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">2. Information We Collect</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              <strong className="text-[#d1d0c5]">Guest Preferences & Local History:</strong> When you use HorseTyping without an account, your shortcut preferences, cookie consent status, and recent typing test scores are stored locally in your browser&apos;s <code className="font-mono text-[#d1d0c5]">localStorage</code>.
            </li>
            <li>
              <strong className="text-[#d1d0c5]">Optional Account Data (Firebase):</strong> If you choose to sign in using Google via Firebase Authentication, HorseTyping stores your Firebase user ID, display name, email address, personal WPM/time goals, and typing test results you complete while signed in inside Google Cloud Firestore.
            </li>
            <li>
              <strong className="text-[#d1d0c5]">Contact Form Submissions:</strong> When you submit the Contact Us form, we collect your name, email address, subject, message, and submission timestamp so we can respond to your inquiry.
            </li>
            <li>
              <strong className="text-[#d1d0c5]">Server Logs:</strong> Standard web server request metadata (such as requested path and response status) may be processed temporarily for security and reliability.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">3. How Information Is Used</h2>
          <p className="mt-2">
            Collected information is used strictly to operate typing tests, display personal statistics and weekly progress charts for signed-in users, honor your cookie consent settings, respond to support or contact inquiries, and prevent abuse.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">4. Cookies, Local Storage & Consent</h2>
          <p className="mt-2">
            Essential browser storage keeps your typing preferences and consent decisions functional. Non-essential analytics and advertising scripts remain paused unless you opt in via our cookie banner or{' '}
            <button
              type="button"
              onClick={openCookieModal}
              className="text-[#e2b714] underline"
            >
              Cookie Settings
            </button>
            .
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">5. Google AdSense & Third-Party Advertising</h2>
          <p className="mt-2">
            When Google AdSense is configured and advertising cookies are permitted, third-party vendors, including Google, use cookies or similar technologies to serve ads based on a user&apos;s prior visits to this website or other websites.
          </p>
          <p className="mt-2">
            Google&apos;s use of advertising cookies enables it and its partners to serve ads to users based on their visit to HorseTyping and/or other sites on the Internet. Users may opt out of personalized advertising by visiting Google&apos;s{' '}
            <a
              href="https://adssettings.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#e2b714] underline"
            >
              Ads Settings
            </a>{' '}
            or by rejecting advertising cookies in HorseTyping&apos;s Cookie Settings dialog. Additional information on how Google uses information from sites that use its services is available at{' '}
            <a
              href="https://policies.google.com/technologies/partner-sites"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#e2b714] underline"
            >
              Google Privacy & Terms
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">6. Data Sharing, Retention & Account Deletion</h2>
          <p className="mt-2">
            HorseTyping does not sell your personal account details or typing history. Account records and saved typing results remain stored until you delete your account. You can permanently delete your account and all associated test history directly from your{' '}
            <Link to="/dashboard" className="text-[#e2b714] underline">
              Dashboard
            </Link>{' '}
            at any time.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">7. Your Rights & Contact Information</h2>
          <p className="mt-2">
            Depending on your jurisdiction, you may request access, correction, or deletion of personal data we hold. Contact us via our{' '}
            <Link to="/contact" className="text-[#e2b714] underline">
              Contact page
            </Link>{' '}
            or email{' '}
            <a href={`mailto:${contactEmail}`} className="text-[#e2b714] underline">
              {contactEmail}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}

export function TermsPage() {
  const { contactEmail } = useApp();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <SeoHead
        title="Terms and Conditions – HorseTyping"
        description="Terms and Conditions governing acceptable use, intellectual property, optional accounts, and service availability on HorseTyping."
        canonicalPath="/terms-and-conditions"
      />
      <Breadcrumbs items={[{ label: 'Terms and Conditions' }]} />

      <h1 className="text-3xl font-bold text-[#d1d0c5]">Terms and Conditions</h1>
      <p className="mt-2 text-xs text-[#9ea0a6]">Last updated: November 2026</p>

      <div className="mt-6 space-y-6 text-sm leading-7 text-[#d1d0c5]/90">
        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">1. Acceptance of Terms</h2>
          <p className="mt-2">
            By accessing or using HorseTyping, you agree to comply with these Terms and Conditions. If you do not agree with any part of these terms, please discontinue use of the website.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">2. Website Usage & Acceptable Use</h2>
          <p className="mt-2">
            HorseTyping is provided for personal, educational, and professional typing practice. You agree not to automate test submissions, generate artificial traffic or ad impressions, scrape content excessively, attempt unauthorized access to backend APIs, or disrupt the platform for other users.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">3. Intellectual Property</h2>
          <p className="mt-2">
            All original articles, practice exercises, interface design, and software code on HorseTyping belong to HorseTyping or its respective contributors and may not be republished commercially as a competing service without written permission.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">4. User & Account Responsibilities</h2>
          <p className="mt-2">
            If you create an optional account, you are responsible for maintaining the confidentiality of your password and ensuring information submitted through forms is accurate and lawful.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">5. Service Availability & Limitation of Liability</h2>
          <p className="mt-2">
            HorseTyping is offered on an "as-is" and "as-available" basis without warranties of uninterrupted uptime. To the fullest extent permitted by law, HorseTyping is not liable for indirect or incidental damages arising from use of the site or temporary data loss.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">6. Changes & Contact</h2>
          <p className="mt-2">
            We may update these terms as the platform evolves. Questions regarding these terms may be sent to{' '}
            <a href={`mailto:${contactEmail}`} className="text-[#e2b714] underline">
              {contactEmail}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}

export function CookiePolicyPage() {
  const { openCookieModal, cookiePrefs } = useApp();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <SeoHead
        title="Cookie Policy – HorseTyping"
        description="Understand how HorseTyping uses browser storage and optional cookies for analytics and Google AdSense, and manage your consent preferences."
        canonicalPath="/cookie-policy"
      />
      <Breadcrumbs items={[{ label: 'Cookie Policy' }]} />

      <h1 className="text-3xl font-bold text-[#d1d0c5]">Cookie Policy</h1>
      <p className="mt-2 text-xs text-[#9ea0a6]">Last updated: November 2026</p>

      <div className="mt-6 space-y-6 text-sm leading-7 text-[#d1d0c5]/90">
        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">1. How HorseTyping Uses Cookies & Local Storage</h2>
          <p className="mt-2">
            HorseTyping distinguishes strictly essential browser storage from optional analytics and advertising cookies. Non-essential scripts are never initialized until you explicitly grant consent.
          </p>
        </section>

        <section className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-5">
          <h2 className="text-base font-semibold text-[#d1d0c5]">Your Current Cookie Settings</h2>
          <ul className="mt-3 space-y-1.5 text-xs text-[#9ea0a6]">
            <li>Essential Storage: <strong className="text-[#7ec699]">Active</strong></li>
            <li>
              Analytics Cookies:{' '}
              <strong className={cookiePrefs.analytics ? 'text-[#7ec699]' : 'text-[#d1d0c5]'}>
                {cookiePrefs.analytics ? 'Enabled' : 'Disabled'}
              </strong>
            </li>
            <li>
              Advertising Cookies (Google AdSense):{' '}
              <strong className={cookiePrefs.advertising ? 'text-[#7ec699]' : 'text-[#d1d0c5]'}>
                {cookiePrefs.advertising ? 'Enabled' : 'Disabled'}
              </strong>
            </li>
          </ul>
          <button
            type="button"
            onClick={openCookieModal}
            className="btn-yellow-pulse mt-4 rounded-md bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
          >
            Update Cookie Preferences
          </button>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">2. Cookie Categories</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              <strong className="text-[#d1d0c5]">Essential Storage:</strong> Saves keyboard shortcut settings, guest typing history in <code className="font-mono text-[#d1d0c5]">localStorage</code>, and your consent choice.
            </li>
            <li>
              <strong className="text-[#d1d0c5]">Analytics Cookies:</strong> Optional measurement of aggregate page engagement.
            </li>
            <li>
              <strong className="text-[#d1d0c5]">Advertising Cookies:</strong> Used by Google AdSense (when enabled by publisher configuration and user consent) to deliver and measure advertisements.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}

export function DisclaimerPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <SeoHead
        title="Disclaimer – HorseTyping"
        description="Educational and ergonomic disclaimer for HorseTyping typing tests, calculators, and articles."
        canonicalPath="/disclaimer"
      />
      <Breadcrumbs items={[{ label: 'Disclaimer' }]} />

      <h1 className="text-3xl font-bold text-[#d1d0c5]">Disclaimer</h1>
      <div className="mt-6 space-y-6 text-sm leading-7 text-[#d1d0c5]/90">
        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">Educational Purpose</h2>
          <p className="mt-2">
            All typing guides, practice routines, calculators, and speed benchmarks published on HorseTyping are provided for general educational and informational purposes. Individual improvement rates depend on prior experience, consistency, and keyboard hardware.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">Ergonomic & Health Notice</h2>
          <p className="mt-2">
            Posture and hand-placement guidance on HorseTyping does not constitute medical advice. If you experience persistent wrist, hand, or forearm discomfort while typing, pause practice and consult a qualified healthcare or occupational ergonomics professional.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#d1d0c5]">External Links & Advertising</h2>
          <p className="mt-2">
            HorseTyping may display third-party advertisements through Google AdSense once active. Advertisements are clearly separated from interactive controls and do not constitute endorsements by HorseTyping.
          </p>
        </section>
      </div>
    </div>
  );
}
