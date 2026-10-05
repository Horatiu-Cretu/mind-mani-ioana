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

## Design system
- All colors live as @theme tokens in src/styles.css (cream/ink/vermilion/cobalt/mustard); components never hardcode colors. Retro print style: thick ink borders + flat offset shadows, no gradients.

## Booking availability
- Google Calendar events prefixed `DISPONIBIL` define bookable windows; all other overlapping events block those windows, so availability has one source of truth.
