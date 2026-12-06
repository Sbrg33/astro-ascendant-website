# Vendored packages

VedaCore Charts builds the calculation engine and Swiss Ephemeris from these
files, not from the npm registry, so a removed or changed npm release cannot
break or alter a build. Each file is the unmodified `npm pack` tarball of the
published release; the integrity hashes in `bun.lock` match the registry.

| File | Package | Licence | Source |
|---|---|---|---|
| astro-ascendant-7.1.0.tgz | astro-ascendant 7.1.0 | AGPL-3.0-or-later | https://github.com/Sbrg33/astro-ascendant-ts (copy of astro-ascendant/ascendant-ts, tag v7.1.0) |
| swisseph-node-1.6.0.tgz | @swisseph/node 1.6.0 (with sepl/semo/seas_18 ephemeris files) | AGPL-3.0 | npm |
| swisseph-core-1.6.0.tgz | @swisseph/core 1.6.0 | AGPL-3.0 | npm |
| swisseph-browser-1.6.0.tgz | @swisseph/browser 1.6.0 | AGPL-3.0 | npm |
| astrologer-astro-core-1.0.1.tgz | @astrologer/astro-core 1.0.1 | AGPL-3.0 | https://github.com/intellecat/AstroCore |

`@astrologer/react-chart` (the KP circular wheel) is not vendored because it
publishes no licence; it still comes from npm, pinned by `bun.lock`.

`package.json` points `dependencies` and `overrides` at these files, so every
copy in the tree, including transitive ones, resolves here. To change a version,
replace the tarball, update both entries and run `bun install`.

`@swisseph/node` is listed in `trustedDependencies` so bun runs its install
script. Its prebuilt Linux binary needs glibc 2.38, which Vercel's build and
function image lacks; the install script (`node-gyp-build`) then compiles the
addon from the bundled C sources instead. Without it every chart fails on
Vercel with `GLIBC_2.38 not found`.

SHA-256:

```
e71e47abac0bc5e0a7101578b44527f028dacc107c2dbb758d4e3e8355d25592  astro-ascendant-7.1.0.tgz
6bd7d29eebf17a5b7f17ddd7984818802252fbb354c1e3fc1c7f9fbbadaea242  astrologer-astro-core-1.0.1.tgz
9ef8353666412aecd6821bd351a86a3ff93be455f9e99fdd7aea4a132f696e3f  swisseph-browser-1.6.0.tgz
0b76f0412d4b17b7a00a91915d93b348f390ce0cc77893ce8f92287f4bcdabce  swisseph-core-1.6.0.tgz
1b3d4672868d06d762a2957a3e3a9c70770b8dd227f46a27942ffc16c0a47c72  swisseph-node-1.6.0.tgz
```
