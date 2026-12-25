import { useState } from "react"
import { ArrowDownRight } from "lucide-react"

import { FOUNDER_FAQS } from "@/content/siteCore"

/** Contact line and FAQ that close the home and About pages. */
export function ClosingSection({ id }: { id: string }) {
  const [openIdx, setOpenIdx] = useState<number | null>(null)

  return (
    <section id={id} className="closing-section" aria-label="Contact and frequently asked questions">
      <div className="closing-inner">
        <p className="closing-kicker">Contact</p>
        <h2 className="closing-title">Let&apos;s make an impact together.</h2>
        <a className="closing-email" href="mailto:contact@pinakalptechnologies.com">
          contact@pinakalptechnologies.com
        </a>

        <div className="closing-faq">
          <p className="closing-kicker">FAQ</p>
          {FOUNDER_FAQS.map((item, idx) => {
            const open = openIdx === idx
            return (
              <div key={item.question} className={open ? "closing-faq-item is-open" : "closing-faq-item"}>
                <button
                  type="button"
                  className="closing-faq-trigger"
                  aria-expanded={open}
                  onClick={() => setOpenIdx(open ? null : idx)}
                >
                  <span>{item.question}</span>
                  <ArrowDownRight size={18} aria-hidden="true" />
                </button>
                <div className="closing-faq-body">
                  <p>{item.answer}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
