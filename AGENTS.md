<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- AI calls go through server functions in `src/lib/ai.functions.ts` (prompts and the gateway call in `src/lib/ai.server.ts`), using structured output. Why: the user chose Lovable AI for every browser over browser-only AI.
- Any result not produced by the AI (templates, rule-based extraction or planning) carries `source: "demo"` and is shown with the "Template, not AI-generated" label. Why: the user requires that simulated output is never presented as AI.
- User preferences and recent work live in the browser's local storage through `src/lib/store.ts`; there is no database or sign-in. Why: stated requirement of the brief.
- Calendar times in a plan are always computed by `src/lib/planner.ts`; the AI only supplies task order, notes and tips. Why: keeps schedules valid whatever the model returns.
