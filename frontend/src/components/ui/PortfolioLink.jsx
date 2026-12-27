import { ArrowUpRight } from "./Icons";

export default function PortfolioLink({ hero = false, onClick }) {
  return (
    <a
      className={hero ? "cr-portfolio" : undefined}
      href="https://cherishkumarsatpathy.me/"
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
    >
      {hero ? "View my portfolio" : "Portfolio"}
      {hero && <ArrowUpRight aria-hidden="true" />}
    </a>
  );
}
