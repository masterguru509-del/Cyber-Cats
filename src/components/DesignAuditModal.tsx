import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Crown,
  Film,
  FileText,
  Layers,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import franchiseMarkdownRaw from '../../docs/CYBER_CATS_FRANCHISE_BIBLE.md?raw';
import heroesMarkdownRaw from '../../docs/CYBER_CATS_12_HEROES_EVOLUTION.md?raw';
import sagaMarkdownRaw from '../../docs/CYBER_CATS_SAGA_AND_RING_MODES.md?raw';
import ringRulesMarkdownRaw from '../../docs/CYBER_CATS_RING_VISUALS_AND_RULES.md?raw';
import auditMarkdownRaw from '../../docs/CYBER_CATS_GAME_DESIGN_AUDIT.md?raw';
import evolutionMarkdownRaw from '../../docs/CYBER_CATS_EVOLUTION_VISUALS.md?raw';
import trailersMarkdownRaw from '../../docs/CYBER_CATS_TRAILERS_30S.md?raw';
import strikesCombosMarkdownRaw from '../../docs/CYBER_CATS_STRIKES_AND_COMBOS.md?raw';

export type DocTabId =
  | 'franchise'
  | 'heroes'
  | 'saga'
  | 'ring_rules'
  | 'evolution'
  | 'strikes_combos'
  | 'trailers'
  | 'audit';

interface DesignAuditModalProps {
  open: boolean;
  onClose: () => void;
  titleText: string;
  subtitleText: string;
  closeText: string;
  tabLabels: Record<DocTabId, string>;
  initialDoc?: DocTabId;
}

interface MarkdownSection {
  id: string;
  title: string;
  body: string;
}

function parseSections(raw: string): { header: string; sections: MarkdownSection[] } {
  const parts = raw.split(/\n(?=##\s+)/g);
  const header = parts[0] ?? '';
  const sections = parts.slice(1).map((block, idx) => {
    const firstNewline = block.indexOf('\n');
    const titleLine = (firstNewline >= 0 ? block.slice(0, firstNewline) : block)
      .replace(/^##\s+/, '')
      .trim();
    const body = firstNewline >= 0 ? block.slice(firstNewline + 1) : '';
    return {
      id: `sec-${idx}`,
      title: titleLine,
      body: body.trim(),
    };
  });
  return { header, sections };
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\$\$[^$]+\$\$|\$[^$]+\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={keyCounter++} className="font-bold text-white">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={keyCounter++}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-800/90 border border-sky-400/25 font-mono-num text-[11px] text-sky-200"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={keyCounter++} className="italic text-sky-200">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith('$$') && token.endsWith('$$')) {
      tokens.push(
        <code
          key={keyCounter++}
          className="block my-2 px-3 py-2 rounded-lg bg-[#050914] border border-amber-400/30 font-mono-num text-xs text-amber-200 overflow-x-auto"
        >
          {token.slice(2, -2)}
        </code>,
      );
    } else if (token.startsWith('$') && token.endsWith('$')) {
      tokens.push(
        <code
          key={keyCounter++}
          className="px-1 rounded bg-slate-900/90 font-mono-num text-[11px] text-amber-200"
        >
          {token.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

function renderMarkdownBlocks(markdown: string): React.ReactNode {
  const lines = markdown.split('\n');
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let keyCounter = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();

    if (!line.trim() || line.trim() === '---') {
      i++;
      continue;
    }

    // Block formula $$ ... $$
    if (line.trim().startsWith('$$')) {
      const formulaLines: string[] = [];
      const cur = line.trim();
      if (cur.endsWith('$$') && cur.length > 4) {
        formulaLines.push(cur.slice(2, -2).trim());
        i++;
      } else {
        i++;
        while (i < lines.length && !lines[i].trim().endsWith('$$')) {
          formulaLines.push(lines[i]);
          i++;
        }
        i++;
      }
      nodes.push(
        <div
          key={keyCounter++}
          className="my-2 px-3.5 py-2.5 rounded-lg bg-[#050914] border border-amber-400/30 font-mono-num text-xs text-amber-200 overflow-x-auto"
        >
          {formulaLines.join(' ')}
        </div>,
      );
      continue;
    }

    // Headings
    if (line.startsWith('### ')) {
      nodes.push(
        <h4
          key={keyCounter++}
          className="mt-4 mb-2 font-display text-sm sm:text-base font-bold text-sky-300 tracking-wide uppercase"
        >
          {renderInlineFormatting(line.slice(4))}
        </h4>,
      );
      i++;
      continue;
    }

    if (line.startsWith('# ')) {
      nodes.push(
        <h3
          key={keyCounter++}
          className="mb-2 font-display text-lg sm:text-xl font-extrabold text-white tracking-wide"
        >
          {renderInlineFormatting(line.slice(2))}
        </h3>,
      );
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      nodes.push(
        <blockquote
          key={keyCounter++}
          className="my-2 pl-3.5 border border-amber-400/25 bg-amber-500/5 py-2 pr-3 rounded-lg text-xs sm:text-sm text-amber-100/90"
        >
          {renderInlineFormatting(quoteLines.join(' '))}
        </blockquote>,
      );
      continue;
    }

    // Markdown Table
    if (line.trim().startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      if (tableLines.length >= 2) {
        const parseRow = (row: string) =>
          row
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((cell) => cell.trim());

        const headers = parseRow(tableLines[0]);
        const hasDivider = /^[:\-\s|]+$/.test(tableLines[1]);
        const bodyRows = tableLines.slice(hasDivider ? 2 : 1).map(parseRow);

        nodes.push(
          <div
            key={keyCounter++}
            className="my-3 overflow-x-auto rounded-xl border border-white/15 bg-[#060a16]"
          >
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0d1630] border-b border-white/15">
                  {headers.map((h, idx) => (
                    <th
                      key={idx}
                      className="px-3 py-2 font-bold text-sky-200 whitespace-nowrap"
                    >
                      {renderInlineFormatting(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {bodyRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-white/[0.03]">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3 py-2 text-slate-300 align-top font-mono-num"
                      >
                        {renderInlineFormatting(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }
    }

    // Bullet / Ordered list
    if (/^(\s*[-*]|\s*\d+\.)\s+/.test(line)) {
      const items: string[] = [];
      const ordered = /^\s*\d+\./.test(line);
      while (i < lines.length && /^(\s*[-*]|\s*\d+\.)\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^(\s*[-*]|\s*\d+\.)\s+/, '').trim());
        i++;
      }
      nodes.push(
        <ul
          key={keyCounter++}
          className={`my-2 space-y-1.5 pl-4 text-xs sm:text-sm text-slate-300 ${
            ordered ? 'list-decimal' : 'list-disc'
          }`}
        >
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineFormatting(item)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Standard paragraph
    const paraLines: string[] = [line.trim()];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('|') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('$$') &&
      lines[i].trim() !== '---' &&
      !/^(\s*[-*]|\s*\d+\.)\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    nodes.push(
      <p key={keyCounter++} className="my-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
        {renderInlineFormatting(paraLines.join(' '))}
      </p>,
    );
  }

  return nodes;
}

const DOC_SOURCES: Record<DocTabId, string> = {
  franchise: franchiseMarkdownRaw,
  heroes: heroesMarkdownRaw,
  saga: sagaMarkdownRaw,
  ring_rules: ringRulesMarkdownRaw,
  evolution: evolutionMarkdownRaw,
  strikes_combos: strikesCombosMarkdownRaw,
  trailers: trailersMarkdownRaw,
  audit: auditMarkdownRaw,
};

export const DesignAuditModal: React.FC<DesignAuditModalProps> = ({
  open,
  onClose,
  titleText,
  subtitleText,
  closeText,
  tabLabels,
  initialDoc = 'franchise',
}) => {
  const [activeDoc, setActiveDoc] = useState<DocTabId>(initialDoc);
  const [selectedIdx, setSelectedIdx] = useState<number | 'all'>('all');

  const parsed = useMemo(() => parseSections(DOC_SOURCES[activeDoc]), [activeDoc]);

  if (!open) return null;

  const handleSelectDoc = (docId: DocTabId) => {
    setActiveDoc(docId);
    setSelectedIdx('all');
  };

  const getSectionIcon = (title: string) => {
    if (title.includes('СВЕТЛЫЕ') || title.includes('ЛЮМЕН') || title.includes('АВРОРА') || title.includes('ФРОСТ') || title.includes('ВОЛЬТ') || title.includes('АЕГИС') || title.includes('МИРАЖ')) {
      return <Users className="w-3.5 h-3.5 shrink-0 text-sky-300" />;
    }
    if (title.includes('ТЁМНЫЕ') || title.includes('УМБРА') || title.includes('ВУЛКАН') || title.includes('НИКС') || title.includes('ВАЙПЕР') || title.includes('ГРАВИ') || title.includes('ЗЕРО')) {
      return <Swords className="w-3.5 h-3.5 shrink-0 text-rose-400" />;
    }
    if (title.includes('КНИГА') || title.includes('САГА') || title.includes('ФРАКЦ') || title.includes('ОСКОЛ')) {
      return <Crown className="w-3.5 h-3.5 shrink-0 text-amber-300" />;
    }
    if (title.includes('Баланс') || title.includes('Экономист')) {
      return <Shield className="w-3.5 h-3.5 shrink-0" />;
    }
    if (title.includes('Combat') || title.includes('Босс') || title.includes('Enemy') || title.includes('РИНГ')) {
      return <Swords className="w-3.5 h-3.5 shrink-0" />;
    }
    if (title.includes('Прогресс') || title.includes('Level') || title.includes('Эволюц') || title.includes('ЭВОЛЮЦ')) {
      return <Sparkles className="w-3.5 h-3.5 shrink-0" />;
    }
    if (title.includes('ТРЕЙЛЕР') || title.includes('продакш')) {
      return <Film className="w-3.5 h-3.5 shrink-0" />;
    }
    if (title.includes('Director') || title.includes('Systems')) {
      return <Layers className="w-3.5 h-3.5 shrink-0" />;
    }
    if (title.includes('Табл') || title.includes('матрица') || title.includes('МАТРИЦ') || title.includes('УДАР')) {
      return <Trophy className="w-3.5 h-3.5 shrink-0 text-amber-300" />;
    }
    return <FileText className="w-3.5 h-3.5 shrink-0" />;
  };

  const visibleSections =
    selectedIdx === 'all'
      ? parsed.sections
      : parsed.sections[selectedIdx]
        ? [parsed.sections[selectedIdx]]
        : parsed.sections;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#03050e]/92 p-2 sm:p-5">
      <div className="w-full max-w-6xl h-[92vh] rounded-2xl bg-[#0a1022] border border-sky-400/35 shadow-2xl flex flex-col overflow-hidden">
        {/* Header + Multi-Document Tabs */}
        <div className="flex flex-col gap-2.5 px-4 sm:px-6 py-3.5 border-b border-white/12 bg-[#070b18] shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="p-2 rounded-lg bg-sky-500/15 border border-sky-400/35 text-sky-300 shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base sm:text-xl font-extrabold text-white uppercase tracking-wide truncate">
                  {titleText}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{subtitleText}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs font-bold text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" />
              <span>{closeText}</span>
            </button>
          </div>

          {/* 8 Switchable MD Document Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'franchise', icon: Crown },
                { id: 'heroes', icon: Users },
                { id: 'saga', icon: Swords },
                { id: 'ring_rules', icon: Shield },
                { id: 'evolution', icon: Sparkles },
                { id: 'strikes_combos', icon: Swords },
                { id: 'trailers', icon: Film },
                { id: 'audit', icon: FileText },
              ] as { id: DocTabId; icon: React.ComponentType<{ className?: string }> }[]
            ).map(({ id, icon: Icon }) => {
              const active = activeDoc === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectDoc(id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-sky-500/25 border-sky-400 text-white'
                      : 'bg-[#0c1328] border-white/10 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-amber-300" />
                  <span>{tabLabels[id]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body: Left Role/Section TOC + Right Rendered MD */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          <aside className="md:w-72 border-b md:border-b-0 md:border-r border-white/12 bg-[#070b18]/80 p-2.5 overflow-x-auto md:overflow-y-auto shrink-0 flex md:flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedIdx('all')}
              className={`px-3 py-2 rounded-lg text-left text-xs font-bold transition-colors cursor-pointer whitespace-nowrap md:whitespace-normal shrink-0 ${
                selectedIdx === 'all'
                  ? 'bg-amber-500/20 border border-amber-400/60 text-amber-200'
                  : 'bg-[#0c1328] border border-white/10 text-slate-300 hover:border-white/30'
              }`}
            >
              {tabLabels[activeDoc]}
            </button>
            {parsed.sections.map((sec, idx) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap md:whitespace-normal shrink-0 ${
                  selectedIdx === idx
                    ? 'bg-sky-500/20 border border-sky-400/70 text-white'
                    : 'bg-[#0c1328] border border-white/10 text-slate-300 hover:border-white/30'
                }`}
              >
                {getSectionIcon(sec.title)}
                <span className="line-clamp-2 leading-tight">{sec.title}</span>
              </button>
            ))}
          </aside>

          <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {selectedIdx === 'all' && (
              <div className="pb-4 border-b border-white/10">
                {renderMarkdownBlocks(parsed.header)}
              </div>
            )}

            {visibleSections.map((sec) => (
              <section
                key={sec.id}
                className="rounded-xl bg-[#070c1b]/90 border border-white/10 p-4 sm:p-5"
              >
                <h3 className="font-display text-base sm:text-lg font-extrabold text-amber-300 uppercase tracking-wide pb-2 mb-3 border-b border-white/10">
                  {sec.title}
                </h3>
                {renderMarkdownBlocks(sec.body)}
              </section>
            ))}
          </main>
        </div>
      </div>
    </div>
  );
};
