# Wordplay

A little game about guessing English words. The original Python version shows
a 3-5 letter fragment from a GRE-inspired word and asks players to think of a
word containing that fragment.

The browser version keeps the same idea and adds a timed round, scoring,
streaks, answer reveal, touch-friendly controls, and responsive layouts for
normal phones, tablets, desktops, and foldable phones.

## Play online

Once GitHub Pages finishes its first deployment, the game will be available at:

**https://xu-bu.github.io/wordGame/**

This URL is normally stable. It changes only if the GitHub username or
repository name changes, or if a custom domain is configured.

## Play locally

Open `index.html` in a browser, or serve the folder with any static server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Publish on GitHub Pages

1. Push this repository to GitHub.
2. Open the repository's **Settings → Pages**.
3. Set **Source** to **GitHub Actions**.
4. Push to `master` or run the **Deploy to GitHub Pages** workflow manually.

The workflow in `.github/workflows/pages.yml` publishes the static site after
each push.

Based on GRE vocabularies, each time you execute this game, it will show 3-5 alphabets, which is a part of a word.

Players will compete to think out any word contains this part as quickly as possible. 
