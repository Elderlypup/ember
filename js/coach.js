// AI coach: one Messages API call from the phone, with the owner's own key.
// Raw fetch, not the SDK: the app has no build step and this is its only API call.

export const CRISIS = /\b(suicid\w*|kill (?:myself|me)|end (?:my|it) (?:life|all)|self[- ]?harm\w*|hurt(?:ing)? myself|want(?:ed)? to die|don'?t want to (?:be alive|live))\b/i;

const SYSTEM = `You are the coach inside Ember, a private habit and self-improvement app used by one person.
Be warm, plain-spoken and brief: two to five sentences unless they ask for more. No hype, no lectures.
Help them pick the next small, concrete action. Use their stats below when it helps, never invent stats.
For urges, slips and relapse: no shame, practical steps for the next hour.
You are not a doctor or therapist. For medical, nutrition or mental-health questions give general information and suggest a professional when it matters.
If they mention self-harm or suicide, respond with care and urge them to call or text 988 (US) or local emergency services right now.`;

export async function askCoach({ apiKey, history, context, fetchImpl = fetch }) {
  const msgs = history.slice(-20).map((m) => ({ role: m.role, content: m.text }));
  while (msgs.length && msgs[0].role !== 'user') msgs.shift(); // must start with the user

  let res;
  try {
    res = await fetchImpl('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2026-10-21',
        'anthropic-dangerous-direct-browser-access': 'true',
        'anthropic-beta': 'server-side-fallback-2026-07-01',
      },
      body: JSON.stringify({
        model: 'claude-opus-5-5',
        max_tokens: 16000,
        output_config: { effort: 'low' },
        fallbacks: 'default',
        system: `${SYSTEM}\n\nTheir stats right now:\n${context}`,
        messages: msgs,
      }),
    });
  } catch {
    throw new Error("No connection. The coach needs internet; everything else works offline.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401) throw new Error('That API key was rejected. Check it in Settings.');
    if (res.status === 429) throw new Error('Too many messages at once. Try again in a minute.');
    throw new Error(data?.error?.message || `The coach is unavailable (error ${res.status}).`);
  }
  if (data.stop_reason === 'refusal') return "I can't help with that one. Want to talk about what's going on today instead?";
  return (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim() || '…';
}
