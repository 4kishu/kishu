# Personal site
Public site: `index.html` (+ css/, js/, data/data.js, images/). Private editor: `/console.html` (not linked anywhere).
**Upload:** on GitHub choose Add file > Upload files, drag in the contents of this folder, commit. `CNAME` is unchanged.
**Old files:** if your repo still has `edit.html`, `js/editor.js` or `css/editor.css` from the earlier version, delete them. Nothing else needs deleting.
**Console:** open kishu.2bd.net/console.html and paste a fine-grained token (steps are on that page). Edit, check the preview, press Save. The site updates in 1-3 minutes.
**Token safety:** limit it to the `kishu` repo with Contents read/write only, short expiry, never commit or share it, press Disconnect when done, revoke it on GitHub if it ever leaks.
**Security note:** the console page itself is public code, but it does nothing without a valid token; GitHub enforces who can change the site.
