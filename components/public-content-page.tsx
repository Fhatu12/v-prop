import { uiSectionCardClass } from "@/components/ui";
import type { PublicContentSection } from "@/lib/public-content";

type PublicContentPageProps = {
  title: string;
  intro: string;
  sections: PublicContentSection[];
};

export function PublicContentPage({
  title,
  intro,
  sections,
}: PublicContentPageProps) {
  return (
    <main className="space-y-4">
      <section className={uiSectionCardClass}>
        <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[color:var(--foreground)]">
          {intro}
        </p>
      </section>

      {sections.map((section) => (
        <section key={section.title} className={uiSectionCardClass}>
          <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
            {section.title}
          </h2>
          <div className="mt-3 space-y-3">
            {section.paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="text-sm leading-relaxed text-[color:var(--foreground)]"
              >
                {paragraph}
              </p>
            ))}

            {section.bullets && section.bullets.length > 0 ? (
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[color:var(--foreground)]">
                {section.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      ))}
    </main>
  );
}
