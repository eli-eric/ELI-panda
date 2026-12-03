// Deterministic anonymisation of API / GraphQL / session payloads for public screenshots.
//
// Strategy: deny by default. Every string in a payload is replaced with a fake value of the
// same "shape", unless its key is on the KEEP list (ids, dates, enums, UI vocabulary) or it
// sits inside a VOCABULARY subtree (item usage, condition status, …). The fake value depends
// only on the original (hash), so the same entity looks the same in every request and shot.
//
// The anonymiser remembers every original it replaced (`originals`) so capture.mjs can scan
// the rendered page for leaks, and a fake → real map so typed search terms (fake) can be
// translated back before the request reaches the API.

// Keys whose string values are kept verbatim (structural, enums, UI vocabulary, tokens).
const KEEP_KEYS = new Set([
    '__typename',
    'action',
    'actionType',
    'apiAccessToken',
    'contentType',
    'direction',
    'facility',
    'facilityCode',
    'field',
    'fieldName',
    'id',
    'level',
    'locale',
    'mask',
    'mimeType',
    'relationshipType',
    'relationType',
    'role',
    'roles',
    'sort',
    'state',
    'status',
    'systemLevel',
    'type',
    'unit',
])

// Subtrees that are UI vocabulary (codebooks shown as labels): kept entirely.
const VOCABULARY_KEYS = new Set([
    'attribute',
    'catalogueCategory',
    'category',
    'conditionStatus',
    'importance',
    'itemUsage',
    'itemUsageCategory',
    'properties',
    'propertyType',
    'systemAttribute',
    'systemType',
    'unit',
])

// Parent keys that switch the context used to pick a fake value.
const CONTEXT_BY_KEY = {
    author: 'person',
    createdBy: 'person',
    employee: 'person',
    employees: 'person',
    maintainedBy: 'person',
    manufacturer: 'company',
    operators: 'person',
    owner: 'person',
    requestor: 'person',
    responsible: 'person',
    responsibles: 'person',
    responsibleTeam: 'team',
    supplier: 'company',
    team: 'team',
    teams: 'team',
    updatedBy: 'person',
    user: 'person',
    users: 'person',
    location: 'location',
    zone: 'zone',
    catalogueItem: 'catalogue',
    order: 'order',
    orders: 'order',
}

// Keys whose value is a person / email / code-like identifier regardless of context.
const PERSON_KEYS = new Set([
    'firstName',
    'fullName',
    'lastName',
    'userName',
    'username',
    'userFullName',
    'responsibleName',
])
const EMAIL_KEYS = new Set(['email', 'mail', 'userEmail'])
const CODE_KEYS = new Set([
    'assetNumber',
    'batchNumber',
    'catalogueNumber',
    'code',
    'contractNumber',
    'eun',
    'orderNumber',
    'partNumber',
    'requestNumber',
    'serialNumber',
    'systemAlias',
    'systemCode',
])
const NUMERIC_MONEY_KEYS = new Set(['price', 'totalPrice', 'unitPrice', 'priceWithVat'])

const ISO_DATE = /^\d{4}-\d{2}-\d{2}([T ][\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/
const ENUM_VALUE = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)+$|^[A-Z]{2,}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const URL_LIKE = /^(https?:)?\/\//

const FIRST_NAMES = ['Jana', 'Petr', 'Eva', 'Tomáš', 'Lucie', 'Martin', 'Klára', 'Ondřej', 'Tereza', 'David', 'Alena', 'Jakub']
const LAST_NAMES = ['Nováková', 'Svoboda', 'Dvořáková', 'Černý', 'Procházková', 'Kučera', 'Veselá', 'Horák', 'Němcová', 'Marek', 'Pokorná', 'Král']
const SYSTEM_WORDS = ['Vacuum', 'Cooling', 'Laser', 'Optics', 'Beam', 'Power', 'Control', 'Detector', 'Pump', 'Diagnostics', 'Chamber', 'Cryo']
const SYSTEM_NOUNS = ['Unit', 'Module', 'Line', 'Station', 'Assembly', 'Section', 'Stage', 'Rack', 'Branch', 'Cell']
const TEAM_NAMES = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Theta', 'Kappa', 'Sigma', 'Omega']
const COMPANY_NAMES = ['Acme Instruments', 'Nordic Vacuum', 'Bluefield Optics', 'Helix Systems', 'Orion Components', 'Vector Labs']
const WORDS = 'checked replaced aligned cleaned calibrated spare main backup inner outer upper lower vacuum flange cable valve sensor pump mirror mount filter service routine note'.split(' ')

// Matches a fake system name produced below (used by shots to search for a fake value).
export const FAKE_SYSTEM_NAME = new RegExp(
    `(${SYSTEM_WORDS.join('|')}) (${SYSTEM_NOUNS.join('|')}) \\d{2}`,
)

export function hash(text) {
    let value = 2166136261
    for (let index = 0; index < text.length; index += 1) {
        value ^= text.charCodeAt(index)
        value = Math.imul(value, 16777619)
    }
    return value >>> 0
}

const pick = (list, seed) => list[seed % list.length]
const twoDigits = seed => String((seed % 89) + 10)

// Same shape: letters → letters, digits → digits, separators kept.
export function scramble(text, salt = 0) {
    const result = scrambleOnce(text, salt)
    return result === text && salt < 5 && /[\p{L}\d]/u.test(text) ? scramble(text, salt + 1) : result
}

function scrambleOnce(text, salt) {
    let seed = hash(`${salt}:${text}`)
    return [...text]
        .map(char => {
            seed = Math.imul(seed ^ char.charCodeAt(0), 2654435761) >>> 0
            if (/[0-9]/.test(char)) return String(seed % 10)
            if (/[A-Z]/.test(char)) return String.fromCharCode(65 + (seed % 26))
            if (/[a-z]/.test(char)) return String.fromCharCode(97 + (seed % 26))
            if (/\p{L}/u.test(char)) return 'x'
            return char
        })
        .join('')
}

const fakePerson = seed => `${pick(FIRST_NAMES, seed)} ${pick(LAST_NAMES, seed >>> 8)}`
const toAscii = text =>
    text
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z]+/g, '.')

function fakeSentence(original, seed) {
    const wordCount = Math.max(1, Math.min(18, original.split(/\s+/).length))
    const words = Array.from({ length: wordCount }, (_, index) => pick(WORDS, (seed >>> (index % 24)) + index))
    const sentence = words.join(' ')
    return sentence.charAt(0).toUpperCase() + sentence.slice(1)
}

const FAKERS = {
    person: (original, seed) => fakePerson(seed),
    team: (original, seed) => `Team ${pick(TEAM_NAMES, seed)} ${twoDigits(seed >>> 4)}`,
    company: (original, seed) => `${pick(COMPANY_NAMES, seed)} ${twoDigits(seed >>> 4)}`,
    location: (original, seed) => `Lab ${String.fromCharCode(65 + (seed % 6))}.${twoDigits(seed >>> 3)}`,
    zone: (original, seed) => `Zone ${String.fromCharCode(65 + (seed % 8))}${seed % 10}`,
    catalogue: (original, seed) => `${pick(SYSTEM_WORDS, seed)} component ${twoDigits(seed >>> 5)}`,
    order: (original, seed) => `Order ${pick(SYSTEM_WORDS, seed)} ${twoDigits(seed >>> 5)}`,
    system: (original, seed) =>
        `${pick(SYSTEM_WORDS, seed)} ${pick(SYSTEM_NOUNS, seed >>> 6)} ${twoDigits(seed >>> 12)}`,
}

const fakeEmail = (original, seed) => `${toAscii(fakePerson(seed))}@example.com`

const isKeptString = value =>
    value.trim() === '' || ISO_DATE.test(value) || ENUM_VALUE.test(value) || UUID.test(value) || URL_LIKE.test(value)

const NAME_KEYS = new Set(['name', 'title', 'label'])
const isAlwaysFaked = key =>
    NAME_KEYS.has(key) || CODE_KEYS.has(key) || PERSON_KEYS.has(key) || EMAIL_KEYS.has(key)

const isIdKey = key => /(^|[a-z])(Uid|Id|Ids|Uids)$/.test(key) || key === 'uid' || key === 'uids'

export function createAnonymizer() {
    const originals = new Set()
    const fakeToReal = new Map()

    const remember = (original, fake) => {
        if (fake === original) return fake
        if (original.trim().length >= 3) originals.add(original)
        fakeToReal.set(fake, original)
        return fake
    }

    function fakeString(key, value, context) {
        const seed = hash(`${context}:${value}`)
        if (EMAIL_KEYS.has(key) || /@/.test(value)) return remember(value, fakeEmail(value, seed))
        if (PERSON_KEYS.has(key)) return remember(value, fakePerson(seed))
        if (CODE_KEYS.has(key)) return remember(value, scramble(value))
        if (NAME_KEYS.has(key)) {
            return remember(value, (FAKERS[context] ?? FAKERS.system)(value, seed))
        }
        if (/^[\w./-]+$/.test(value) && /\d/.test(value)) return remember(value, scramble(value))
        return remember(value, fakeSentence(value, seed))
    }

    function walk(value, key = '', context = 'system') {
        if (Array.isArray(value)) return value.map(item => walk(item, key, context))
        if (value && typeof value === 'object') {
            const result = {}
            for (const [childKey, child] of Object.entries(value)) {
                if (VOCABULARY_KEYS.has(childKey)) {
                    result[childKey] = child
                    continue
                }
                const childContext = CONTEXT_BY_KEY[childKey] ?? (childKey === 'parentPath' ? 'system' : context)
                result[childKey] = walk(child, childKey, childContext)
            }
            return result
        }
        if (typeof value === 'number' && NUMERIC_MONEY_KEYS.has(key)) {
            return Math.round((hash(`price:${value}`) % 900) + 100) * 10
        }
        if (typeof value === 'number' && CODE_KEYS.has(key)) {
            return Number(scramble(String(value)).replace(/^0/, '1'))
        }
        if (typeof value !== 'string' || value.trim() === '') return value
        if (isAlwaysFaked(key)) return fakeString(key, value, context)
        if (KEEP_KEYS.has(key) || isIdKey(key) || isKeptString(value)) return value
        if (/(Url|Href|Image|Src)$/i.test(key)) return value
        return fakeString(key, value, context)
    }

    // Replaces fake values in an outgoing URL / body with the real ones (exact matches).
    function restoreReal(text) {
        if (!text) return text
        let result = text
        for (const [fake, real] of fakeToReal) {
            if (fake.length < 4 || !result.includes(fake) && !result.includes(encodeURIComponent(fake))) continue
            result = result
                .split(fake)
                .join(real)
                .split(encodeURIComponent(fake))
                .join(encodeURIComponent(real))
        }
        return result
    }

    return { anonymize: walk, originals, fakeToReal, restoreReal }
}

// Returns the originals that appear in the rendered text (whole-word match).
export function findLeaks(text, originals) {
    const leaks = []
    for (const original of originals) {
        const trimmed = original.trim()
        if (trimmed.length < 4 || !/\p{L}|\d{4,}/u.test(trimmed)) continue
        if (!text.includes(trimmed)) continue
        const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        if (new RegExp(`(^|[^\\p{L}\\d])${escaped}($|[^\\p{L}\\d])`, 'u').test(text)) leaks.push(trimmed)
    }
    const foreignEmails = (text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []).filter(
        email => !email.endsWith('@example.com'),
    )
    return [...leaks, ...foreignEmails]
}
