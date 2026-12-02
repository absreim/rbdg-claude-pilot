// Builds the two stylesheets the package ships:
//   dist/styles.css             compiled with Bootstrap's default Sass variables
//   dist/scss/_data-grid.scss   the source partial, for apps that compile Bootstrap
//                               themselves so their variable overrides apply
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as sass from 'sass';

const root = resolve(import.meta.dirname, '..');
const src = resolve(root, 'src/styles');
const dist = resolve(root, 'dist');

const { css } = sass.compile(resolve(src, 'styles.scss'), {
  style: 'expanded',
  loadPaths: [resolve(root, 'node_modules')],
  // Bootstrap 5.3 has to be loaded with @import; its own deprecations aren't ours.
  quietDeps: true,
  silenceDeprecations: ['import'],
});

mkdirSync(resolve(dist, 'scss'), { recursive: true });
writeFileSync(resolve(dist, 'styles.css'), css + '\n');
copyFileSync(resolve(src, '_data-grid.scss'), resolve(dist, 'scss/_data-grid.scss'));
