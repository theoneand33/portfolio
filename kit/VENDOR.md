# kit/ — vendored from the design-taste-frontend skill

These files come from the skill's `assets/` folder (`~/.agents/skills/design-taste-frontend/assets`).
Only the files `index.html` loads are vendored, at the same relative paths as upstream, so
their internal references still resolve. The kit's own comments say `assets/…`; here that means `kit/…`.

| File | Status |
| --- | --- |
| `system.css` | forked |
| `system.js` | forked |
| `motion/motion.css` | forked |
| `motion/motion.js` | forked |
| `ui/cards.css` | as upstream |
| `layout/layout.css` | as upstream |

The forked files carry this site's changes: the phone menu's exit animation, the crossfade between
the menu icons, lazy pictures fading in, decorative rows taking part in the hero entrance, and
transitions kept for fades under reduced motion. To see them:

    diff -r kit ~/.agents/skills/design-taste-frontend/assets

`system.js` imports `effects/fx.js` and `ui/ui.js` only when the page has `[data-fx]`, `[data-glow]`,
`[data-ui]` or `[data-ui-load]`, and `moments/moments.js` only for `[data-moment]`. This page has none
of these, so those files aren't vendored. If you add one, copy `effects/`, `ui/` or `moments/` from the
skill first.
