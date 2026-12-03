// Run with: yarn docs:screenshots:test (node --test; named .unit.mjs so Jest ignores it)
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createAnonymizer, findLeaks, scramble } from './anonymize.mjs'

const SYSTEM = {
    uid: '4f0c2a8e-1111-4222-8333-944445555666',
    name: 'L3 Compressor Hall',
    systemCode: 'TMP01-007',
    systemLevel: 'KEY_SYSTEMS',
    description: 'Replaced the turbo pump after leak test',
    lastUpdateTime: '2026-11-26T10:00:00.000+01:00',
    parentPath: [{ uid: 'p1', name: 'Beamline Root' }],
    responsible: { uid: 'e1', name: 'Real Person' },
    responsibleTeam: { uid: 't1', name: 'Real Team', code: 'RT' },
    location: { uid: 'l1', name: 'Real Building', code: 'RB.01' },
    zone: { uid: 'z1', name: 'Real Zone', code: 'RZ' },
    itemUsage: { uid: 'u1', name: 'In use', code: 'IN_USE' },
    importance: { uid: 'i1', name: 'Critical' },
    systemType: { uid: 's1', name: 'Turbo pump', code: 'TMP' },
    physicalItem: { eun: 'EUN-123456', serialNumber: 'SN998877', price: 12345.67 },
    statistics: { sparePartsCount: 3, sp_coverage: 0.5 },
}

test('is deterministic across anonymiser instances', () => {
    const first = createAnonymizer().anonymize(SYSTEM)
    const second = createAnonymizer().anonymize(SYSTEM)
    assert.deepEqual(first, second)
})

test('replaces sensitive fields', () => {
    const fake = createAnonymizer().anonymize(SYSTEM)
    assert.notEqual(fake.name, SYSTEM.name)
    assert.notEqual(fake.systemCode, SYSTEM.systemCode)
    assert.match(fake.systemCode, /^[A-Z]{3}\d{2}-\d{3}$/)
    assert.notEqual(fake.description, SYSTEM.description)
    assert.notEqual(fake.parentPath[0].name, 'Beamline Root')
    assert.notEqual(fake.responsible.name, 'Real Person')
    assert.match(fake.responsibleTeam.name, /^Team /)
    assert.notEqual(fake.responsibleTeam.code, 'RT')
    assert.notEqual(fake.location.name, 'Real Building')
    assert.notEqual(fake.zone.name, 'Real Zone')
    assert.notEqual(fake.physicalItem.eun, 'EUN-123456')
    assert.notEqual(fake.physicalItem.serialNumber, 'SN998877')
    assert.equal(typeof fake.physicalItem.price, 'number')
    assert.notEqual(fake.physicalItem.price, 12345.67)
})

test('keeps ids, dates, enums, numbers and vocabulary', () => {
    const fake = createAnonymizer().anonymize(SYSTEM)
    assert.equal(fake.uid, SYSTEM.uid)
    assert.equal(fake.parentPath[0].uid, 'p1')
    assert.equal(fake.systemLevel, 'KEY_SYSTEMS')
    assert.equal(fake.lastUpdateTime, SYSTEM.lastUpdateTime)
    assert.deepEqual(fake.itemUsage, SYSTEM.itemUsage)
    assert.deepEqual(fake.importance, SYSTEM.importance)
    assert.deepEqual(fake.systemType, SYSTEM.systemType)
    assert.deepEqual(fake.statistics, SYSTEM.statistics)
})

test('anonymises the session user, keeping roles and token', () => {
    const session = {
        user: {
            name: 'Real Person',
            email: 'real.person@eli-beams.eu',
            roles: ['systems-view'],
            apiAccessToken: 'token',
        },
    }
    const fake = createAnonymizer().anonymize(session)
    assert.match(fake.user.email, /@example\.com$/)
    assert.notEqual(fake.user.name, 'Real Person')
    assert.deepEqual(fake.user.roles, ['systems-view'])
    assert.equal(fake.user.apiAccessToken, 'token')
})

test('maps fake search terms back to real ones', () => {
    const anonymizer = createAnonymizer()
    const fakeName = anonymizer.anonymize({ name: 'L3 Compressor Hall' }).name
    const url = `/systems?search=${encodeURIComponent(fakeName)}`
    assert.equal(anonymizer.restoreReal(url), `/systems?search=${encodeURIComponent('L3 Compressor Hall')}`)
})

test('scramble keeps the shape', () => {
    assert.match(scramble('AB-12.cd'), /^[A-Z]{2}-\d{2}\.[a-z]{2}$/)
    assert.equal(scramble('X1'), scramble('X1'))
})

test('findLeaks reports remembered originals and foreign emails', () => {
    const anonymizer = createAnonymizer()
    anonymizer.anonymize(SYSTEM)
    const leaks = findLeaks('Header Beamline Root > other — contact a@eli-beams.eu, b@example.com', anonymizer.originals)
    assert.deepEqual(leaks.sort(), ['Beamline Root', 'a@eli-beams.eu'].sort())
    assert.deepEqual(findLeaks('nothing real here', anonymizer.originals), [])
})

test('only real email addresses become emails', () => {
    const fake = createAnonymizer().anonymize({ name: 'Mirror @ 45 deg', email: 'x@y.eu' })
    assert.doesNotMatch(fake.name, /@/)
    assert.match(fake.email, /@example\.com$/)
})
