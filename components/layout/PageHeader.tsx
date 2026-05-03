interface Props {
  title: string
  subtitle?: string
  actions?: React.ReactNode
}

export default function PageHeader({ title, subtitle, actions }: Props) {
  return (
    <header className="flex items-end justify-between px-6 pt-5 pb-[18px] border-b border-border bg-background sticky top-0 z-10">
      <div>
        <h1 className="text-[20px] font-semibold tracking-tight text-[#1A1815]">{title}</h1>
        {subtitle && <p className="text-[13px] text-[#807A6E] mt-0.5">{subtitle}</p>}
      </div>
      {actions && (
        <div className="flex items-center gap-2">{actions}</div>
      )}
    </header>
  )
}
