// Local browser tests only. The deployed entry point never imports this file.
import worker from '../../worker/index.ts';

globalThis.fetch = async (url, init) => {
  if (String(url) !== 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    throw new Error('External fetch blocked during local tests');
  }
  const form = init.body;
  const success = form.get('secret') === 'e2e-only' && form.get('response') === 'e2e-token';
  return Response.json({ success, hostname: 'lawyerseoexpert.com', action: 'lead' });
};

export default worker;
