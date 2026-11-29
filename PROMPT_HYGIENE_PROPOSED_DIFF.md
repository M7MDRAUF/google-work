# PROMPT_HYGIENE_PROPOSED_DIFF.md

Proposed non-invasive clarifications for future revisions of `claude_code_job_discovery_master_prompt_v2_transit_scope_a3f2a71b.md` (not applied to immutable attachments):

```diff
--- a/claude_code_job_discovery_master_prompt_v2_transit_scope_a3f2a71b.md
+++ b/claude_code_job_discovery_master_prompt_v2_transit_scope_a3f2a71b.md
@@ -78,7 +78,8 @@
 Before implementation:
 
 1. Record:
-   - repository root;
+   - repository root (if `.git` is absent, document the non-git baseline and optionally initialize a local repository after updating `.gitignore`);
    - active branch and worktree;
@@ -141,7 +142,7 @@
 Audit all agent instructions and automation instructions, including `CLAUDE.md`, `AGENTS.md`, `.claude/rules/**`, skills, commands, hooks, MCP configuration, tool descriptions, and relevant prompt templates.
 
-Use `/claude-api prompt-audit` when available and appropriate. Identify:
+Audit all local instruction files manually (or via `/claude-api prompt-audit` if running inside Claude Code). Identify:
@@ -345,7 +346,7 @@
 ## 8.8 Mandatory Geographic Scope: Link 1 Line, Link 2 Line, and Adjacent Communities
 
-The geographic requirement is not merely “Seattle.” Treat the transit corridor shown in the user's attached Sound Transit map as an authoritative geographic seed, then verify the operational station list against current official Sound Transit route data and the current Sound Transit GTFS/static feed at implementation time.
+The geographic requirement is not merely “Seattle.” Treat the transit corridor enumerated in Section 8.8.A (and any attached Sound Transit map image, if present) as an authoritative geographic seed, then verify the operational station list against current official Sound Transit route data and the current Sound Transit GTFS/static feed (`https://www.soundtransit.org/GTFS-rail/40_gtfs.zip`) at implementation time.
@@ -627,7 +628,7 @@
 Do not overengineer public-production defenses, but retain these local safeguards:
 
-- bind local services to loopback by default;
+- bind local services to loopback (`127.0.0.1`) by default (allow explicit `HOST=0.0.0.0` only when required by a containerized preview runtime);
```
