/**
 * Custom Jest resolver that extends the @react-native/jest-preset resolver.
 *
 * Problem: the RN preset picks the "react-native" export condition from
 * msw's package.json, which points to ESM files. Jest runs in CJS mode
 * so those files fail with "Cannot use import statement outside a module".
 *
 * Solution: for `msw`, strip the `react-native` export condition so the
 * standard Node.js "require" / "default" conditions are used instead,
 * landing on the pre-built CJS bundles in lib/.
 */
'use strict';

module.exports = (modulePath, options) => {
  const originalPackageFilter = options.packageFilter;

  return options.defaultResolver(modulePath, {
    ...options,
    packageFilter: pkg => {
      const filteredPkg = originalPackageFilter
        ? originalPackageFilter(pkg)
        : pkg;

      // For msw: remove the "react-native" export condition which resolves to
      // ESM. We keep the exports map (so subpaths like msw/node still resolve)
      // but drop the react-native-specific overrides.
      if (filteredPkg.name === 'msw' && filteredPkg.exports) {
        const patchedExports = {};
        for (const [key, value] of Object.entries(filteredPkg.exports)) {
          if (value && typeof value === 'object' && 'react-native' in value) {
            // Remove the react-native condition; keep the rest
            const { 'react-native': _rn, ...rest } = value;
            patchedExports[key] = rest;
          } else {
            patchedExports[key] = value;
          }
        }
        return { ...filteredPkg, exports: patchedExports };
      }

      return filteredPkg;
    },
  });
};
