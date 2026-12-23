# Build it for me: an agent in World Drive Build (design)

**What it's for.** A contractor says what the job is, or puts in their drawing, and Build lays the
job out in 3D: the work, the plant, the traffic control, the materials. It's for explaining and
planning a job, not for design or CAD.

**Order (the owner's):** assets, then the MCP tools, then the agent on the screen. Each phase ships
on its own and helps the Claude connector too, since both use the same tools.

**Not in it:** engineering design, a takeoff to buy from, guessed dimensions passed off as read ones.

## What was found (23 December 2026)

- The library has 913 items and 44 sets. It is deep in plant and materials, and thin in **finished
  or installed work** (erected steel, framed walls, sidewalk, valves, playgrounds), which is what
  makes a picture look like the job.
- The connector's `search_library` matches ids, names and categories only: "manlift", "zoom boom",
  "bobcat" and "k-rail" find nothing. `list_sets` gives no sizes or members.
- 33 tools are 84,084 characters, sent with every model call, so size is money.
- An open editor saves the whole layout, and nothing merges. If a server job saved the project
  behind it, the person would get "changed somewhere else", and reloading loses undo.

## Phase 1: assets

1. Search finds trade words, best match first: keywords in the catalog plus a short synonym list.
   `list_sets` gives each set's footprint and what's in it.
2. New models, in Blender (`scripts/blender/library/`): erected steel column, beam and bay; framed
   wall panel, floor bay and four-storey frame; sidewalk run; gate valve and box, hydrant assembly,
   C900 pipe, sewer wye; the warning signs a street job needs; play structure, swings, picnic
   shelter; ICF wall, dock-door tilt-up panel, perimeter screen, under-bridge unit, roof solar
   array, pipe strut, pump control kiosk.
3. Crew sets from what's there: watermain, sewer separation, sidewalk and curb, mill and overlay,
   tower excavation, tower floor, house foundation, wood framing, pump station, bridge deck,
   alternating traffic.

Sizes are typical North American products, and each model's script says where its size comes from.
Nothing is offered as a manufacturer's part.

## Phase 2: tools (connector and agent alike)

Cheap changes first: compact replies that give each new thing's index; `offset` on `place_row`; level
and crane jib and height on `place_items`; ductile iron and C900 pipe on `add_trench`; image
underlays that can be scaled. Then, in order:

| Tool | Why |
|---|---|
| `apply_layout` | a whole plan in one call, saying what overlaps, what blocks the open lane and what the crane can't reach |
| `find_street`, `list_utilities` | the street's line, class and lanes, and the pipes in it, from our own Vancouver data (as in the tender plan) |
| `add_building` | a building by storeys, framing or enclosed: a new kind in the editor |
| `read_drawing`, `calibrate_underlay` | the drawing's text and shapes with positions, and its scale from two points |
| `view_3d` | a 3D picture of the result; in the editor only, which has the renderer |

## Phase 3: the agent on the screen

- **Where:** a "Build it for me" tab in the library panel (a bottom sheet on a phone), with a
  one-line status and Stop while it works, and "Show me" at the end.
- **How it edits:** the browser sends the layout as it is now; the Worker runs the tools on a
  **draft** and sends back what was added, changed and removed; the browser applies it. The editor's
  own save stays the only writer. **The whole run is one undo.** Things are matched by id, never by
  index, and anything the person changed meanwhile is left alone and reported.
- **Drawings:** read in the browser. **The person confirms the scale and position**; the agent works
  from the placed drawing. A size read off a picture is called an estimate.
- **What it can't do:** share or list projects, open another project, fetch an address, or change
  what was there before the run unless asked in that request. Text in drawings and labels is data.
- **Cost:** a budget object holds money before each model call and settles after it: the month's cap
  for everyone (US$90 of the 100), each account's daily and monthly allowance, and a cap per job.
  Estimates, not yet measured: a typical job US$0.99 on Opus 5.6, US$0.49 on Sonnet 5.6.
- **Who hosts the loop:** our Worker, on the Messages API. Managed Agents was considered: Anthropic
  would run the loop, but the tools and the draft live here, session time costs extra and it keeps
  the session history until it's deleted.
- **Privacy:** the policy says Anthropic gets data only if you connect its app. That must change
  **before** this is switched on, along with export and delete, and `test:build-legal` must check
  the new sentences.
- **Google imagery** isn't sent to a model until Google's terms have been read for it.
- **Cloudflare Workers AI:** not for the main loop. Speech-to-text for saying the job is worth a try.

## The owner's to decide or do

- Which model: Opus 5.6 is the better one, Sonnet 5.6 about half the price. Try both on real jobs.
- A Claude Console key, saved as a Worker secret, and a real drawing to test with.
- Whether the Worker is on Cloudflare's paid plan: the agent won't fit the free plan's CPU limit.
