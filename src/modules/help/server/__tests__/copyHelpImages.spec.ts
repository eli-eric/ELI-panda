/**
 * @jest-environment node
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { copyHelpImages } from '../../../../../scripts/copy-help-images.cjs'

const writeFile = (root: string, relativePath: string): void => {
    const target = path.join(root, relativePath)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, relativePath)
}

describe('copyHelpImages', () => {
    let tmp: string

    beforeEach(() => {
        tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'help-images-'))
    })

    afterEach(() => {
        fs.rmSync(tmp, { recursive: true, force: true })
    })

    it('mirrors only images/ folders, skipping _template and non-images', () => {
        const source = path.join(tmp, 'docs')
        const target = path.join(tmp, 'public', 'help-images')
        ;[
            'images/dark-mode.png',
            'orders/images/orders-list.png',
            'orders/README.md',
            'orders/images/notes.txt',
            'orders/workflows/x.png',
            '_template/images/example.png',
        ].forEach(file => writeFile(source, file))
        writeFile(target, 'stale/images/old.png')

        const copied = copyHelpImages(source, target)

        expect(copied.sort()).toEqual(['images/dark-mode.png', 'orders/images/orders-list.png'])
        expect(fs.existsSync(path.join(target, 'orders/images/orders-list.png'))).toBe(true)
        expect(fs.existsSync(path.join(target, 'stale'))).toBe(false)
        expect(fs.existsSync(path.join(target, 'orders/README.md'))).toBe(false)
    })
})
