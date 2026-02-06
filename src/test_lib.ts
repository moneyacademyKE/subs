import { SubstackClient } from 'substack-api';

async function testLibrary() {
  // Try using the library with a dummy token for a public profile
  try {
    const client = new SubstackClient({
      token: 'dummy',
      publicationUrl: 'valueinvestorinsight.substack.com'
    });

    console.log("Testing connectivity with dummy token...");
    // const connected = await client.testConnectivity(); // This might fail if it hits an auth endpoint
    
    // Try to get a profile for a known slug
    console.log("Fetching profile for 'lennysnewsletter'...");
    const profile = await client.profileForSlug('lennysnewsletter');
    console.log(`Found profile: ${profile.name}`);
    
    console.log("Fetching latest posts...");
    let count = 0;
    for await (const post of profile.posts({ limit: 5 })) {
      console.log(`Post: ${post.title}`);
      count++;
    }
    console.log(`Success: fetched ${count} posts using the library!`);
  } catch (err: any) {
    console.error(`Library test failed: ${err.message}`);
  }
}

testLibrary();
