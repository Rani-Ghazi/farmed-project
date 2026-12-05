<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep portfolio cost formatting separate from general project money formatting so section-specific currency presentation cannot change funding displays.

- Keep UI translations centralized in src/lib/i18n; use the language context and explicit locale arguments so SSR and concurrent visitors never share mutable language state.
- Localize public URLs through TanStack router rewrites, preserving the single route tree; public and admin preferences use separate search state and cookies.
- Store alternate-language content in nullable additive fields and read it through pick() with available-language fallback; never machine-translate stored user content at render time.
