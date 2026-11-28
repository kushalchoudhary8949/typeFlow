import { Link } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <SeoHead
        title="About Us – HorseTyping"
        description="Learn why HorseTyping was built, our approach to typing education, and our commitment to free, distraction-free keyboard practice."
        canonicalPath="/about"
      />

      <Breadcrumbs items={[{ label: 'About Us' }]} />

      <h1 className="text-3xl font-bold text-[#d1d0c5]">About HorseTyping</h1>
      <p className="mt-4 text-base leading-relaxed text-[#9ea0a6]">
        HorseTyping is a free online typing practice and speed measurement platform built for students, software developers, writers, and professionals who want to build faster, more accurate keyboard fluency without cluttered interfaces or paywalls.
      </p>

      <div className="mt-8 space-y-8 text-[15px] leading-7 text-[#d1d0c5]/90">
        <section>
          <h2 className="text-xl font-bold text-[#d1d0c5]">Why HorseTyping Was Created</h2>
          <p className="mt-2.5">
            Many typing websites either bury the practice box beneath distracting popups and arcade gimmicks, or measure speed without teaching learners how to fix the underlying mistakes holding them back. HorseTyping was created to unite a clean, keyboard-first testing studio with practical lessons, targeted drills, and clear educational guides in one place.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-[#d1d0c5]">The Problem It Solves</h2>
          <p className="mt-2.5">
            Most people spend hours at a keyboard every day yet still lose speed and focus whenever they look down for numbers, punctuation, capital letters, or code syntax. Self-taught typing habits are hard to change without honest feedback on net WPM, raw speed, keystroke accuracy, and consistency over time.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-[#d1d0c5]">Who Benefits from HorseTyping</h2>
          <ul className="mt-2.5 list-disc space-y-2 pl-5">
            <li>
              <strong className="text-[#d1d0c5]">Beginners & Students:</strong> Build foundational home-row placement, reduce exam and note-taking fatigue, and track measurable weekly progress.
            </li>
            <li>
              <strong className="text-[#d1d0c5]">Software Developers:</strong> Practice realistic syntax across HTML, CSS, JavaScript, Python, Java, and SQL—including brackets, operators, and underscores.
            </li>
            <li>
              <strong className="text-[#d1d0c5]">Everyday Professionals:</strong> Eliminate repetitive Backspace corrections and keep written communication aligned with real-time thought.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-bold text-[#d1d0c5]">Our Approach to Typing Education</h2>
          <p className="mt-2.5">
            HorseTyping prioritizes accuracy and steady rhythm before raw burst speed. Every timer, calculator, and practice runner uses standard five-character word formulas and keystroke-level error tracking so you see genuine performance rather than inflated numbers.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-[#d1d0c5]">Free & Accessible Access</h2>
          <p className="mt-2.5">
            All typing tests, practice tracks, calculators, and articles on HorseTyping are free to use without mandatory registration. Optional accounts exist strictly for users who wish to save progress across sessions and manage personal daily goals.
          </p>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-3 border-t border-[#3d4044] pt-6">
        <Link
          to="/test"
          className="btn-yellow-pulse rounded-md bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
        >
          Start Typing Test
        </Link>
        <Link
          to="/contact"
          className="rounded-md border border-[#3d4044] px-4 py-2 text-xs font-medium text-[#d1d0c5] hover:border-[#646669]"
        >
          Contact Us
        </Link>
      </div>
    </div>
  );
}
