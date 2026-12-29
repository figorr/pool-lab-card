import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import json from "@rollup/plugin-json";
import terser from "@rollup/plugin-terser";

export default [
  {
    input: "src/pool-lab-card.js",
    output: {
      file: "dist/pool-lab-card.js",
      format: "es",
      sourcemap: false,
    },
    external: [],
    plugins: [resolve({ browser: true }), commonjs(), json(), terser()],
  },
];
