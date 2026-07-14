interface SectionProps {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function Section({ title, subtitle, icon: Icon, badge, action, children, className = "" }: SectionProps) {
  return (
    <section className={className}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-2.5 min-w-0">
          {Icon && <Icon className="mt-0.5 size-5 shrink-0 text-primary" />}
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-foreground">
              {title}
              {badge != null && (
                <span className="text-[13px] font-semibold text-muted-foreground tabular-nums">
                  ({badge})
                </span>
              )}
            </h2>
            {subtitle && (
              <p className="text-[13px] text-muted-foreground mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action && <div className="shrink-0 self-start">{action}</div>}
      </div>
      {children}
    </section>
  );
}
