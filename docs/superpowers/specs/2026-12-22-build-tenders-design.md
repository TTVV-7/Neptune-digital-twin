# World Drive Build: add a tender, get a mock-up

Agreed in conversation on 2026-12-22 ("Yeah, that's a good idea, I'd say"). Points marked **(call)**
were settled while writing this up, not in that conversation.

## Why

The owner wants to see what's out for bid, where it is, put the tender documents in, and get a
generated mock-up of the job. This is the second and third parts of that: a tender you already have
the documents for becomes a project with the work laid out on the real street. The map of open
tenders is its own project, after this one.

It's for someone pricing their own jobs. Every mock-up is private unless they share it.

## Goals

- Give Claude a tender's documents and get a World Drive Build project with its pipe runs, manholes,
  laydown and phases where the work is.
- In our own Vancouver, find the street between its cross streets, and list the mapped utilities the
  new pipe crosses or runs beside.
- See what came from the documents and what was assumed, item by item.
- Compare the mock-up's quantities with the tender's own schedule.
- See each tender's closing date in the project list.

## Not in this

- The map of open tenders, or fetching anything from a bid site.
- Prices, a bid form, or advice on what to bid.
- Reading documents on our server, or storing them. No server AI and no file storage.
- Bridges, paving-only jobs, buildings: the mock-up is for buried pipe work. **(call)** Other work can
  still be laid out with the tools Claude already has, and the tender's details kept with it.

## It has failed if

- a guess looks like a fact from the drawings;
- something is laid out in the wrong place without the person having been asked;
- a closing date is wrong, or shown without saying to check it against the notice.

## Approaches

1. **The person's own Claude reads the documents (picked).** Claude reads PDFs already, and is already
   connected to Build through its connector. No cost to us, and the documents never reach us. It needs
   the connector, so the Supporter Pass or Build Pro.
2. **Our server reads them.** One button on the dashboard, no Claude needed. It costs money per tender,
   makes us hold documents some owners restrict to bidding, and needs a new processor in the Privacy
   Policy.
3. **A form.** Type in the runs and sizes. Works for anyone, but it's the tedious part of the job.

## How it goes

1. The dashboard has an **Add a tender** card: connect Claude, attach the documents to the chat, and
   copy a ready-made message to send with them.
2. Claude reads the documents, applies the latest addendum, and finds the place. In our Vancouver it
   asks for the street's own centre line between two cross streets; elsewhere it reads positions off
   `view_site`.
3. Claude calls `lay_out_tender` without `confirmed`. **Nothing is saved.** It gets back where each run
   would go, what's assumed, and the quantity check, and puts the spot to the person.
4. The person agrees; Claude calls it again with `confirmed: true`, and it's laid out.
5. In the editor a **Tender** button opens a panel with the closing date, the quantity check, what's
   assumed and which documents it came from.
6. An addendum: the same call with `replace: true` takes away what the tender put in and lays it again.
   What the person added is left. If they moved or edited something the tender laid, the preview says it
   will be lost. **(call)**

## What's kept

An extra on the project, `tender`, so it's exported, deleted, copied and limited with the project, with
no new table. Facts only, never the documents or their text:

- title, number, owner, closing date and time as printed, with its time zone, the notice's link;
- the documents' names, and the latest addendum's number;
- the schedule's quantities: item, description, quantity, unit, what it measures. **No prices**;
- what's assumed, and the ids of what was laid.

A share link shows the project, so it shows this too. The panel and the connector say so.

## What's assumed, and where from

Used only where the documents don't say, and every one is listed as assumed.

| What | Assumed |
|---|---|
| Cover | water 1.2 m, sanitary 2.8 m, storm 2.1 m, force main 1.5 m, duct 0.6 m (as `SYSTEMS` in `utility-shapes.js`) |
| Outside diameter, ductile iron | AWWA C151: 100 mm 121.9; 150, 175.3; 200, 229.9; 250, 281.9; 300, 335.3; 350, 388.6; 400, 442.0; 450, 495.3; 500, 548.6; 600, 655.3 |
| Outside diameter, C900 PVC | the same as ductile iron |
| Outside diameter, anything else | 1.1 × the nominal size |
| Sides | vertical to 1.2 m deep, a trench box over that, to the trench's floor |
| Soil, where sides are sloped | type C, the weakest |
| A manhole's depth and sides | 2.4 m, sloped |
| Bedding | 0.15 m |
| Phases | Site set-up, one per run, Restoration |

Depth to invert is taken as cover plus the outside diameter.

## The quantity check

Each schedule line that measures something the mock-up has is compared with it: trench length,
excavation, bedding, backfill, paving, manholes. Within 10 % is "about the same"; past that it's
flagged. A line that measures none of these is listed as not checked. The volumes are the trenches' alone, on level ground,
and the panel says so. A flag means "look at this", not "the tender is wrong": sections, slopes and
how an owner measures all differ.

## Constraints

- A trench is at most 1000 m and 50 points: longer runs are laid as several, joined end to end.
- The Worker's plan allows little CPU time a request, and `roads.gz` unzips to 2.4 MB: the streets are
  cut into 2 km squares for it to read.
- Utilities are the cities' published lines. Most have no depth. Say so every time, and that they are
  for planning, never for digging by.
- Text from tender documents is untrusted: shown as text, never as HTML, and links only `https:`.
- Owners' drawings and specification text aren't copied.

## Left to the builder

Wording, the panel's look within the editor's existing cards, and how the squares are indexed.
