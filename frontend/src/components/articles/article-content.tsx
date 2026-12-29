"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";

type Heading = { id: string; text: string; level: number };

export function ArticleContent({ content, label }: { content: string; label: string }) {
  const body = useRef<HTMLDivElement>(null);
  const contentsId = useId();
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const elements = body.current?.querySelectorAll<HTMLHeadingElement>("h2, h3, h4") ?? [];
    const entries: Heading[] = [];
    elements.forEach((element, index) => {
      const text = element.textContent?.trim();
      if (!text) return;
      const id = `article-section-${index + 1}`;
      element.id = id;
      element.style.scrollMarginTop = "6rem";
      entries.push({ id, text, level: Number(element.tagName.slice(1)) });
    });
    const frame = requestAnimationFrame(() => setHeadings(entries));
    return () => cancelAnimationFrame(frame);
  }, [content]);

  const baseLevel = Math.min(...headings.map(heading => heading.level));
  return <>
    {headings.length > 0 && <nav aria-label={label} className="mt-8 w-full max-w-2xl rounded-xl border border-[#b3dce5] bg-[#f2fafb] p-3">
      <button type="button" aria-expanded={open} aria-controls={contentsId} onClick={() => setOpen(value => !value)} className="flex min-h-8 w-full items-center justify-between gap-4 text-left text-sm font-bold text-[#123c50] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087ea4]">
        {label}<FontAwesomeIcon icon={faChevronDown} aria-hidden="true" className={`h-3 w-3 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
      </button>
      <div id={contentsId} inert={!open} aria-hidden={!open} className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="min-h-0 overflow-hidden"><ol className="mt-1 space-y-0.5">{headings.map(heading => <li key={heading.id} style={{ paddingInlineStart: `${Math.max(0, heading.level - baseLevel) * 1}rem` }}><a className="break-words text-sm leading-5 text-[#087ea4] underline-offset-4 hover:underline focus-visible:underline" href={`#${heading.id}`}>{heading.text}</a></li>)}</ol></div>
      </div>
    </nav>}
    <div ref={body} className="rich-description mt-8 leading-7" dangerouslySetInnerHTML={{ __html: content }} />
  </>;
}
