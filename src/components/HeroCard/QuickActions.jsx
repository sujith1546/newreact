import { useEffect, useRef, useState } from "react";
import { IconCheck, IconDownload, IconShare2 } from "@tabler/icons-react";
import "./QuickActions.css";

export default function QuickActions({ resumeUrl = "/Sujith_Thota_Resume.pdf" }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const share = async () => {
    const data = { title: "Sujith Thota", url: window.location.href };
    try {
      if (navigator.share) {
        await navigator.share(data);
      } else {
        await navigator.clipboard.writeText(data.url);
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1600);
      }
    } catch {
      // The visitor closed the share sheet, or copying was blocked.
    }
  };

  return (
    <div className="qa">
      <a className="qa-hit" href={resumeUrl} download="Sujith_Thota_Resume.pdf" aria-label="Download resume, PDF">
        <span className="qa-box qa-resume">
          <IconDownload size={14} aria-hidden="true" />
          Resume
        </span>
      </a>
      <button type="button" className="qa-hit" onClick={share} aria-label="Share profile">
        <span className="qa-box qa-share">
          {copied ? <IconCheck size={15} aria-hidden="true" /> : <IconShare2 size={15} aria-hidden="true" />}
        </span>
      </button>
      <span className="qa-sr" aria-live="polite">{copied ? "Link copied" : ""}</span>
    </div>
  );
}
