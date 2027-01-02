import provider, { init } from './index';

const mockFetch = jest.fn();

beforeEach(() => {
  mockFetch.mockReset();
  global.fetch = mockFetch as unknown as typeof fetch;
});

describe('resend email provider', () => {
  it('posts the email to Resend with the API key', async () => {
    mockFetch.mockResolvedValue({ ok: true });
    const { send } = init({ apiKey: 'key' }, { defaultFrom: 'hi@example.com', defaultReplyTo: 'reply@example.com' });

    await send({ to: 'a@b.com', subject: 'Hello', text: 'Hi', html: '<p>Hi</p>' });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init_] = mockFetch.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(init_.headers.Authorization).toBe('Bearer key');
    expect(JSON.parse(init_.body)).toEqual({
      from: 'hi@example.com',
      to: 'a@b.com',
      reply_to: 'reply@example.com',
      subject: 'Hello',
      text: 'Hi',
      html: '<p>Hi</p>',
    });
  });

  it('prefers per-message from and replyTo over defaults', async () => {
    mockFetch.mockResolvedValue({ ok: true });
    const { send } = init({ apiKey: 'key' }, { defaultFrom: 'default@example.com' });

    await send({ to: ['a@b.com'], from: 'custom@example.com', replyTo: 'r@example.com' });

    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(body.from).toBe('custom@example.com');
    expect(body.reply_to).toBe('r@example.com');
  });

  it('throws when the API key is missing', async () => {
    const { send } = init({}, { defaultFrom: 'hi@example.com' });
    await expect(send({ to: 'a@b.com' })).rejects.toThrow('RESEND_API_KEY');
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('throws when there is no sender address', async () => {
    const { send } = init({ apiKey: 'key' });
    await expect(send({ to: 'a@b.com' })).rejects.toThrow('EMAIL_FROM');
  });

  it('throws with the status and detail when Resend rejects the request', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 403, text: async () => 'domain not verified' });
    const { send } = init({ apiKey: 'key' }, { defaultFrom: 'hi@example.com' });
    await expect(send({ to: 'a@b.com' })).rejects.toThrow('403 domain not verified');
  });

  it('still throws when the error body cannot be read', async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 500, text: async () => { throw new Error('boom'); } });
    const { send } = init({ apiKey: 'key' }, { defaultFrom: 'hi@example.com' });
    await expect(send({ to: 'a@b.com' })).rejects.toThrow('500');
  });

  it('exposes init as the default export for Strapi', () => {
    expect(provider.init).toBe(init);
  });
});
