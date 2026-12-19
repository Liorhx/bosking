interface GooglePhoneEntry {
  value?: string;
  canonicalForm?: string;
  metadata?: {
    primary?: boolean;
    verified?: boolean;
  };
}

interface GooglePeopleMeResponse {
  phoneNumbers?: GooglePhoneEntry[];
}

/**
 * Fetches the user's phone number from Google People API using the OAuth
 * provider access token returned by Supabase exchangeCodeForSession.
 * Requires the Google `user.phonenumbers.read` scope and Google People API
 * enabled in Google Cloud Console.
 */
export async function fetchGooglePhoneNumber(
  providerToken?: string | null
): Promise<string | null> {
  if (!providerToken) return null;

  try {
    const res = await fetch(
      "https://people.googleapis.com/v1/people/me?personFields=phoneNumbers",
      {
        headers: {
          Authorization: `Bearer ${providerToken}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as GooglePeopleMeResponse;
    const list = data.phoneNumbers || [];
    if (list.length === 0) return null;

    const chosen =
      list.find((item) => item.metadata?.primary) ||
      list.find((item) => item.metadata?.verified) ||
      list[0];

    const phone = (chosen?.canonicalForm || chosen?.value || "").trim();
    return phone || null;
  } catch {
    return null;
  }
}
