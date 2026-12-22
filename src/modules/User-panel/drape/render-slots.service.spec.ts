import { RenderSlotsService, RendersBusyException } from './render-slots.service';

describe('RenderSlotsService', () => {
    const env = { ...process.env };

    afterEach(() => {
        process.env = { ...env };
    });

    const deferred = () => {
        let resolve!: () => void;
        const promise = new Promise<void>((r) => (resolve = r));
        return { promise, resolve };
    };

    it('allows up to the cap at once, then rejects with 429', async () => {
        process.env.DRAPE_MAX_CONCURRENT = '2';
        const slots = new RenderSlotsService();
        const a = deferred();
        const b = deferred();

        const first = slots.run('u1', () => a.promise);
        const second = slots.run('u1', () => b.promise);
        await expect(slots.run('u1', async () => 'x')).rejects.toBeInstanceOf(RendersBusyException);

        a.resolve();
        b.resolve();
        await Promise.all([first, second]);
    });

    it('frees the slot when the render fails, and counts users separately', async () => {
        process.env.DRAPE_MAX_CONCURRENT = '1';
        const slots = new RenderSlotsService();

        await expect(slots.run('u1', async () => { throw new Error('engine down'); })).rejects.toThrow('engine down');
        await expect(slots.run('u1', async () => 'ok')).resolves.toBe('ok');

        const hold = deferred();
        const running = slots.run('u1', () => hold.promise);
        await expect(slots.run('u2', async () => 'other user')).resolves.toBe('other user');
        hold.resolve();
        await running;
    });

    it('uses Redis when it is ready', async () => {
        process.env.DRAPE_MAX_CONCURRENT = '1';
        let count = 0;
        const client = {
            status: 'ready',
            incr: jest.fn(async () => ++count),
            decr: jest.fn(async () => --count),
            expire: jest.fn(async () => 1),
        };
        const slots = new RenderSlotsService({ getClient: () => client } as any);

        const hold = deferred();
        const running = slots.run('u1', () => hold.promise);
        await new Promise((r) => setImmediate(r));
        await expect(slots.run('u1', async () => 'x')).rejects.toBeInstanceOf(RendersBusyException);
        hold.resolve();
        await running;

        expect(client.expire).toHaveBeenCalledWith('render-slots:u1', 600);
        expect(count).toBe(0);
    });
});
