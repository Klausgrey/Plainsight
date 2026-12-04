// Connect Phantom, read only. We ask Phantom for the wallet's public address and nothing
// else: no signing, no transactions. The address then goes through the same flow as a
// pasted one.

interface PhantomProvider {
  isPhantom?: boolean;
  connect: () => Promise<{ publicKey: { toString(): string } }>;
  disconnect?: () => Promise<void>;
}

declare global {
  interface Window {
    phantom?: { solana?: PhantomProvider };
    solana?: PhantomProvider;
  }
}

export function phantomProvider(): PhantomProvider | null {
  const p = window.phantom?.solana ?? (window.solana?.isPhantom ? window.solana : undefined);
  return p?.isPhantom ? p : null;
}

const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

export type PhantomResult =
  | { ok: true; address: string }
  | { ok: false; reason: 'rejected' | 'redirected' | 'failed' };

export async function connectPhantom(): Promise<PhantomResult> {
  const provider = phantomProvider();
  if (!provider) {
    if (isMobile()) {
      // Opens this page inside Phantom's own browser, where the provider exists.
      const here = encodeURIComponent(location.href);
      location.href = `https://phantom.app/ul/browse/${here}?ref=${encodeURIComponent(location.origin)}`;
    } else {
      window.open('https://phantom.com/download', '_blank', 'noopener');
    }
    return { ok: false, reason: 'redirected' };
  }
  try {
    const { publicKey } = await provider.connect();
    const address = publicKey.toString();
    // We only needed the address: drop the connection so the site holds no session.
    provider.disconnect?.().catch(() => {});
    return { ok: true, address };
  } catch (err) {
    const code = (err as { code?: number })?.code;
    return { ok: false, reason: code === 4001 ? 'rejected' : 'failed' };
  }
}
