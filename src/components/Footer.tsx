import { Link } from 'react-router-dom';
import { Keyboard, Cookie } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Footer() {
  const { openCookieModal } = useApp();

  return (
    <footer className="mt-16 border-t border-[#3d4044] bg-[#2c2e31] text-[#9ea0a6]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-base font-bold text-[#d1d0c5] hover:text-[#e2b714]"
            >
              <Keyboard className="h-4 w-4 text-[#e2b714]" aria-hidden="true" />
              <span>HorseTyping</span>
            </Link>
            <p className="mt-3 text-xs leading-relaxed text-[#9ea0a6]">
              Master Your Typing. Unlock Your Speed. A free typing practice platform for students, developers, and professionals.
            </p>
            <button
              type="button"
              onClick={openCookieModal}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#d1d0c5] underline decoration-[#646669] underline-offset-4 hover:text-[#e2b714] hover:decoration-[#e2b714]"
            >
              <Cookie className="h-3.5 w-3.5" aria-hidden="true" />
              Cookie Settings
            </button>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wide text-[#d1d0c5]">Platform</h2>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/test" className="hover:text-[#e2b714]">
                  Typing Test
                </Link>
              </li>
              <li>
                <Link to="/champions" className="hover:text-[#e2b714]">
                  Weekly Champions
                </Link>
              </li>
              <li>
                <Link to="/practice" className="hover:text-[#e2b714]">
                  Practice
                </Link>
              </li>
              <li>
                <Link to="/lessons" className="hover:text-[#e2b714]">
                  Lessons
                </Link>
              </li>
              <li>
                <Link to="/typing-tools" className="hover:text-[#e2b714]">
                  Typing Tools
                </Link>
              </li>
              <li>
                <Link to="/articles" className="hover:text-[#e2b714]">
                  Articles
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wide text-[#d1d0c5]">Company</h2>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/about" className="hover:text-[#e2b714]">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#e2b714]">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/support" className="hover:text-[#e2b714]">
                  Support
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-[#e2b714]">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-[#e2b714]">
                  Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wide text-[#d1d0c5]">Legal</h2>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/privacy-policy" className="hover:text-[#e2b714]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="hover:text-[#e2b714]">
                  Terms and Conditions
                </Link>
              </li>
              <li>
                <Link to="/cookie-policy" className="hover:text-[#e2b714]">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link to="/disclaimer" className="hover:text-[#e2b714]">
                  Disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[#3d4044] pt-6 text-xs text-[#646669] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 HorseTyping. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <a href="/sitemap.xml" className="hover:text-[#d1d0c5]">
              Sitemap
            </a>
            <a href="/robots.txt" className="hover:text-[#d1d0c5]">
              Robots
            </a>
            <a href="/ads.txt" className="hover:text-[#d1d0c5]">
              ads.txt
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
