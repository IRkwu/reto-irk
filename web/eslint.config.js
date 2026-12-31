import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";

const jsxNoUndef = {
  meta: {
    type: "problem",
    schema: [],
    messages: { undef: "'{{name}}' is not defined." },
  },
  create(context) {
    return {
      JSXOpeningElement({ name }) {
        let root = name;
        while (root.type === "JSXMemberExpression") root = root.object;
        const isHtmlTag = root === name && /^[a-z]/.test(root.name);
        if (root.type !== "JSXIdentifier" || root.name === "this" || isHtmlTag)
          return;

        let scope = context.sourceCode.getScope(root);
        while (scope && !scope.set.has(root.name)) scope = scope.upper;
        if (!scope)
          context.report({
            node: root,
            messageId: "undef",
            data: { name: root.name },
          });
      },
    };
  },
};

export default [
  { ignores: ["dist"] },
  {
    files: ["**/*.{js,jsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: { ...globals.browser, __SOUND_FILES__: "readonly" },
      parserOptions: {
        ecmaVersion: "latest",
        ecmaFeatures: { jsx: true },
        sourceType: "module",
      },
    },
    plugins: {
      local: { rules: { "jsx-no-undef": jsxNoUndef } },
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      "react-hooks/set-state-in-effect": "off",
      "local/jsx-no-undef": "error",
      "no-unused-vars": ["error", { varsIgnorePattern: "^[A-Z_]" }],
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
    },
  },
];
