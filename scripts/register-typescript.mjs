// Lets the scripts import the app's TypeScript: Node strips the types itself, and this hook adds
// the missing ".ts" extensions.
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

registerHooks({
  resolve: (specifier, context, next) => {
    const ours = !context.parentURL?.includes('/node_modules/');
    const bare = ours && /^\.{1,2}\/(?!.*\.[a-z]+$)/.test(specifier);
    const result = next(bare ? `${specifier}.ts` : specifier, context);
    return result.url.endsWith('.ts') ? { ...result, format: 'module-typescript' } : result;
  },
});

// The app imports JSON as the bundler does, without the import attribute that Node asks for.
registerHooks({
  load: (url, context, next) =>
    url.endsWith('.json')
      ? {
          format: 'module',
          source: `export default ${readFileSync(new URL(url), 'utf8')};`,
          shortCircuit: true,
        }
      : next(url, context),
});
