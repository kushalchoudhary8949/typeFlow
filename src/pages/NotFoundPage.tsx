import { Link } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
      <SeoHead
        title="Page Not Found (404) – HorseTyping"
        description="The page you requested could not be found on HorseTyping."
        canonicalPath="/404"
      />
      <p className="font-mono text-sm font-semibold text-[#e2b714]">404</p>
      <h1 className="mt-2 text-3xl font-bold text-[#d1d0c5]">Page Not Found</h1>
      <p className="mt-3 text-sm text-[#9ea0a6]">
        The route you entered does not exist or may have moved. Jump back into a typing test or explore our learning resources below.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="btn-yellow-pulse rounded-md bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
        >
          Go to Typing Test
        </Link>
        <Link
          to="/practice"
          className="rounded-md border border-[#3d4044] px-4 py-2 text-xs font-medium text-[#d1d0c5] hover:border-[#646669]"
        >
          Practice Exercises
        </Link>
        <Link
          to="/articles"
          className="rounded-md border border-[#3d4044] px-4 py-2 text-xs font-medium text-[#d1d0c5] hover:border-[#646669]"
        >
          Browse Articles
        </Link>
      </div>
    </div>
  );
}
