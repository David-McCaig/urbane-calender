import { Plus } from "lucide-react";
import { faqs } from "@/components/landing-page/content";
import {
  pageWidth,
  sectionLabel,
  heading,
} from "@/components/landing-page/styles";

export function FaqSection() {
  return (
    <section id="faq" className={`${pageWidth} pb-24 md:pb-36`}>
      <div className="mb-12 text-center">
        <span className={sectionLabel}>A few things to know</span>
        <h2 className={`${heading} mt-5`}>
          Good questions.
          <br />
          Straightforward answers.
        </h2>
      </div>
      <div className="mx-auto max-w-3xl">
        {faqs.map((faq) => (
          <details key={faq.q} className="group border-b py-1">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 text-base font-medium [&::-webkit-details-marker]:hidden">
              {faq.q}
              <Plus
                size={18}
                className="shrink-0 transition-transform group-open:rotate-45"
                aria-hidden="true"
              />
            </summary>
            <p className="max-w-2xl pb-6 text-sm leading-relaxed text-muted-foreground">
              {faq.a}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
