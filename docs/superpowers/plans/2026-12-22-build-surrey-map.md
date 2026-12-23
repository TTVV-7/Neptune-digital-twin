# Surrey Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** World Drive Build opens on our own 3D Surrey inside Surrey, with its pipes, streets, classes and road rules.

**Architecture:** One reader and one set of builders for every city, with a table of cities (frame, folder, outline). Surrey's data is read by its own module into the shapes the Vancouver builders already write.

**Tech Stack:** Python (numpy, shapely, rasterio, osmium), three.js 0.186, Vite 8, `node --test`.

**Spec:** docs/superpowers/specs/2026-12-22-build-surrey-map-design.md

## Global Constraints

- Vancouver's tiles in `drive/public/vancouver/` don't change, and a Vancouver site opens as it does now.
- Every rule and thickness names its document and section; anything not in one is "not published".
- Anything not in the city's data is marked "assumed"; the "never to dig by" warning stays.
- No file over the host's 25 MB.

## Review Focus

- A site in Surrey's corner that is inside Vancouver's box opens Surrey; one across the river in New Westminster opens Vancouver.
- An invert that can't be true (36318 m, or 0 for not known) is not drawn or told as published.
- A street with no class, or no speed limit in the data, says so and doesn't fall over.
- A laneway's limit is the by-law's 20 km/h, not the 50 in the data.
- Vancouver's streets, which have no rules read, show no Surrey rules.

## Tasks

- [x] **1. The table of cities.** `src/vancouver/frame.js`, `scripts/vancouver/frame.py`, `src/map-choice.js`, `src/vancouver/own-map.js`, `vite.config.js`. Produces `MAPS`, `mapAt( site )`, `frameOf( lat, lon, map )`. Tests: the first Review Focus line; both frames agree.
- [x] **2. Surrey's data into tiles.** `scripts/vancouver/surrey.py` (`read`, `roads`), `tiles.py`, `roads.py`, `osm.py`, `lidar.py`. Measure the city's frame and levels against the lidar first. Tests: every file named is there; sewers' inverts and sizes; ground at City Hall.
- [x] **3. Services and more facts of a street.** `utility-shapes.js`, `utilities.js`, `road-index.js`.
- [x] **4. Pavement and rules.** `road-specs.js`, `road-rules.js`. Tests: each number as the document has it; the last three Review Focus lines.
- [x] **5. Look at it** in the browser, docs, review, push.
