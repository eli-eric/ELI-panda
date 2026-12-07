const nextJest = require('next/jest')

const createJestConfig = nextJest({
    dir: './',
})

const ESM_PACKAGES_TO_TRANSFORM = [
    'react-dnd',
    'dnd-core',
    '@react-dnd',
    'd3-force',
    'd3-dispatch',
    'd3-quadtree',
    'd3-timer',
    // nuqs v2 is ESM-only (no CJS build), so it has to go through the transform.
    'nuqs',
    // ESM-only packages in minio's dependency tree (no `require` export). Only the
    // storage integration tests that talk to a real MinIO load them.
    'decode-uri-component',
    'stream-json',
    'stream-chain',
    'strnum',
    'anynum',
    'xml-naming',
    '@nodable/entities',
    // react-markdown + remark-gfm + rehype-slug and their unified ecosystem are ESM-only
    // (in-app user manual, src/modules/help). Entries are regex fragments.
    'react-markdown',
    'remark-[^/]+',
    'rehype-[^/]+',
    'unified',
    'bail',
    'trough',
    'devlop',
    'zwitch',
    'ccount',
    'is-plain-obj',
    'longest-streak',
    'markdown-table',
    'trim-lines',
    'github-slugger',
    'property-information',
    'html-url-attributes',
    'space-separated-tokens',
    'comma-separated-tokens',
    'stringify-entities',
    'parse-entities',
    'decode-named-character-reference',
    'estree-util-[^/]+',
    'character-[^/]+',
    'is-(alphabetical|alphanumerical|decimal|hexadecimal)',
    '@ungap/structured-clone',
    'micromark[^/]*',
    'mdast-util-[^/]+',
    'hast-util-[^/]+',
    'unist-util-[^/]+',
    'vfile[^/]*',
    'escape-string-regexp',
]

const customJestConfig = {
    setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
    testEnvironment: 'jsdom',
    moduleNameMapper: {
        '^@/(.*)$': '<rootDir>/src/$1',
        '^src/(.*)$': '<rootDir>/src/$1',
    },
    transform: {
        '^.+\\.tsx?$': 'ts-jest',
    },
    // .claude/worktrees holds agent git worktrees (other branches) — not part of this checkout
    testPathIgnorePatterns: ['<rootDir>/node_modules/', '<rootDir>/e2e/', '<rootDir>/.claude/'],
    modulePathIgnorePatterns: ['<rootDir>/.claude/'],
}

// next/jest appends its default transformIgnorePatterns alongside ours and Jest
// OR-joins them, so its catch-all node_modules rule silently re-ignores the ESM
// packages we listed. Resolve the next/jest config first, then fully replace
// transformIgnorePatterns with one entry expressing our intent.
module.exports = async () => {
    const baseConfig = await createJestConfig(customJestConfig)()
    return {
        ...baseConfig,
        transformIgnorePatterns: [
            '^.+\\.module\\.(css|sass|scss)$',
            `/node_modules/(?!(${ESM_PACKAGES_TO_TRANSFORM.join('|')})/).+\\.(js|mjs|cjs)$`,
        ],
    }
}
