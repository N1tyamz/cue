import { cn } from '@/lib/utils'

type LogoMarkProps = {
  className?: string
  tone?: 'dark' | 'red'
}

const tiles = {
  dark: ['bg-foreground', 'bg-brand', 'bg-brand', 'bg-foreground'],
  red: ['bg-cream', 'bg-ink', 'bg-ink', 'bg-cream'],
}

export function LogoMark({ className, tone = 'dark' }: LogoMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn('grid aspect-square grid-cols-2 grid-rows-2 gap-[8%]', className)}
    >
      {tiles[tone].map((tile, index) => (
        <span key={index} className={cn('rounded-[28%]', tile)} />
      ))}
    </span>
  )
}
