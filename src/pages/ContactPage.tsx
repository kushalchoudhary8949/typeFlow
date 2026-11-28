import React, { useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { useApp } from '../context/AppContext';

export function ContactPage() {
  const { contactEmail } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedInfo, setSubmittedInfo] = useState<{ id: string; message: string } | null>(
    null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmittedInfo(null);

    if (name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (subject.trim().length < 3) {
      setError('Please enter a subject (at least 3 characters).');
      return;
    }
    if (message.trim().length < 10) {
      setError('Message must be at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'Could not submit your message. Please try again.');
      }
      setSubmittedInfo({
        id: data.id,
        message: data.message || 'Your message has been sent.',
      });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Network error while submitting form. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <SeoHead
        title="Contact Us – HorseTyping"
        description="Contact the HorseTyping team with feedback, bug reports, educational suggestions, or privacy inquiries."
        canonicalPath="/contact"
      />

      <Breadcrumbs items={[{ label: 'Contact Us' }]} />

      <h1 className="text-3xl font-bold text-[#d1d0c5]">Contact Us</h1>
      <p className="mt-2 text-sm text-[#9ea0a6]">
        Have feedback on a typing exercise, a bug report, or a privacy request? Send a message using the form below or email{' '}
        <a href={`mailto:${contactEmail}`} className="text-[#e2b714] underline">
          {contactEmail}
        </a>
        .
      </p>

      <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="md:col-span-8 rounded-xl border border-[#3d4044] bg-[#2c2e31] p-6">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-medium text-[#d1d0c5]">
                Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 text-sm text-[#d1d0c5] placeholder:text-[#646669] focus:border-[#e2b714] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="block text-xs font-medium text-[#d1d0c5]">
                Email
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 text-sm text-[#d1d0c5] placeholder:text-[#646669] focus:border-[#e2b714] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="contact-subject" className="block text-xs font-medium text-[#d1d0c5]">
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Feedback, bug report, or inquiry"
                className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 text-sm text-[#d1d0c5] placeholder:text-[#646669] focus:border-[#e2b714] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-medium text-[#d1d0c5]">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share details about your question or feedback..."
                className="mt-1.5 w-full rounded-md border border-[#3d4044] bg-[#26282b] px-3 py-2 text-sm text-[#d1d0c5] placeholder:text-[#646669] focus:border-[#e2b714] focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-md border border-[#ca4754]/50 bg-[#ca4754]/10 px-3.5 py-2.5 text-xs text-[#f28b95]"
              >
                {error}
              </div>
            )}

            {submittedInfo && (
              <div
                role="status"
                data-testid="contact-success"
                className="flex items-start gap-2 rounded-md border border-[#7ec699]/50 bg-[#7ec699]/10 px-3.5 py-3 text-xs text-[#7ec699]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">{submittedInfo.message}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#d1d0c5]">
                    Reference ID: {submittedInfo.id}
                  </p>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-yellow-pulse rounded-md bg-[#e2b714] px-5 py-2.5 text-sm font-semibold text-[#1e2022] hover:bg-[#f0c729] disabled:opacity-60"
            >
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>

        <aside className="md:col-span-4 space-y-4">
          <div className="rounded-xl border border-[#3d4044] bg-[#2c2e31] p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#d1d0c5]">
              <Mail className="h-4 w-4 text-[#e2b714]" aria-hidden="true" />
              <span>Direct Contact</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#9ea0a6]">
              Email:{' '}
              <a href={`mailto:${contactEmail}`} className="text-[#e2b714] underline break-all">
                {contactEmail}
              </a>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#9ea0a6]">
              For privacy or account deletion questions, you can also delete your account immediately from your Dashboard while signed in.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
