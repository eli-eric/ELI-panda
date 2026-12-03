import moveSystemResolver from '../moveSystemResolver'

const makeContext = ({
    isAuthenticated = true,
    roles = ['systems-view', 'systems-edit'] as string[] | null,
} = {}) => {
    const run = jest.fn().mockResolvedValue(undefined)
    const transaction = { run, commit: jest.fn(), rollback: jest.fn() }
    const session = { beginTransaction: jest.fn(() => transaction), close: jest.fn() }
    const driver = { session: jest.fn(() => session) }
    return {
        run,
        driver,
        transaction,
        context: {
            executor: { executionContext: driver },
            authorization: { isAuthenticated, jwt: { sub: 'user-1', ...(roles ? { roles } : {}) } },
        } as never,
    }
}

const args = { systemUid: 's-1', newParentUid: 'p-2', oldParentUid: 'p-1' }

describe('moveSystemResolver', () => {
    it('moves the system for a systems-edit user', async () => {
        const { run, transaction, context } = makeContext()
        await expect(moveSystemResolver(null, args, context, null)).resolves.toBe(
            'System moved successfully',
        )
        expect(run).toHaveBeenCalledTimes(3)
        expect(transaction.commit).toHaveBeenCalled()
    })

    it('rejects an authenticated user without systems-edit before opening a session', async () => {
        const { driver, context } = makeContext({ roles: ['systems-view'] })
        await expect(moveSystemResolver(null, args, context, null)).rejects.toThrow('Forbidden')
        expect(driver.session).not.toHaveBeenCalled()
    })

    it('rejects a token without roles', async () => {
        const { driver, context } = makeContext({ roles: null })
        await expect(moveSystemResolver(null, args, context, null)).rejects.toThrow('Forbidden')
        expect(driver.session).not.toHaveBeenCalled()
    })

    it('rejects unauthenticated calls before opening a session', async () => {
        const { driver, context } = makeContext({ isAuthenticated: false })
        await expect(moveSystemResolver(null, args, context, null)).rejects.toThrow('Unauthorized')
        expect(driver.session).not.toHaveBeenCalled()
    })
})
