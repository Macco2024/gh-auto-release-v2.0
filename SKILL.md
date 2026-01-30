---
name: gh-auto-release-v2
description: Smart GitHub Auto Release Skill v2.0. Handles large files, filtering, and daily updates.
---

# GH Auto Release v2.0

## Usage
`/gh-auto-release-v2 repo=owner/repo tag=v1.0`

## Features
- Smart Filtering: Automatically excludes node_modules, dist, .env from release source.
- Large File Detection: Warns about files > 100MB.
- Daily Updates: Cron job included.
