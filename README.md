# Machine Learning 1: Section Lab

A separate, advanced companion to He Wang's Machine Learning 1 book. The earlier full-book platform and Visual Essentials site are not modified.

## Publish to wanghemath/MATH7243

This checkout is prepared for https://github.com/wanghemath/MATH7243. It has not
been pushed or published automatically. GitHub Pages will be public, without the
ChatGPT sign-in used by the separate hosted site.

1. Open https://github.com/wanghemath/MATH7243/settings/pages and set
   Build and deployment > Source to GitHub Actions.
2. In GitHub Desktop, choose File > Add Local Repository and select this folder.
   It is already a clone of MATH7243; do not create or replace a repository.
3. Review the added files, commit them to `main`, then click Push origin.
4. Open the repository's Actions tab. If the first run happened before Pages was
   enabled, select Deploy MATH7243 to GitHub Pages > Run workflow > main.
5. Wait for both build and deploy to pass, then open
   https://wanghemath.github.io/MATH7243/.

The workflow installs dependencies, runs the numerical/content tests, builds the
app for `/MATH7243/`, and publishes only `dist`. Existing
`HTML/AI_Policy_Prompt.html` is preserved at
https://wanghemath.github.io/MATH7243/HTML/AI_Policy_Prompt.html.
Do not upload `node_modules`, `.git`, or the private Site's `.openai` directory.

All book examples, Plotly, KaTeX, and 3D studies are included. The Full book and
Book source links still point to their original destinations; this does not
publish a separate copy of the full textbook.

For local checks of the GitHub build:

```sh
npm ci
npm test
npm run build:github
npm run preview:github -- --port 5187
```

Then visit http://127.0.0.1:5187/MATH7243/ or run browser tests in another terminal:

```sh
APP_TEST_URL=http://127.0.0.1:5187/MATH7243/ npm run test:e2e
```

Normal `npm run dev` and `npm run build` still use the root path. The GitHub build
is separate so a repository subpath does not get hard-coded into the normal app.

## Content

- All 83 original interactive-example sections from the 28 canonical chapter files, including the three nested GMM subsections.
- Original JavaScript examples retain their mathematical behavior and are isolated in individual sandboxed frames. Only the active example loads.
- The authenticated parent loads and caches shared Plotly scripts and math styles, then supplies a self-contained `srcdoc`. The sandbox stays opaque-origin; no credentials or same-origin privileges are passed to the frame. This avoids private-hosting failures for frame subresources. Failed fetches are retryable.
- Four new Three.js studies: SVD least-squares projection and rank loss; conditioned quadratic gradient descent and Newton comparison; explicit kernel feature lifting; three-dimensional PCA and reconstruction.
- Each study links to the original example and the relevant mathematical section. Extensions are labeled separately from original book content.

## Numbering and Provenance

`src/data/book.json` records source chapter files, exact rendered section numbers, section anchors, and SHA-256 hashes of the original rendered chapters. The book's rendered section numbering differs from source filename numbering. Navigation uses chapter titles; section labels reproduce the book's rendered `data-number`, without renumbering.

The import script reads canonical source HTML from `ML1_BOOK_ROOT` (default: the author's Books/MachineLearning1 directory). It extracts the already validated KaTeX-rendered sections from the neighboring `maal-platform` import. That upstream import repairs two escaped control blocks (chapters 17 and 28) and malformed math serialization. Original source files are never changed. All necessary runtime assets are included locally. The book license is preserved in `public/book/License.md`.

To refresh from a changed book, first rerun the neighboring platform's book importer, then run `npm run import:book` here. Building and hosting this checked-in snapshot does not require access to the source book or neighboring project.

## Numerical Conventions

`ml-matrix` supplies SVD and matrix operations. Least squares uses a pseudoinverse, including rank-deficient designs. PCA centers data, optionally standardizes by sample standard deviation, and uses sample covariance normalization n-1. Reconstruction error is the squared Frobenius norm. The kernel study uses an explicit positive-semidefinite feature map and a constructed separator, not a trained SVM. The optimization study uses an exact positive-definite quadratic; its Newton comparison is valid specifically for that quadratic. The visual height scale is distinguished from unscaled numerical results.

## Development

```sh
npm install
npm run dev -- --port 5186
npm test
npm run test:e2e
npm run build
```

The browser tests use locally installed Chrome. They check numerical controls, all 83 original examples, exact section navigation, desktop/mobile canvas pixels, camera interaction, and horizontal overflow. Tests write screenshots under the ignored `test-results` directory.

The site uses hash routes so every book example and 3D study can be opened directly on static hosting. This GitHub checkout is separate from the original private Site and contains no Sites hosting identity or credentials.
