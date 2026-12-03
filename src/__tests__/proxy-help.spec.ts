/**
 * @jest-environment node
 */
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server'
import { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

import { PATH_ROLES_CONFIG, PROTECTED_PATHS } from '@/lib/navigation/config'
import { config, proxy } from '@/proxy'
import { PATH } from '@/types/constants/paths'
import { ROLE } from '@/types/constants/roles'

jest.mock('next-auth/jwt', () => ({ getToken: jest.fn() }))

const mockGetToken = getToken as jest.Mock
const IMAGE_URL = 'http://localhost:5001/help-images/orders/images/orders-list.png'

describe('proxy — user manual images', () => {
    it('runs the proxy for /help-images even though .png is otherwise skipped', () => {
        expect(
            unstable_doesMiddlewareMatch({ config, url: '/help-images/orders/images/a.png' }),
        ).toBe(true)
        expect(
            unstable_doesMiddlewareMatch({ config, url: '/help-images/images/dark-mode.png' }),
        ).toBe(true)
        expect(unstable_doesMiddlewareMatch({ config, url: '/logo.png' })).toBe(false)
    })

    it('protects /help-images for every logged-in user (basics)', () => {
        expect(PATH.HELP_IMAGES).toBe('/help-images')
        expect(PROTECTED_PATHS).toContain(PATH.HELP_IMAGES)
        expect(PATH_ROLES_CONFIG[PATH.HELP_IMAGES]).toEqual([ROLE.BASICS])
    })

    it('redirects anonymous image requests to sign-in', async () => {
        mockGetToken.mockResolvedValue(null)

        const response = await proxy(new NextRequest(IMAGE_URL))

        expect(response.status).toBe(307)
        expect(response.headers.get('location')).toContain('callbackUrl=')
    })

    it('serves images to users with the basics role', async () => {
        mockGetToken.mockResolvedValue({ roles: [ROLE.BASICS] })

        const response = await proxy(new NextRequest(IMAGE_URL))

        expect(response.headers.get('location')).toBeNull()
        expect(response.headers.get('x-middleware-next')).toBe('1')
    })
})
