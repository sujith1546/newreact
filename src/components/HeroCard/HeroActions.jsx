import { useEffect, useRef, useState } from "react";
import {
  IconArrowRight, IconBriefcase, IconCheck, IconCopy, IconMail,
} from "@tabler/icons-react";
import { Atom } from "lucide-react";
import "./HeroActions.css";

const EMAIL = "sujithreddy1546@gmail.com";

export default function HeroActions({ projectsId = "projects", onAskAI }) {
  const [status, setStatus] = useState("");
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const exploreWork = () => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(projectsId)?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  };

  const askAI = () => {
    if (onAskAI) onAskAI();
    else window.dispatchEvent(new CustomEvent("ask-sujith-ai"));
  };

  const copyEmail = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(EMAIL);
      setStatus("Copied");
    } catch {
      setStatus("Failed");
    }
    timer.current = setTimeout(() => setStatus(""), 1800);
  };

  return (
    <div className="ha">
      <div className="ha-row">
        <button type="button" className="ha-btn ha-primary" onClick={exploreWork}>
          Explore work
          <span className="ha-arrow"><IconArrowRight size={15} aria-hidden="true" /></span>
        </button>
        <a className="ha-btn" href={`mailto:${EMAIL}`}>
          <IconBriefcase size={15} aria-hidden="true" />
          Hire me
        </a>
        <button type="button" className="ha-btn ha-ai" onClick={askAI}
          aria-label="Ask Sujith AI" title="Ask Sujith AI">
          <Atom size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="ha-email">
        <IconMail size={15} aria-hidden="true" />
        <span className="ha-address">{EMAIL}</span>
        <button type="button" className="ha-copy" onClick={copyEmail}>
          {status === "Copied"
            ? <IconCheck size={15} aria-hidden="true" />
            : <IconCopy size={15} aria-hidden="true" />}
          <span aria-live="polite">{status || "Copy"}</span>
        </button>
      </div>
    </div>
  );
}
