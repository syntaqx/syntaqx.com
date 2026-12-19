import { getDocsByCategory } from "@/lib/docs";
import { DocsSidebar, MobileDocsSidebar } from "@/components/docs-sidebar";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  // Only what the sidebar shows crosses to the client, not each doc's text.
  const categories = getDocsByCategory().map((category) => ({
    name: category.name,
    band: category.band,
    docs: category.docs.map(({ slug, navTitle, part }) => ({ slug, navTitle, part })),
  }));

  return (
    <div className="lg:grid lg:grid-cols-[248px_1fr] lg:gap-10">
      <aside data-pagefind-ignore className="hidden lg:-my-12 lg:block">
        <div className="rail-scroll sticky top-(--header-h) h-[calc(100vh-var(--header-h))] overflow-y-auto border-x border-border">
          <DocsSidebar categories={categories} />
        </div>
      </aside>
      <div className="min-w-0">
        <MobileDocsSidebar categories={categories} />
        {children}
      </div>
    </div>
  );
}
