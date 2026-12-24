import { LogoMark } from '@/components/logo'
import { site } from '@/lib/site'

const footerLinks = [
  { href: site.github, label: 'GitHub' },
  { href: site.releases, label: 'Releases' },
  { href: site.issues, label: 'Issues' },
  { href: site.license, label: 'MIT License' },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
        <a href="#top" className="flex items-center gap-2.5 self-start text-sm font-bold tracking-tight">
          <LogoMark className="size-5" />
          <span>{site.name}</span>
          <span className="font-normal text-muted-foreground">— the open-source control deck.</span>
        </a>

        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          {footerLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-foreground"
            >
              {link.label}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ))}
        </nav>

        <p className="text-sm text-muted-foreground">© 2026 {site.name} contributors</p>
      </div>
    </footer>
  )
}
