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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Extend existing page URLs and semantic design tokens; shared feature screens live in focused components so existing branding remains unchanged.
- All new private reads and mutations use authenticated TanStack server functions and user-scoped Supabase clients; admin functions additionally validate is_admin before accessing allowlisted resources.
- Community extensions reuse posts/comments/likes and dedicated additive tables; simulated activity uses separate tables and never contributes to real engagement, orders, or revenue.
- Administrative removal archives/unpublishes records rather than deleting existing content, preserving the project's data.
- Community post detail uses an un-nested route so its existing public URL renders independently of the community page; private notifications live under the client-only authenticated layout to protect account access.
- Shop uses public server catalog reads and dedicated authenticated account reads; orders reuse the transactional inventory RPC after variant/currency validation, and remain unpaid until a connected provider verifies payment.
