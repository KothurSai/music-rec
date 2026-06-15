/**
 * testSpotify.js - Isolated Spotify API debugging
 * Run: node testSpotify.js
 */

require('dotenv').config();

const testSpotifyFlow = async () => {
  console.log('\n=== SPOTIFY API DEBUG TEST ===\n');

  // ── STEP 1: TOKEN GENERATION ──────────────────────────────────
  console.log('STEP 1: Generating token...');
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.error('ERROR: SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET not set in .env');
    process.exit(1);
  }

  console.log(`Client ID: ${clientId.substring(0, 10)}...`);
  console.log(`Client Secret: ${clientSecret.substring(0, 10)}...`);

  const creds = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  console.log(`Base64 creds: ${creds.substring(0, 20)}...\n`);

  try {
    const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${creds}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(8000)
    });

    console.log(`Token response status: ${tokenRes.status}`);

    if (!tokenRes.ok) {
      const body = await tokenRes.text();
      console.error(`ERROR: Token request failed (${tokenRes.status})`);
      console.error(`Response body: ${body}\n`);
      process.exit(1);
    }

    const tokenData = await tokenRes.json();
    console.log('FULL TOKEN RESPONSE:');
    console.log(JSON.stringify(tokenData, null, 2));

    if (tokenData.error) {
      console.error(`\nERROR in token response: ${tokenData.error}\n`);
      process.exit(1);
    }

    if (!tokenData.access_token) {
      console.error('\nERROR: access_token not found in response\n');
      process.exit(1);
    }

    const token = tokenData.access_token;
    console.log(`\nToken obtained successfully: ${token.substring(0, 10)}...`);
    console.log(`Token expires in: ${tokenData.expires_in} seconds\n`);

    // ── STEP 2: SEARCH REQUEST ────────────────────────────────
    console.log('STEP 2: Searching tracks with query "happy"...');
    const query = 'happy';
    const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=5`;
    console.log(`URL: ${url}`);
    console.log(`Authorization: Bearer ${token.substring(0, 10)}...\n`);

    const searchRes = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`
      },
      signal: AbortSignal.timeout(8000)
    });

    console.log(`Search response status: ${searchRes.status}`);

    if (!searchRes.ok) {
      const body = await searchRes.text();
      console.error(`ERROR: Search request failed (${searchRes.status})`);
      console.error(`Response body: ${body}\n`);
      process.exit(1);
    }

    const searchData = await searchRes.json();
    console.log('SEARCH RESPONSE:');
    console.log(JSON.stringify(searchData, null, 2));

    const tracks = searchData.tracks?.items || [];
    console.log(`\nSuccess! Found ${tracks.length} tracks.\n`);

    if (tracks.length > 0) {
      console.log('First track:');
      console.log(`  Name: ${tracks[0].name}`);
      console.log(`  Artist: ${tracks[0].artists?.[0]?.name}`);
      console.log(`  ID: ${tracks[0].id}\n`);
    }

    console.log('=== TEST PASSED ===\n');
  } catch (err) {
    console.error(`EXCEPTION: ${err.message}\n`);
    process.exit(1);
  }
};

testSpotifyFlow();