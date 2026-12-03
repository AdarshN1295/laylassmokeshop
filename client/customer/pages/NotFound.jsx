import StoreHeader from "../src/components/StoreHeader.jsx";
import { Link } from "react-router-dom";

function Icon({ name, className = "h-6 w-6" }) {
  const paths = {
    search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    user: "M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    bag: "M4 6h16v16H4zM8 8V5a4 4 0 0 1 8 0v3",
    home: "M2 11 12 2l10 9M5 9v13h5v-8h4v8h5V9",
    menu: "M3 6h18M3 12h18M3 18h18",
    close: "M6 6l12 12M6 18 18 6",
  };
  return (
    <svg
      className={`${className} shrink-0`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col overflow-hidden bg-[#050914] text-[#f6f6fc] [font-family:Barlow,Arial,sans-serif] [&_*]:box-border [&_a]:no-underline [&_button]:[font-family:inherit] [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-[#00e7e8]">
      <StoreHeader />
      <section className="relative isolate flex min-h-[calc(100svh-95px)] flex-1 items-center bg-[radial-gradient(ellipse_at_70%_12%,#002a4840,transparent_50%),radial-gradient(ellipse_at_100%_85%,#57105e35,transparent_45%),linear-gradient(115deg,#0b0b1c,#030e1a_65%,#0b0717)]">
        <img
          src="/not-found-art.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-[-8%] h-[90%] w-[78%] object-contain object-right-bottom opacity-30 sm:right-[-3%] sm:w-[66%] sm:opacity-65 lg:right-0 lg:h-full lg:w-[66%] lg:opacity-100"
        />
        <div className="relative mx-auto w-[88%] max-w-[1280px] py-16 sm:py-20 lg:py-24">
          <div className="flex w-full max-w-[590px] flex-col items-center text-center lg:w-[49%] lg:translate-y-[-15px]">
            <span
              className="nf-error-number block text-[clamp(140px,22vw,245px)] font-bold leading-[.95] tracking-[-8px] sm:tracking-[-12px]"
              aria-hidden="true"
            >
              404
            </span>
            <h1 className="m-0 mt-5 text-[34px] font-semibold leading-tight tracking-[-.5px] sm:text-[48px] lg:text-[52px]">
              <span className="sr-only">404: </span>Page Not Found
            </h1>
            <p className="m-0 mt-5 max-w-[510px] text-[17px] leading-relaxed text-[#c7c7d8] sm:text-[21px] lg:text-[23px]">
              The page you’re looking for doesn’t exist or may have been moved.
            </p>
            <Link
              to="/"
              className="mt-9 inline-flex items-center justify-center gap-3 rounded-lg bg-[#00e4e7] px-9 py-3.5 text-[16px] font-semibold text-[#00212c] shadow-[0_0_22px_#00e7e855] hover:bg-[#5ef3eb] sm:mt-10 sm:px-10 sm:py-4 sm:text-[18px]"
            >
              <Icon name="home" className="h-[22px] w-[22px]" />
              Back to Home
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
