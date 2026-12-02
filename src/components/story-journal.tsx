import { useMemo, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Gem, MapPin, Search } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';
import { StoryItem } from './story-item-icon';
import { WORLDS, type StorySave } from '@/lib/story';
import { KIND_TEXT } from '@/lib/story-sea';
import { worldJournal } from '@/lib/story-journal';

export function StoryJournal({ save }: { save: StorySave }) {
  const [world, setWorld] = useState(save.world);
  const [tab, setTab] = useState('islands');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const journal = useMemo(() => worldJournal(save, world), [save, world]);
  const entries = tab === 'tombs' ? journal.tombs : tab === 'treasures' ? journal.finds : journal.islands;
  const query = search.toLocaleLowerCase();
  const filtered = entries.filter(i => `${i.name} ${i.find} ${KIND_TEXT[i.kind].label} ${i.i + 1}`.toLocaleLowerCase().includes(query));
  const chests = tab === 'treasures' ? journal.chests.filter(i => `landtruhe ${i + 1}`.includes(query)) : [];
  const total = filtered.length + chests.length;
  const pages = Math.max(1, Math.ceil(total / 12));
  const current = Math.min(page, pages - 1);
  const rows = [...filtered.map(i => ({ type: 'island' as const, island: i })), ...chests.map(i => ({ type: 'chest' as const, index: i }))].slice(current * 12, current * 12 + 12);
  return <section className="story-journal" aria-label="Entdeckerjournal">
    <header className="journal-heading"><BookOpen size={22} /><div><h3>ENTDECKERJOURNAL</h3><p>{WORLDS[world]?.name}</p></div></header>
    <div className="journal-worlds" aria-label="Journal-Welt">
      {WORLDS.map((w, i) => <Button key={w.id} variant={world === i ? 'secondary' : 'ghost'} aria-pressed={world === i} aria-label={`Journal: ${w.name}`} onClick={() => { setWorld(i); setPage(0); setSearch(''); }}>{w.emoji}<span>{i + 1}</span></Button>)}
    </div>
    <div className="journal-counts"><span><b>{journal.islands.length}</b> Inseln erkundet</span><span><b>{journal.tombs.length}</b> Grabmäler entdeckt</span><span><b>{journal.finds.length + journal.chests.length}</b> Schätze gesammelt</span></div>
    <Tabs value={tab} onValueChange={value => { setTab(value); setPage(0); }}>
      <TabsList className="journal-tabs" aria-label="Journal-Einträge"><TabsTrigger value="islands">Inseln</TabsTrigger><TabsTrigger value="tombs">Grabmäler</TabsTrigger><TabsTrigger value="treasures">Schätze</TabsTrigger></TabsList>
    </Tabs>
    <label className="journal-search"><Search size={16} /><Input aria-label="Journal durchsuchen" placeholder="Name oder Fund suchen…" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} /></label>
    <div className="journal-entries" aria-live="polite">
      {rows.map(row => row.type === 'chest' ? <article className="journal-entry" key={`chest-${row.index}`}><StoryItem emoji="💰" scale={2} /><div><h4>Landtruhe #{row.index + 1}</h4><p>In {WORLDS[world]?.name} geöffnet</p><span className="text-primary">Schatz eingesammelt</span></div></article> : <article className="journal-entry" key={row.island.i}>
        <span className="journal-symbol" aria-hidden>{KIND_TEXT[row.island.kind].emoji}</span><div><h4>{row.island.name}</h4><p>Insel #{row.island.i + 1} · {KIND_TEXT[row.island.kind].label}</p><p className="journal-coordinate"><MapPin size={12} /> {row.island.cx}, {row.island.cy}</p>{tab === 'treasures' ? <span className="journal-find"><Gem size={14} />{row.island.find}</span> : <span className={row.island.explored ? 'text-primary' : 'text-muted-foreground'}>{row.island.explored ? 'Erkundet · Schatz gesammelt' : 'Entdeckt · Schatz noch verborgen'}</span>}</div>
      </article>)}
      {!total && <p className="journal-empty">{query ? 'Keine passenden Einträge.' : tab === 'tombs' ? 'Noch keine Grabmäler in dieser Welt entdeckt.' : tab === 'treasures' ? 'Noch keine Schätze in dieser Welt gesammelt.' : 'Noch keine Inseln in dieser Welt erkundet.'}</p>}
    </div>
    <footer className="journal-pagination"><span>{total} Einträge · {current + 1}/{pages}</span><Button size="icon" variant="ghost" aria-label="Vorherige Journal-Seite" disabled={!current} onClick={() => setPage(current - 1)}><ChevronLeft size={18} /></Button><Button size="icon" variant="ghost" aria-label="Nächste Journal-Seite" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}><ChevronRight size={18} /></Button></footer>
  </section>;
}