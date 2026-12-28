import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ArrowDown, Menu, X } from "lucide-react";
import InstallApp from "./InstallApp";
import Brand from "../ui/Brand";
import PortfolioLink from "../ui/PortfolioLink";
import { links, linkTo } from "./navigationLinks";
import { examples } from "./WorkspacePreview";

export default function Navigation({ creator = false, active, choose }) {
  const [expanded, expand] = useState(false);
  const feature = useRef(null);
  const [menu, setMenu] = useState(false);
  const toggle = useRef(null);
  const header = useRef(null);
  useEffect(() => {
    if (!menu && !expanded) return;
    function closeOutside(e) {
      if (!header.current.contains(e.target)) setMenu(false);
      if (!feature.current?.contains(e.target)) expand(false);
    }
    function escape(e) {
      if (e.key === "Escape") {
        setMenu(false);
        if (expanded) {
          expand(false);
          feature.current.querySelector("button").focus();
        } else toggle.current.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu, expanded]);
  return (
    <header
      className="site-header"
      ref={header}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") expand(false);
      }}
    >
      <div className="site-bar">
        <a
          href={creator ? "/" : "#top"}
          aria-label="Cipher AI home"
          onClick={() => setMenu(false)}
        >
          <Brand />
        </a>
        <div className="actions">
          <InstallApp />
          <a
            className="site-action"
            href="/#login"
            onClick={() => setMenu(false)}
          >
            Log in <ArrowUpRight />
          </a>
          <button
            ref={toggle}
            className="icon mobile"
            aria-label="Menu"
            aria-controls="site-links"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        <nav
          id="site-links"
          aria-label="Main"
          className={menu ? "expanded" : ""}
        >
          <a
            href={creator ? "/" : "#top"}
            aria-current={!creator && !active ? "page" : undefined}
            onClick={() => setMenu(false)}
          >
            Home
          </a>
          {links.map(([id, title]) =>
            id === "features" ? (
              <div
                key={id}
                className="feature-link"
                ref={feature}
                onPointerEnter={(event) => {
                  if (
                    event.pointerType === "mouse" &&
                    matchMedia("(min-width: 850px)").matches
                  )
                    expand(true);
                }}
              >
                <a
                  aria-current={active === id ? "location" : undefined}
                  href="/#features"
                  onClick={() => {
                    expand(false);
                    setMenu(false);
                  }}
                >
                  {title}
                </a>
                <button
                  className="feature-toggle"
                  aria-expanded={expanded}
                  aria-controls="feature-examples"
                  aria-label="Browse examples"
                  onClick={() => expand(!expanded)}
                >
                  <ArrowDown />
                </button>
                <div
                  id="feature-examples"
                  className="feature-menu"
                  inert={!expanded}
                >
                  <div>Explore the workspace</div>
                  {examples.map(({ icon: Icon, title, tag }, index) => (
                    <button
                      key={tag}
                      onClick={() => {
                        if (creator) location.assign("/#example-" + encodeURIComponent(tag));
                        else choose({ index });
                        expand(false);
                        setMenu(false);
                      }}
                    >
                      <Icon />
                      {title}
                      <small>{tag}</small>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <a
                key={id}
                aria-current={active === id ? (creator ? "page" : "location") : undefined}
                href={linkTo(id)}
                onClick={() => setMenu(false)}
              >
                {title}
              </a>
            ),
          )}
          <PortfolioLink onClick={() => setMenu(false)} />
        </nav>
      </div>
    </header>
  );
}
