/**
 * `Promise.all(items.map(fn))` with at most `limit` calls in flight. Results keep the
 * input order. The first rejection rejects the whole call, like `Promise.all`.
 */
export const mapWithConcurrency = async <T, R>(
    items: readonly T[],
    limit: number,
    fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> => {
    const results = new Array<R>(items.length)
    let next = 0

    const worker = async () => {
        while (next < items.length) {
            const index = next++
            results[index] = await fn(items[index], index)
        }
    }

    const workerCount = Math.max(1, Math.min(limit, items.length))
    await Promise.all(Array.from({ length: workerCount }, worker))
    return results
}
