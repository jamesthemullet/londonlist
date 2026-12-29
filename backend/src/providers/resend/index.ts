const RESEND_ENDPOINT = 'https://api.resend.com/emails';

type ProviderOptions = { apiKey?: string };
type ProviderSettings = { defaultFrom?: string; defaultReplyTo?: string };
type SendOptions = {
  from?: string;
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  replyTo?: string;
  subject?: string;
  text?: string;
  html?: string;
};

export function init(providerOptions: ProviderOptions = {}, settings: ProviderSettings = {}) {
  return {
    async send(options: SendOptions): Promise<void> {
      if (!providerOptions.apiKey) {
        throw new Error('Resend email provider: RESEND_API_KEY is not set');
      }

      const from = options.from || settings.defaultFrom;
      if (!from) {
        throw new Error('Resend email provider: no sender address (set EMAIL_FROM)');
      }

      const body = {
        from,
        to: options.to,
        cc: options.cc,
        bcc: options.bcc,
        reply_to: options.replyTo || settings.defaultReplyTo,
        subject: options.subject,
        text: options.text,
        html: options.html,
      };

      const response = await fetch(RESEND_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${providerOptions.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new Error(`Resend email provider: request failed with ${response.status} ${detail}`.trim());
      }
    },
  };
}

export default { init };
