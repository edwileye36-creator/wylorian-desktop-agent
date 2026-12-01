import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// eslint-config-next ships native flat configs in v16; the old FlatCompat
// bridge that wrapped "next/core-web-vitals" throws on ESLint 9.
const eslintConfig = [...nextVitals, ...nextTs];

export default eslintConfig;
