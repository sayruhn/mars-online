#!/bin/sh
# Puts the game files of HEAD (index.html, css, js, models, vendor) on the `pages` branch and pushes it to
# github.com/sayruhn/mars-online, which GitHub Pages serves at https://sayruhn.github.io/mars-online/
# The source (art scripts, tests, notes, history) stays in this local repo; only the files the site serves go public.
set -e
cd "$(dirname "$0")"
ME=sayruhn; MAIL=351842468+sayruhn@users.noreply.github.com
export GIT_INDEX_FILE="$(mktemp)"; rm -f "$GIT_INDEX_FILE"
git read-tree --empty
git add -f index.html css js models vendor
git update-index --add --cacheinfo "100644,$(git hash-object -w --stdin </dev/null),.nojekyll"
git update-index --add --cacheinfo "100644,$(printf '%s\n' '# Mars Online' '' 'The game files of Mars Online, served by GitHub Pages at https://sayruhn.github.io/mars-online/' 'A browser action RPG: WASD to walk, HJKL and YUIO for skills, N M , . for potions. Our own world and art; base body, motion library and surface photos are CC0 (MakeHuman, Quaternius, Poly Haven).' | git hash-object -w --stdin),README.md"
tree=$(git write-tree)
parent=$(git rev-parse -q --verify refs/heads/pages 2>/dev/null || true)
commit=$(GIT_AUTHOR_NAME=$ME GIT_AUTHOR_EMAIL=$MAIL GIT_COMMITTER_NAME=$ME GIT_COMMITTER_EMAIL=$MAIL git commit-tree "$tree" ${parent:+-p $parent} -m "Deploy $(git rev-parse --short HEAD): $(git log -1 --format=%s)")
git update-ref refs/heads/pages "$commit"
rm -f "$GIT_INDEX_FILE"; unset GIT_INDEX_FILE
echo "pages -> $(git rev-parse --short "$commit"), $(git ls-tree -r --name-only "$commit" | wc -l | tr -d ' ') files"
# push as the sayruhn account, then give gh back to the work account whatever happens
trap 'gh auth switch --user suninox >/dev/null 2>&1' EXIT
gh auth switch --user sayruhn >/dev/null
git push -u origin pages
