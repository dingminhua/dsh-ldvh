import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import CommitBreakingBadge from '@/components/CommitBreakingBadge';
import CommitPushStatusBadge from '@/components/CommitPushStatusBadge';
import ObjectUpdatedMeta from '@/components/ObjectUpdatedMeta';
import { ObjectTypeIcon } from '@/components/SemanticIcon';
import { fetchChangelog, type ChangelogEntry } from '@/utils/api';
import { getCommitTypeLabel } from '@/utils/commitLabels';
import { useI18n } from '@/i18n/context';
import { CATEGORY_COLORS } from '@/utils/categoryColors';
import { LDVH_ERROR_TEXT_CLASS } from '@/utils/semanticColors';

const CHANGELOG_COUNT_OPTIONS = [50, 100, 200] as const;
type ChangelogCount = typeof CHANGELOG_COUNT_OPTIONS[number];

function getCommitFilterOptions(entries: ChangelogEntry[], field: 'category' | 'scope'): string[] {
  return [...new Set(entries.map((entry) => entry[field]).filter((value): value is string => Boolean(value)))]
    .sort((a, b) => a.localeCompare(b));
}

function CommitFilterGroup({
  allLabel,
  options,
  activeValue,
  onChange,
  getLabel,
  getOptionColor,
  getOptionCount,
  allCount,
}: {
  allLabel: string;
  options: string[];
  activeValue: string | null;
  onChange: (value: string | null) => void;
  getLabel: (value: string) => string;
  getOptionColor?: (value: string) => string | undefined;
  getOptionCount?: (value: string) => number;
  allCount?: number;
}) {
  return (
    <div className="ldvh-tab-list min-w-0">
      <button
        type="button"
        aria-pressed={activeValue === null}
        onClick={() => onChange(null)}
        className={`ldvh-tab-button ${activeValue === null ? 'ldvh-tab-button-active' : 'ldvh-tab-button-idle'}${activeValue === null ? ' font-semibold' : ''}`}
      >
        {allLabel}
        {typeof allCount === 'number' && <span className="ldvh-tab-count">{allCount}</span>}
      </button>
      {options.map((option) => {
        const color = getOptionColor?.(option);
        const active = activeValue === option;
        const tintedStyle = color
          ? {
              backgroundColor: active ? `color-mix(in oklab, ${color} 32%, transparent)` : 'transparent',
              borderColor: active ? color : `color-mix(in oklab, ${color} 22%, transparent)`,
              color: active ? color : 'rgb(var(--ldvh-text-secondary))',
            }
          : undefined;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option)}
            style={tintedStyle}
            className={`ldvh-tab-button ${active ? 'ldvh-tab-button-active' : 'ldvh-tab-button-idle'}${active ? ' font-semibold' : ''}`}
          >
            {getLabel(option)}
            {getOptionCount && <span className="ldvh-tab-count">{getOptionCount(option)}</span>}
          </button>
        );
      })}
    </div>
  );
}

function CommitCountGroup({
  activeValue,
  onChange,
  labelForCount,
}: {
  activeValue: ChangelogCount;
  onChange: (value: ChangelogCount) => void;
  labelForCount: (value: ChangelogCount) => string;
}) {
  return (
    <div className="ldvh-tab-list min-w-0">
      {CHANGELOG_COUNT_OPTIONS.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={activeValue === option}
          onClick={() => onChange(option)}
          className={`ldvh-tab-button ${activeValue === option ? 'ldvh-tab-button-active' : 'ldvh-tab-button-idle'}${activeValue === option ? ' font-semibold' : ''}`}
        >
          {labelForCount(option)}
        </button>
      ))}
    </div>
  );
}

export default function Changelog() {
  const { locale, t } = useI18n();
  const navigate = useNavigate();
  const [entries, setEntries] = useState<ChangelogEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeType, setActiveType] = useState<string | null>(null);
  const [logCount, setLogCount] = useState<ChangelogCount>(50);

  const typeOptions = useMemo(
    () => getCommitFilterOptions(entries, 'category')
      .sort((a, b) => getCommitTypeLabel(a, locale).localeCompare(getCommitTypeLabel(b, locale))),
    [entries, locale],
  );
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of entries) {
      counts.set(entry.category, (counts.get(entry.category) ?? 0) + 1);
    }
    return counts;
  }, [entries]);
  const filteredEntries = useMemo(() => entries.filter((entry) => {
    if (activeType && entry.category !== activeType) return false;
    return true;
  }), [activeType, entries]);

  useEffect(() => {
    let cancelled = false;
    setEntries([]);
    setError(null);

    fetchChangelog(logCount, locale)
      .then((result) => {
        if (!cancelled) setEntries(result);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, [locale, logCount]);

  const openCommitPage = (entry: ChangelogEntry) => {
    navigate(`/changelog/${entry.hash}`);
  };

  const handleKeyboardOpen = (event: KeyboardEvent<HTMLDivElement>, open: () => void) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    open();
  };

  if (error) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <AlertCircle size={32} className={`mx-auto mb-2 ${LDVH_ERROR_TEXT_CLASS}`} />
          <p className="ldvh-body-muted">{t('changelog.loadFailed')}</p>
          <p className={`ldvh-meta ${LDVH_ERROR_TEXT_CLASS}`}>{error}</p>
        </div>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="ldvh-spinner" />
      </div>
    );
  }

  return (
    <div className="ldvh-page-frame">
      <div className="ldvh-page-topbar mb-4 flex flex-col gap-2">
        <CommitCountGroup
          activeValue={logCount}
          onChange={(value) => {
            setLogCount(value);
          }}
          labelForCount={(value) => t('changelog.recentCount', { count: String(value) })}
        />
        <CommitFilterGroup
          allLabel={t('changelog.allTypes')}
          options={typeOptions}
          activeValue={activeType}
          onChange={(value) => {
            setActiveType(value);
          }}
          getLabel={(value) => getCommitTypeLabel(value, locale)}
          getOptionColor={(value) => CATEGORY_COLORS[value] || CATEGORY_COLORS.other}
          getOptionCount={(value) => categoryCounts.get(value) ?? 0}
          allCount={entries.length}
        />
        { }
      </div>

      <div className="ldvh-section-grid">
        {filteredEntries.length === 0 ? (
          <div className="rounded-lg border border-dashed border-ldvh-border bg-ldvh-panel px-4 py-8 text-center">
            <p className="ldvh-body-muted">{t('changelog.noMatches')}</p>
          </div>
        ) : filteredEntries.map((entry) => {
          const typeColor = CATEGORY_COLORS[entry.category] || CATEGORY_COLORS.other;
          return (
            <div
              key={entry.hash}
              role="button"
              tabIndex={0}
              className="group/card flex w-full min-w-0 flex-col gap-2 rounded-lg border border-ldvh-border bg-ldvh-panel p-3 text-left transition-colors hover:border-ldvh-accent/40 hover:bg-ldvh-panel/95"
              onClick={() => openCommitPage(entry)}
              onKeyDown={(event) => handleKeyboardOpen(event, () => openCommitPage(entry))}
            >
              <div className="flex min-w-0 items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span
                    className="ldvh-chip-sm border-ldvh-border bg-ldvh-bg text-ldvh-text-secondary"
                  >
                    {t('changelog.commit')}
                  </span>
                  <span
                    className="ldvh-chip-sm"
                    style={{ backgroundColor: `${typeColor}18`, borderColor: `${typeColor}55`, color: typeColor }}
                  >
                    {getCommitTypeLabel(entry.category, locale)}
                  </span>
                  {entry.isBreaking && (
                    <CommitBreakingBadge />
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <CommitPushStatusBadge status={entry.pushStatus} />
                </div>
              </div>
              <div className="ldvh-object-title-tray -mx-1 flex min-w-0 items-center gap-1.5 px-2.5 py-2 text-left transition-colors group-hover/card:bg-ldvh-bg/55">
                <ObjectTypeIcon type="changelog" size={14} className="flex-shrink-0 text-ldvh-text-secondary" />
                <div className="min-w-0 flex-1">
                  <h2 className="ldvh-card-title whitespace-normal break-words">
                    {entry.description || entry.message}
                  </h2>
                </div>
              </div>
              <div className="flex min-w-0 items-center justify-end pt-0.5 text-right">
                <ObjectUpdatedMeta source={{}} updatedAt={entry.date} signature={entry.signature} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
